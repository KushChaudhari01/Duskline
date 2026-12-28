/* A little GIF89a encoder for opaque, low-resolution pixel art.
 * Shared adaptive palette, transparent deltas, variable-width GIF LZW.
 * The caller supplies independent, equally timed RGBA frames.
 */
(function (root) {
  'use strict';
  const red = (c) => c & 255,
    green = (c) => (c >> 8) & 255,
    blue = (c) => (c >> 16) & 255;
  const channels = [red, green, blue];
  function box(colors) {
    let weight = 0;
    const lo = [255, 255, 255],
      hi = [0, 0, 0];
    for (const item of colors) {
      weight += item.weight;
      for (let j = 0; j < 3; j++) {
        const c = item.rgb[j];
        lo[j] = Math.min(lo[j], c);
        hi[j] = Math.max(hi[j], c);
      }
    }
    const range = hi.map((n, i) => n - lo[i]);
    const max = Math.max(...range);
    return { colors, weight, axis: range.indexOf(max), score: max * Math.sqrt(weight) };
  }
  function quantize(pixels) {
    const hist = new Map();
    for (const c of pixels) hist.set(c, (hist.get(c) || 0) + 1);
    const items = Array.from(hist, ([c, count]) => ({
      rgb: channels.map((ch) => ch(c)),
      weight: Math.sqrt(count),
    }));
    const boxes = [box(items)];
    // Index zero is reserved for unchanged pixels.
    while (boxes.length < 255) {
      let k = 0;
      for (let i = 1; i < boxes.length; i++) if (boxes[i].score > boxes[k].score) k = i;
      const { colors, weight, axis, score } = boxes[k];
      if (!score) break;
      colors.sort((a, b) => a.rgb[axis] - b.rgb[axis]);
      let split = 1,
        acc = colors[0].weight;
      while (split < colors.length - 1 && acc < weight / 2) acc += colors[split++].weight;
      boxes[k] = box(colors.slice(0, split));
      boxes.push(box(colors.slice(split)));
    }
    return boxes.map(({ colors, weight }) =>
      channels.map((_, k) =>
        Math.round(colors.reduce((a, item) => a + item.rgb[k] * item.weight, 0) / weight),
      ),
    );
  }
  function indexer(table) {
    const cache = new Map();
    return function lookup(c) {
      const hit = cache.get(c);
      if (hit !== undefined) return hit;
      const r = red(c),
        g = green(c),
        b = blue(c);
      let best = Infinity,
        idx = 0;
      for (let i = 0; i < table.length; i++) {
        const p = table[i];
        const d = (p[0] - r) ** 2 + 1.4 * (p[1] - g) ** 2 + (p[2] - b) ** 2;
        if (d < best) {
          best = d;
          idx = i + 1;
          if (!d) break;
        }
      }
      cache.set(c, idx);
      return idx;
    };
  }
  function compress(indices) {
    const bytes = [],
      dict = new Map();
    let bits = 0,
      buffer = 0,
      width = 9,
      next = 258;
    function put(code) {
      buffer |= code << bits;
      bits += width;
      while (bits >= 8) {
        bytes.push(buffer & 255);
        buffer >>>= 8;
        bits -= 8;
      }
    }
    put(256);
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const symbol = indices[i],
        key = prefix * 256 + symbol;
      const match = dict.get(key);
      if (match !== undefined) {
        prefix = match;
        continue;
      }
      put(prefix);
      // The decoder adds each entry one code after the encoder.
      if (next === 1 << width && width < 12) width++;
      if (next === 4096) {
        put(256);
        dict.clear();
        width = 9;
        next = 258;
      } else dict.set(key, next++);
      prefix = symbol;
    }
    put(prefix);
    if (next === 1 << width && width < 12) width++;
    put(257);
    if (bits) bytes.push(buffer & 255);
    return bytes;
  }
  class GIF {
    constructor(w, h, scale = 1, delay = 8) {
      if (
        ![w, h, scale, delay].every((n) => Number.isInteger(n) && n > 0) ||
        w * scale > 65535 ||
        h * scale > 65535 ||
        delay > 65535
      )
        throw RangeError('Invalid GIF dimensions or delay');
      this.w = w;
      this.h = h;
      this.scale = scale;
      this.delay = delay;
      this.out = [];
      this.prev = new Uint8Array(w * h);
    }
    word(n) {
      this.out.push(n & 255, n >> 8);
    }
    text(s) {
      for (const c of s) this.out.push(c.charCodeAt(0));
    }
    header(pixels) {
      const table = quantize(pixels);
      this.lookup = indexer(table);
      this.text('GIF89a');
      this.word(this.w * this.scale);
      this.word(this.h * this.scale);
      this.out.push(247, 0, 0, 0, 0, 0);
      for (let i = 0; i < 255; i++) this.out.push(...(table[i] || [0, 0, 0]));
      this.out.push(33, 255, 11);
      this.text('NETSCAPE2.0');
      this.out.push(3, 1, 0, 0, 0);
    }
    add(pixels) {
      const { w, h, scale: s, prev, out } = this;
      if (pixels.length !== w * h) throw RangeError('Wrong frame size');
      if (!this.lookup) this.header(pixels);
      const delta = new Uint8Array(w * h);
      let left = w,
        right = -1,
        top = h,
        bottom = 0;
      for (let i = 0; i < pixels.length; i++) {
        const value = this.lookup(pixels[i]);
        if (prev[i] === value) continue;
        delta[i] = prev[i] = value;
        const x = i % w,
          y = (i / w) | 0;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
      if (right < 0) left = right = top = bottom = 0;
      const bw = (right - left + 1) * s,
        bh = (bottom - top + 1) * s;
      const block = new Uint8Array(bw * bh);
      let n = 0;
      for (let y = top; y <= bottom; y++) {
        for (let r = 0; r < s; r++)
          for (let x = left; x <= right; x++) {
            const c = delta[y * w + x];
            for (let k = 0; k < s; k++) block[n++] = c;
          }
      }
      out.push(33, 249, 4, 5);
      this.word(this.delay);
      out.push(0, 0, 44);
      this.word(left * s);
      this.word(top * s);
      this.word(bw);
      this.word(bh);
      out.push(0, 8);
      const stream = compress(block);
      for (let i = 0; i < stream.length; i += 255)
        out.push(Math.min(255, stream.length - i), ...stream.slice(i, i + 255));
      out.push(0);
    }
    finish() {
      if (!this.lookup) throw Error('No frames');
      const bytes = new Uint8Array(this.out.length + 1);
      bytes.set(this.out);
      bytes[this.out.length] = 59;
      return bytes;
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = GIF;
  else root.DusklineGIF = GIF;
})(globalThis);
