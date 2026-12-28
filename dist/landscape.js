/* Duskline — a deterministic pixel landscape renderer.
 * Pixels are opaque RGBA, stored as little-endian 32-bit words.
 * Every animation takes a normalized phase. No ambient clock or random state.
 */
(function registerDuskline(root) {
  'use strict';
  /*
   * MIT License
   *
   * Copyright (c) 2026 Duskline contributors
   *
   * Permission is hereby granted, free of charge, to any person obtaining a copy
   * of this software and associated documentation files (the "Software"), to deal
   * in the Software without restriction, including without limitation the rights
   * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
   * copies of the Software, and to permit persons to whom the Software is
   * furnished to do so, subject to the following conditions:
   *
   * The above copyright notice and this permission notice shall be included in all
   * copies or substantial portions of the Software.
   *
   * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
   * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
   * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
   * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
   * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
   * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
   * SOFTWARE.
   */
  const { sin, cos, max, min, floor, round, abs, sqrt, PI } = Math;
  const TAU = PI * 2;
  const clamp = (n, a = 0, b = 1) => max(a, min(b, n));
  const lerp = (a, b, f) => a + (b - a) * f;
  const mod = (x, n) => ((x % n) + n) % n;
  function random(seed) {
    let value = seed | 0;
    return () => {
      value = (Math.imul(1664525, value) + 1013904223) | 0;
      return (value >>> 0) / 4294967296;
    };
  }
  // Smooth noise at integer pixel coordinates. Shared endpoints make tileable ridges.
  function noise(seed, x) {
    const sample = (n) => {
      let z = Math.imul(n, 747796405) + Math.imul(seed, 2891336453);
      z = Math.imul(z ^ (z >>> 16), 0x45d9f3b);
      return ((z ^ (z >>> 16)) >>> 0) / 2147483648 - 1;
    };
    const i = floor(x),
      t = x - i;
    return lerp(sample(i), sample(i + 1), t * t * (3 - 2 * t));
  }
  function rgb(r, g, b) {
    return (0xff000000 | (round(b) << 16) | (round(g) << 8) | round(r)) >>> 0;
  }
  function hex(s) {
    const c = parseInt(s, 16);
    return rgb(c >> 16, (c >> 8) & 255, c & 255);
  }
  function mix(a, b, f) {
    f = clamp(f);
    return rgb(
      lerp(a & 255, b & 255, f),
      lerp((a >> 8) & 255, (b >> 8) & 255, f),
      lerp((a >> 16) & 255, (b >> 16) & 255, f),
    );
  }

  // Sky, cloud shadows/highlights, disc, successive ground planes, water, windows.
  const palettes = [
    [
      'Sunset',
      '63549e d579aa ff9b77 ffd483 ab6195 ff977f ffce88 fff4ba df7581 aa5980 684375 392d5b 201e40 11162a ffaf83 584e8b ffc56f',
    ],
    [
      'Daylight',
      '327dc7 5fc5ed 92dcec ffebbe a1d8ef eafafe fffff5 fffbd8 91bac7 648aa9 436f8b 245169 143248 0e2135 77dae6 166798 ffd996',
    ],
    [
      'Lilac',
      '443986 9e73db ef9ad8 ffcabb 7954b5 ca80d5 ffb7d7 fff1d5 b479c6 7955a3 503c88 322969 1e1c49 14122e dc98ce 57499d ffd388',
    ],
    [
      'Midnight',
      '080f30 172a60 33599a 73b9d4 19295d 345095 679ace fff5d7 425e99 2e4785 1c2d66 111e4b 0b1433 060c23 5287b9 17295d ffbb64',
    ],
    [
      'Aurora',
      '0d1b44 156078 4ec3aa f4df9a 256a82 50aeab 9ce4bd fffff0 53a399 306f7b 215069 12344a 102139 091428 5ccab0 1e4d72 ffcb86',
    ],
    [
      'Honey',
      'bf565d f58a55 ffb646 fff298 d66848 ffa948 ffe37e fffdd7 e79343 c55c3c 913844 5d233c 3d1e35 211833 ffbf50 91414a ffe680',
    ],
  ].map(([name, colors]) => ({ name, colors: colors.split(' ').map(hex) }));

  // Detail order is part of the v2 scene code. The fourth field selects
  // a default when the preset is opened. Saved recipes store every switch.
  const flock = ['birds', 'Birds', 'birds'];
  const pines = ['foreground', 'Pine trees', 'tree'];
  const meteors = ['meteors', 'Shooting stars', 'meteor'];
  const lanterns = ['lanterns', 'Floating lanterns', 'lantern'];
  const sails = ['sails', 'Sailboats', 'boat'];
  const surf = ['surf', 'Breaking waves', 'waves'];
  const scenes = [
    {
      name: 'Ember Lake',
      seed: 7631,
      palette: 0,
      sun: 44,
      cloud: 48,
      weather: 0,
      details: [
        ['feature', 'Lakeside cabin', 'house'],
        ['canoe', 'Fishing boat', 'boat'],
        ['lanterns', 'Floating lanterns', 'lantern', false],
        flock,
        pines,
        ['reeds', 'Water reeds', 'grass'],
      ],
    },
    {
      name: 'Neon City',
      seed: 2893,
      palette: 2,
      sun: 58,
      cloud: 25,
      weather: 0,
      details: [
        ['feature', 'Radio tower', 'tower'],
        ['metro', 'Elevated train', 'train'],
        ['blimp', 'Airship', 'balloon'],
        ['neon', 'Neon billboards', 'sign'],
        flock,
        ['foreground', 'Power lines', 'tower'],
      ],
    },
    {
      name: 'Azure Coast',
      seed: 6112,
      palette: 1,
      sun: 62,
      cloud: 56,
      weather: 0,
      details: [
        ['feature', 'Lighthouse', 'tower'],
        sails,
        ['arch', 'Sea arch', 'peak'],
        surf,
        flock,
        ['foreground', 'Wildflowers', 'flower'],
      ],
    },
    {
      name: 'Silent Peak',
      seed: 524,
      palette: 4,
      sun: 64,
      cloud: 18,
      weather: 3,
      details: [
        ['feature', 'Snowcap', 'peak'],
        ['camp', 'Campsite', 'tent'],
        meteors,
        ['mist', 'Lake mist', 'mist'],
        flock,
        pines,
      ],
    },
    {
      name: 'Red Canyon',
      seed: 5023,
      palette: 5,
      sun: 38,
      cloud: 30,
      weather: 0,
      details: [
        ['feature', 'Rock spires', 'peak'],
        ['river', 'Winding river', 'waves'],
        ['balloons', 'Hot air balloons', 'balloon'],
        ['tumbleweed', 'Tumbleweeds', 'grass'],
        flock,
        ['foreground', 'Cacti', 'cactus'],
      ],
    },
    {
      name: 'Sakura Shrine',
      seed: 8918,
      palette: 2,
      sun: 53,
      cloud: 34,
      weather: 0,
      sunX: 0.41,
      details: [
        ['gate', 'Torii gate', 'gate'],
        ['pagoda', 'Pagoda', 'house'],
        ['blossoms', 'Cherry blossoms', 'flower'],
        ['petals', 'Falling petals', 'leaf'],
        lanterns,
        flock,
      ],
    },
    {
      name: 'Cloud Haven',
      seed: 9218,
      palette: 1,
      sun: 61,
      cloud: 36,
      weather: 0,
      sunX: 0.69,
      details: [
        ['mill', 'Windmill', 'windmill'],
        ['falls', 'Waterfall', 'waves'],
        ['islands', 'Distant islands', 'peak'],
        ['balloons', 'Hot air balloons', 'balloon'],
        ['grove', 'Pine grove', 'tree'],
        flock,
      ],
    },
    {
      name: 'Orbit Rise',
      seed: 4025,
      palette: 3,
      sun: 65,
      cloud: 8,
      weather: 0,
      sunX: 0.19,
      horizon: 0.76,
      details: [
        ['planet', 'Ringed planet', 'planet'],
        ['moons', 'Twin moons', 'moon'],
        ['rocket', 'Rocket ship', 'rocket'],
        ['crystals', 'Crystal clusters', 'crystal'],
        ['satellite', 'Satellite', 'satellite'],
        meteors,
      ],
    },
    {
      name: 'Golden Rails',
      seed: 1545,
      palette: 5,
      sun: 53,
      cloud: 23,
      weather: 0,
      sunX: 0.63,
      horizon: 0.69,
      details: [
        ['rail', 'Passenger train', 'train'],
        ['turbines', 'Wind turbines', 'windmill'],
        ['poles', 'Telegraph poles', 'tower'],
        ['meadows', 'Wildflowers', 'flower'],
        ['woods', 'Hillside pines', 'tree'],
        flock,
      ],
    },
    {
      name: 'Palm Cove',
      seed: 6670,
      palette: 0,
      sun: 43,
      cloud: 31,
      weather: 0,
      sunX: 0.56,
      horizon: 0.61,
      details: [
        ['palms', 'Palm trees', 'tree'],
        ['hut', 'Stilt bungalow', 'house'],
        sails,
        surf,
        ['flowers', 'Hibiscus', 'flower'],
        flock,
      ],
    },
  ];
  function switches(scene, values) {
    return Object.fromEntries(
      scenes[scene].details.map(([key, , , on = true], i) => [key, values ? !!values[i] : on]),
    );
  }
  const sizes = {
    '16:9': [384, 216],
    '9:16': [216, 384],
    '1:1': [288, 288],
    '4:3': [320, 240],
    '21:9': [504, 216],
  };
  function preset(scene = 0, ratio = '16:9') {
    const { seed, palette, sun, cloud, weather } = scenes[scene];
    return {
      scene,
      seed,
      palette,
      sun,
      cloud,
      weather,
      ...switches(scene),
      natural: true,
      ratio,
    };
  }

  class Landscape {
    constructor(options) {
      const opt = (this.opt = { ...preset(options.scene), ...options });
      const [w, h] = sizes[opt.ratio];
      this.w = w;
      this.h = h;
      this.scale = min(1.16, h / 216, w / 280);
      const style = scenes[opt.scene];
      this.horizon = round(
        h * (style.horizon ?? (opt.scene === 1 ? 0.79 : opt.scene === 4 ? 0.72 : 0.655)),
      );
      const { scale: s, horizon: hy } = this;
      this.palette = palettes[opt.palette].colors;
      this.night = opt.palette === 3 || opt.palette === 4;
      this.sx = round(
        w *
          ((style.sunX ?? (opt.scene === 3 ? 0.32 : opt.scene === 2 ? 0.37 : 0.56)) +
            noise(opt.seed, 412) * 0.073),
      );
      this.sy = round(lerp(hy - 10 * s, 0.17 * h, opt.sun / 100));
      this.sr = round((this.night ? 16 : 21) * s);
      this.base = new Uint32Array(w * h);
      this.data = new Uint32Array(w * h);
      this.fore = new Uint32Array(w * h);
      this.target = this.base;
      this.water = [0, 2, 3, 5, 9].includes(opt.scene);
      this.lights = [];
      this.stars = [];
      this.waves = [];
      this.sky();
      this.clouds();
      switch (opt.scene) {
        case 0:
          this.alpine();
          break;
        case 1:
          this.city();
          break;
        case 2:
          this.coast();
          break;
        case 3:
          this.peak();
          break;
        case 4:
          this.desert();
          break;
        case 5:
          this.shrine();
          break;
        case 6:
          this.skyIslands();
          break;
        case 7:
          this.orbit();
          break;
        case 8:
          this.railway();
          break;
        case 9:
          this.cove();
          break;
      }
      this.landmarks();
      if (this.water) this.lake();
      this.target = this.fore;
      if (opt.foreground) this.foreground();
      this.nearby();
      this.front = [];
      for (let i = 0; i < this.fore.length; i++) if (this.fore[i]) this.front.push(i);
      this.target = this.data;
      this.makeParticles();
    }
    dot(x, y, c) {
      x = round(x);
      y = round(y);
      if (x >= 0 && x < this.w && y >= 0 && y < this.h) this.target[y * this.w + x] = c;
    }
    rect(x, y, width, height, c) {
      x = round(x);
      y = round(y);
      const right = min(this.w, x + round(width)),
        bottom = min(this.h, y + round(height));
      x = max(0, x);
      if (right <= x) return;
      for (let j = max(0, y); j < bottom; j++) this.target.fill(c, j * this.w + x, j * this.w + right);
    }
    line(x, y, u, v, c) {
      const n = max(1, round(max(abs(u - x), abs(v - y))));
      for (let i = 0; i <= n; i++) this.dot(lerp(x, u, i / n), lerp(y, v, i / n), c);
    }
    disk(x, y, r, c) {
      for (let j = -floor(r); j <= r; j++) {
        const dx = floor(sqrt(r * r - j * j));
        this.rect(x - dx, y + j, 2 * dx + 1, 1, c);
      }
    }
    sky() {
      const { w, h, horizon: hy, palette: p, sx, sy, sr, opt } = this;
      const rng = random(opt.seed + 61);
      const glow = this.night ? 0.22 : 0.66;
      for (let y = 0; y < h; y++) {
        const t = y / hy;
        const col =
          t < 0.38
            ? mix(p[0], p[1], t / 0.38)
            : t < 0.7
              ? mix(p[1], p[2], (t - 0.38) / 0.32)
              : mix(p[2], p[3], (t - 0.7) / 0.3);
        for (let x = 0; x < w; x++) {
          const d = sqrt((x - sx) ** 2 + (y - sy) ** 2) / sr;
          let c = mix(col, p[3], glow * max(0, 1 - d / 5.8) ** 2);
          c = mix(
            c,
            p[7],
            (d < 1.18 ? 0.19 : d < 1.42 ? 0.095 : d < 1.9 ? 0.045 : 0) + 0.18 * max(0, 1 - d / 2.8),
          );
          if (d <= 1) c = mix(p[7], hex('ffffff'), 0.46 * clamp((sy - y) / sr + 0.22));
          if (opt.palette === 4 && y < hy) {
            const ay = (sin(x / 53) * 0.15 + 0.32 + sin(x / 25) * 0.05) * hy;
            const f = (1 - clamp((ay - y) / (hy * 0.54))) ** 3 * clamp((ay - y) / 4);
            c = mix(c, p[6], f * (0.34 + 0.14 * noise(opt.seed, x / 3) + 0.28 * sin(x / 24)));
          }
          this.base[y * w + x] = c;
        }
      }
      const count = this.night ? 190 : opt.palette === 1 ? 0 : 34;
      for (let i = 0; i < count; i++) {
        const x = floor(rng() * w),
          y = floor(rng() * hy * (this.night ? 0.8 : 0.45));
        if ((x - sx) ** 2 + (y - sy) ** 2 > sr * sr * 1.4)
          this.stars.push({ x, y, base: this.base[y * w + x], q: rng(), large: rng() < 0.085 });
      }
    }
    clouds() {
      const { w, h, horizon: hy, palette: p, sx, sy, sr, opt, scale: s } = this;
      const rng = random(opt.seed + 128);
      const density = opt.cloud / 100;
      if (!density) return;
      // Build each bank from an overlapping chain of domes on a broken, flat base.
      const bank = (x0, y0, span, height, strength) => {
        const lobes = [];
        for (let i = 0; i < 26; i++) {
          const f = rng() * 2 - 1;
          const r = (1 - abs(f) * 0.87) * height * (0.26 + rng() * 0.8);
          lobes.push([x0 + f * span, r * (0.95 + rng() * 1.1), r]);
        }
        const offset = rng() * 400;
        for (let x = max(0, floor(x0 - span * 1.25)); x < min(w, x0 + span * 1.25); x++) {
          const dx = abs(x - x0) / span;
          let top = -1;
          for (const [cx, rx, r] of lobes) {
            if (abs(x - cx) < rx) top = max(top, sqrt(1 - ((x - cx) / rx) ** 2) * r);
          }
          if (top < 0) continue;
          top += noise(opt.seed, x / 2 + offset) * 1.4 + noise(opt.seed, x / 6 + offset) * 2;
          const low = round(
            y0 + noise(opt.seed + 7, x / 20 + offset) * height * 0.14 + noise(opt.seed, x / 8) * 1.3,
          );
          const rim = round(y0 - top);
          const light = clamp(1 - (abs(x - sx) / w) * 1.6);
          for (let y = max(0, rim); y <= low; y++) {
            if ((x - sx) ** 2 + (y - sy) ** 2 < sr * sr && y < sy + sr * 0.43) continue;
            const i = y * w + x;
            const k = (low - y) / height;
            let c = mix(p[4], p[5], 0.05 + (0.5 * y0) / hy + 0.28 * light);
            if (y - rim < 1 + light * 1.7 || low - y < 1) c = mix(p[5], p[6], 0.1 + 0.75 * light);
            else if (k < 0.22 + 0.12 * noise(opt.seed, x / 6 + offset) || y - rim < height * 0.18)
              c = mix(p[5], p[6], light * 0.18);
            else if (k < 0.4 + noise(opt.seed, x / 13) * 0.14) c = mix(c, p[5], 0.55);
            this.base[i] = mix(this.base[i], c, strength);
          }
        }
        for (let i = 0; i < 22; i++) {
          const x = round(x0 + span * (rng() * 2.5 - 1.25)),
            y = round(y0 + (rng() - 0.35) * height * 0.56);
          if (x < 0 || x >= w || y < 0 || y >= h) continue;
          const c = mix(this.base[y * w + x], rng() < 0.5 ? p[5] : p[6], strength * 0.72);
          this.rect(x, y, 1 + floor(rng() * span * 0.31), 1, c);
        }
      };
      for (let i = 0; i < round(27 * density); i++) {
        const x = rng() * w,
          y = hy * (0.14 + rng() * 0.74);
        bank(x, y, (8 + rng() * 37) * s, (1 + rng() * 5) * s, 0.57);
      }
      for (let i = 0; i < round(7 * density); i++) {
        const side = i % 2;
        const x = w * (side ? 0.87 + 0.17 * rng() : 0.16 * rng());
        const y = hy * (i < 2 ? 0.45 + rng() * 0.17 : i < 4 ? 0.21 + rng() * 0.25 : 0.46 + rng() * 0.45);
        bank(x, y, (55 + rng() * 56) * s, (16 + rng() * 30) * s * min(1, density * 2.3), 0.95);
      }
    }
    ridge(layer, base, amplitude, rough, c, shine, trees = 0) {
      const { w, h, opt, sx, horizon: hy, scale: s } = this;
      const seed = opt.seed + layer * 47;
      const rng = random(seed);
      const ys = [];
      for (let x = 0; x < w; x++) {
        const d = abs(x - sx) / w;
        const n =
          0.6 * noise(seed, x / 57) + 0.28 * noise(seed + 1, x / 21) + 0.12 * noise(seed + 2, x / 9);
        const detail = noise(seed + 4, x / 3.5) * 2 + noise(seed + 3, x) * 1.3;
        const y = round(hy - (base + amplitude * (d * 1.36 + n * 0.61) + detail * rough) * s);
        ys.push(y);
        this.rect(x, y, 1, h - y, c);
      }
      if (shine) {
        for (let x = 0; x < w; x++) {
          const dir = x < sx ? 1 : -1;
          let slope = (ys[clamp(x + 10 * dir, 0, w - 1)] - ys[x]) * 0.69;
          let len = round(slope + noise(seed, x / 4) * 6 + rng() * 2);
          for (let j = 0; j < len; j++) {
            const u = x + round(j * 0.56 * dir);
            if (ys[x] + j >= ys[u] && (j < len * 0.5 || rng() > 0.25)) this.dot(u, ys[x] + j, shine);
          }
        }
      }
      if (trees)
        for (let x = 0; x < w; x += 1 + rng() * 2)
          this.pine(x, ys[round(x)] + 2, 3 + trees * rng() * s, c, 0, rng);
      return ys;
    }
    pine(x, y, height, c, rim, rng) {
      x = round(x);
      y = round(y);
      height = round(height);
      const k = 0.09 + rng() * 0.12;
      const lean = (rng() - 0.5) * 0.08;
      const px = (t) => round(x + (height - t) * lean);
      const top = y - height;
      this.line(px(0), top, x, y, c);
      if (height > 32)
        this.rect(
          x - floor(height * 0.016),
          y - height * 0.29,
          1 + floor(height * 0.028),
          height * 0.31,
          c,
        );
      for (let j = 2; j < height * 0.91; j += 1 + floor(rng() * height * 0.044)) {
        for (const dir of [-1, 1]) {
          const width = round((0.37 + rng() * 0.8) * j * k);
          for (let u = 0; u <= width; u++) {
            const yy = round(top + j + u * 0.51 + rng() * max(1, height * 0.025));
            const xx = px(j) + u * dir;
            this.rect(xx, yy, 1, 1 + rng() * height * 0.047, c);
            if (rim && dir * (this.sx - x) > 0 && u > width * 0.66 && rng() < 0.6) this.dot(xx, yy, rim);
          }
        }
      }
    }
    alpine() {
      const { w, h, horizon: hy, palette: p, scale: s, opt } = this;
      this.ridge(1, 25, 57, 0.85, p[8], mix(p[8], p[6], 0.45));
      this.ridge(3, 18, 55, 0.6, p[9], mix(p[9], p[8], 0.55));
      this.ridge(8, 10, 38, 0.4, p[10], null, 3);
      this.ridge(6, -1, 29, 0.25, mix(p[10], p[11], 0.65), null, 6);
      const rng = random(opt.seed * 3);
      const x0 = round(w * 0.775);
      for (let x = 0; x < w; x++) {
        const right = x > x0 - 41 * s;
        if (!right && x > w * 0.28) continue;
        const d = right ? (x - x0) / w : 0.17 - x / w;
        const y = hy - round(max(0, 4 + d * 53 + noise(opt.seed, x / 17) * 2) * s);
        this.rect(x, y, 1, h - y, p[12]);
        if (x % 2 === 0 && d > -0.06)
          this.pine(x, y + 2, (4 + max(0, d + 0.05) * 69) * (0.55 + rng() * 0.8) * s, p[12], 0, rng);
      }
      if (opt.feature) this.cabin(x0, hy - 4 * s);
    }
    cabin(x, y) {
      const { palette: p, scale: s, horizon: hy } = this;
      const wall = mix(p[11], p[8], 0.3);
      const timber = mix(p[10], p[8], 0.5);
      const r = (dx, dy, w, h, c) => this.rect(x + dx * s, y + dy * s, max(1, w * s), max(1, h * s), c);
      r(-13, -10, 29, 11, p[13]);
      r(-12, -10, 12, 10, wall);
      r(1, -9, 14, 8, p[11]);
      r(6, -21, 3, 7, p[12]);
      r(5, -21, 5, 1, p[13]);
      for (let i = 0; i < 10; i++) {
        r(-6 - i, -19 + i, 17 + i * 2, 1.5, p[13]);
        r(-5 + i, -19 + i, 16, 1.5, i === 0 ? p[9] : p[11]);
        r(-6 - i, -19 + i, 1, 1.5, p[8]);
        if (i >= 2) r(-6 - i + 2, -19 + i, i * 2 - 3, 1.5, wall);
      }
      for (const a of [-10, -6, 3, 9]) {
        r(a - 1, -7, 4, 6, timber);
        r(a, -6, 2, 4, p[16]);
        r(a, -5, 1, 2, p[7]);
      }
      r(-7, -13, 2, 3, p[16]);
      r(-2, -7, 2, 7, p[13]);
      r(-30, 1, 46, 2, p[13]);
      for (let i = -29; i < 0; i += 6) r(i, 0, 1, 5, p[13]);
      r(-29, 0, 18, 1, p[10]);
      this.smoke = [round(x + 7 * s), round(y - 21 * s)];
      this.lights.push([x - 5 * s, hy, p[16]], [x + 8 * s, hy, p[16]]);
    }
    city() {
      const { w, h, horizon: hy, palette: p, scale: s, opt } = this;
      const rng = random(opt.seed + 11);
      this.ridge(5, 23, 17, 0.4, p[8], null);
      for (let layer = 0; layer < 4; layer++) {
        const c = p[9 + layer],
          side = mix(c, p[7 + layer], 0.36);
        for (let x = -5; x < w; ) {
          const bw = round((6 + layer * 3 + rng() * 13) * s);
          const height = (rng() ** 2 * 55 + 15) * s;
          const y = round(hy + (layer - 1.8) * 13 * s - height);
          this.rect(x, y, bw, h, c);
          this.rect(x, y, bw * 0.24, h, side);
          this.rect(x + 2, y - 3, bw * 0.51, 4, c);
          if (rng() < 0.38) this.rect(x + 4, y - 10, 1, 9, c);
          if (rng() < 0.4) this.rect(x, y, bw, 1, p[8]);
          const color = [p[16], p[6], hex('85e1f1'), hex('ff6c95')][floor(rng() * 4)];
          for (let v = y + 3; v < min(y + 110, h); v += 4) {
            for (let u = x + 2; u < x + bw - 1; u += 3) {
              if (rng() < 0.54) continue;
              const bright = mix(c, color, (0.22 + layer * 0.18) * (0.6 + rng() * 0.4));
              this.rect(u, v, 1 + layer * 0.3, 2, bright);
              if (rng() < 0.06) this.lights.push([u, v, color]);
            }
          }
          if (layer > 1 && rng() < 0.42) {
            this.rect(x + 2, y + 3, 5, 18, p[12]);
            this.rect(x + 2, y + 3, 4, 17, color);
            for (let j = 0; j < 5; j++) this.rect(x + 2 + round(rng() * 2), y + 4 + 3 * j, 2, 2, c);
          }
          x += bw + round(rng() * 3);
        }
        if (layer === 1 && opt.feature) {
          const tx = round(w * 0.32),
            ty = round(hy * 0.22);
          const z = hy - ty;
          for (let j = 1; j < z; j++) {
            const a = round((j / z) ** 2 * 21 * s);
            const c = floor(j / 8) % 2 ? p[11] : p[9];
            this.rect(tx - a, ty + j, 2, 1, c);
            this.rect(tx + a, ty + j, 2, 1, c);
            if (j % 7 === 0) {
              this.rect(tx - a, ty + j, 2 * a + 1, 1, p[11]);
              this.line(tx - a, ty + j, tx + a, ty + j + 7, p[10]);
              this.line(tx + a, ty + j, tx - a, ty + j + 7, p[10]);
            }
          }
          for (const j of [0.36, 0.64]) {
            const y = ty + round(j * z),
              b = round(j * 16 * s);
            this.rect(tx - b, y, 2 * b + 2, 7, p[11]);
            this.rect(tx - b, y + 1, 2 * b + 2, 2, p[16]);
          }
          this.lights.push([tx + 1, ty, hex('ff4666')]);
          this.rect(tx, ty, 2, 2, p[16]);
        }
      }
    }
    coast() {
      const { w, h, horizon: hy, palette: p, scale: s, opt } = this;
      const rng = random(opt.seed);
      for (let x = 0; x < w; x++) {
        let z = 10 * noise(opt.seed, x / 30) + 6 * noise(opt.seed + 2, x / 17) + 2 * rng() - 4;
        if (z > 0) this.rect(x, hy - z * s, 1, h, p[9]);
        const d = x / w - 0.65;
        if (d < 0) continue;
        z = round(
          (clamp(d * 7) * 35 +
            5 * noise(opt.seed + 3, x / 29) +
            5 * noise(opt.seed, x / 8) +
            rng() * 2) *
            s,
        );
        if (z <= 0) continue;
        const c = mix(p[11], p[9], 0.13 + 0.2 * noise(opt.seed + 4, x / 5));
        this.rect(x, hy - z, 1, h, c);
        this.rect(x, hy - z, 1, z * 0.34 * rng(), p[10]);
        this.rect(x, hy - z - 2, 1, 2 + round(rng() * 4), mix(p[10], p[3], 0.44));
      }
      if (!opt.feature) return;
      const tx = round(0.793 * w),
        ty = hy - round(34 * s);
      const white = mix(p[7], hex('ffffff'), 0.5),
        red = hex('d5554e');
      for (let j = 0; j < 44 * s; j++) {
        const a = round(4 * s + j * 0.095);
        const c = floor(j / (9 * s)) % 2 ? red : white;
        this.rect(tx - a, ty + j - 39 * s, 2 * a + 1, 1, c);
        this.rect(tx + 1, ty + j - 39 * s, a, 1, mix(c, p[11], 0.34));
      }
      const y = ty - 40 * s;
      this.rect(tx - 6 * s, y, 13 * s, 2, p[12]);
      this.rect(tx - 4 * s, y - 7 * s, 9 * s, 7 * s, p[11]);
      this.rect(tx - 3 * s, y - 6 * s, 7 * s, 5 * s, p[16]);
      for (let i = -1; i < 2; i++) this.rect(tx + i * 3 * s, y - 7 * s, 1, 7 * s, p[12]);
      for (let i = 0; i < 6; i++) this.rect(tx - i * s, y + (i - 12) * s, i * 2 * s + 1, 1.4, red);
      this.rect(tx, y - 15 * s, 1, 4 * s, p[11]);
      for (let j = 0; j < 3; j++) this.rect(tx - 2 * s, y + (j * 11 + 5) * s, 2 * s, 4 * s, p[12]);
      this.rect(tx + 7 * s, ty - 8 * s, 16 * s, 11 * s, white);
      this.rect(tx + 6 * s, ty - 11 * s, 18 * s, 4 * s, red);
      this.rect(tx + 11 * s, ty - 5 * s, 3 * s, 7 * s, p[11]);
    }
    peak() {
      const { w, h, horizon: hy, palette: p, opt, scale: s } = this;
      const tx = round(w * 0.6),
        seed = opt.seed,
        rng = random(seed);
      this.ridge(7, 17, 26, 0.6, p[8], null);
      for (let x = 0; x < w; x++) {
        const dx = (x - tx) / s;
        const z = max(0, 1 - abs(dx) / 151) ** 1.7 * 94 + noise(seed, x / 8) * 2 + rng() * 1.2;
        const y = hy - round(z * s);
        const shade = noise(seed, x / 11) + 0.48 * noise(seed, x / 3);
        for (let j = 0; j < hy - y; j++) {
          const a = x + round(j * 0.42 * Math.sign(-dx));
          const n = noise(seed, a / 7) + noise(seed, a / 3) * 0.43;
          const left = dx + shade * 7 + j * 0.35 < 0;
          let c = left ? (n > 0.68 ? p[10] : p[9]) : n > 0.85 ? p[9] : p[10];
          if (opt.feature && z - j / s > 61 + shade * 7 + n * 4 + rng() * 3)
            c = left ? p[7] : mix(p[6], p[8], 0.5);
          this.dot(x, y + j, c);
        }
      }
      this.ridge(4, 6, 18, 0.4, p[11], null, 6);
      this.ridge(3, -2, 15, 0.2, p[12], null, 7);
    }
    desert() {
      const { w, h, horizon: hy, scale: s, palette: p, opt } = this;
      const rng = random(opt.seed + 2);
      const mesa = (x0, y, span, z, c) => {
        for (let x = round(x0 - span); x <= x0 + span; x++) {
          const d = abs(x - x0) / span;
          const v = d < 0.43 ? 0.96 : d < 0.55 ? 0.85 - (d - 0.43) * 4 : (0.38 * (1 - d)) / 0.45;
          const b = round(z * v + noise(opt.seed, x / 6) * 1.5 + rng() * 2);
          this.rect(x, y - b, 1, h - y + b, c);
          const edge = x < x0 ? 0.17 : 0.04;
          this.rect(x, y - b, 1, b * 0.8 + 1, mix(c, p[6], edge * (0.3 + rng() * 0.7)));
          this.rect(x, y - b * 0.18, 1, rng() * b * 0.18, mix(c, p[6], 0.1));
        }
      };
      this.ridge(8, 13, 20, 0.32, p[8], null);
      for (let i = 0; i < 8; i++)
        mesa(rng() * w, hy - 14 * s, (14 + rng() * 45) * s, (10 + 36 * rng()) * s, p[9]);
      if (opt.feature) {
        mesa(w * 0.23, hy, 44 * s, 78 * s, p[10]);
        mesa(w * 0.32, hy, 11 * s, 54 * s, p[10]);
        mesa(w * 0.82, hy, 35 * s, 52 * s, p[10]);
        mesa(w * 0.74, hy, 14 * s, 75 * s, p[10]);
      }
      for (let x = 0; x < w; x++) {
        const z = noise(opt.seed + 5, x / 69) * 5;
        this.rect(x, hy + z, 1, h, p[9]);
        this.rect(x, hy + z + 4, 1, h, mix(p[9], p[10], 0.3));
        this.rect(x, hy + z + noise(opt.seed, x / 52) * 7 + 13, 1, h, p[10]);
        this.rect(x, hy + noise(opt.seed + 1, x / 38) * 6 + 23, 1, h, p[11]);
        if (rng() < 0.24) this.rect(x, hy + rng() * 8 + 7, 3, 1, p[8]);
      }
    }
    lake() {
      const { w, h, horizon: hy, sx, sr, palette: p, opt } = this;
      const rng = random(opt.seed + 403);
      for (let y = hy; y < h; y++) {
        const f = (y - hy) / (h - hy);
        const water = mix(p[14], p[15], f ** 0.8);
        const offset = noise(opt.seed, y * 0.9) * (2 + f * 12);
        for (let x = 0; x < w; x++) {
          const dx = abs(x - sx) / sr;
          const ry = clamp(
            hy - 1 - round(f * hy * 0.79 + noise(opt.seed, x / 11 + y * 7) * f * 12),
            0,
            hy - 1,
          );
          const rx = clamp(round(x + offset + noise(opt.seed, x / 14 + y) * 4), 0, w - 1);
          const reflection = this.base[ry * w + rx];
          let c = mix(reflection, water, 0.22 + f * 0.64);
          c = mix(c, p[3], max(0, 1 - dx / 2) * 0.19);
          this.base[y * w + x] = c;
        }
      }
      for (let i = 0; i < w * 1.8; i++) {
        const f = rng(),
          x = rng() * w,
          y = hy + floor(f * (h - hy));
        const length = round(1 + (3 + f * 14) * rng());
        const c = this.base[y * w + floor(x)];
        this.rect(x, y, length, 1, mix(c, rng() < 0.5 ? p[14] : p[11], 0.12 + rng() * 0.23));
      }
      for (let i = 0; i < round(w * 0.94); i++) {
        const f = rng(),
          glow = i < w * 0.38;
        const x = glow ? sx + (rng() + rng() - 1) * (sr * 0.91 + f * 19) : rng() * w;
        const y = hy + floor(f * (h - hy));
        const length = round(1 + (3 + f * 11) * rng());
        this.waves.push({ x, y, length, q: rng(), glow });
      }
    }
    foreground() {
      const { w, h, scale: s, palette: p, opt, horizon: hy } = this;
      const rng = random(opt.seed * 71);
      if (opt.scene === 1) {
        const x0 = round(w * 0.835);
        this.rect(x0, h * 0.31, 5 * s, h, p[13]);
        for (let j = 0; j < 3; j++) {
          const y0 = round(h * 0.34 + j * 9 * s);
          this.rect(x0 - 12 * s, y0, 29 * s, 2, p[13]);
          for (let i = -2; i <= 2; i++) this.rect(x0 + 5 * i * s, y0 - 3, 2, 3, p[13]);
          for (let x = 0; x < w; x++) {
            const dx = (x0 - x) / w;
            const y = y0 + (dx > 0 ? dx * (0.7 - j * 0.14 - dx) : dx * (0.24 + dx)) * min(h, w * 0.64);
            this.dot(x, y, p[13]);
            if (j === 1) this.dot(x, y + 4 + sin(dx * 7) * 2, p[13]);
          }
        }
        this.rect(0, h - 16 * s, w, 17 * s, p[13]);
        this.rect(0, h - 31 * s, w, 2, p[13]);
        for (let x = 0; x < w; x += 18 * s) this.rect(x, h - 31 * s, 2, 16 * s, p[13]);
        return;
      }
      for (let x = 0; x < w; x++) {
        const f = x / w;
        let z = max(0.0, 1 - f * 2.5) ** 2 * 42 + max(0, 1 - (1 - f) * 3) ** 2 * 22;
        z += noise(opt.seed, x / 16) * 3 + noise(opt.seed, x / 5) * 1.3 + rng() * 2;
        if (opt.scene === 4) z += 19;
        if (z < 3) continue;
        const y = round(h - z * s);
        this.rect(x, y, 1, h, p[13]);
        if (rng() < 0.54) this.line(x, y + 1, x + (rng() - 0.5) * 5, y - rng() * 5, p[13]);
        if (z > 7 && rng() < 0.32) this.rect(x, y + 2 + rng() * 6, 2, 1, p[12]);
      }
      if (opt.scene === 0 || opt.scene === 3) {
        const flip = opt.scene === 3;
        for (let i = 0; i < 27; i++) {
          const t = rng(),
            x = round(t * w * 0.233);
          this.pine(
            flip ? w - x : x,
            h - 9 * s,
            (17 + 42 * (1 - t) + rng() * 21) * s,
            p[12],
            p[11],
            rng,
          );
        }
        for (const [u, z] of [
          [0.195, 54],
          [0.16, 96],
          [0.09, 137],
          [0.012, 169],
          [0.05, 113],
          [0.135, 79],
          [0.27, 37],
          [0.97, 60],
          [0.93, 42],
          [0.89, 29],
          [1, 80],
        ]) {
          this.pine((flip ? 1 - u : u) * w, h - 3, (z + rng() * 13) * s, p[13], p[12], rng);
        }
      }
      if (opt.scene === 4) {
        for (const [u, z] of [
          [0.104, 54],
          [0.18, 21],
          [0.91, 36],
          [0.8, 18],
        ]) {
          const x = u * w,
            y = h - 12 * s,
            k = (s * z) / 40;
          this.rect(x - 2 * k, y - 40 * k, 5 * k, 41 * k, p[13]);
          this.disk(x, y - 40 * k, 2 * k, p[13]);
          for (let i of [-1, 1]) {
            const v = y - (22 - i * 5) * k;
            this.rect(min(x, x + i * 8 * k), v, 9 * k, 4 * k, p[13]);
            this.rect(x + (i * 8 - 1.5) * k, v - 10 * k, 3 * k, 12 * k, p[13]);
            this.disk(x + i * 8 * k, v - 10 * k, 1.6 * k, p[13]);
          }
        }
      }
      if (opt.scene === 2) {
        for (let j = 0; j < 80; j++) {
          const x = rng() ** 2 * w * 0.25,
            y = h - rng() * 22 * s;
          const z = rng() * 13 * s;
          this.line(x, y, x - 2, y - z, p[13]);
          if (rng() < 0.35) this.disk(x - 2, y - z, 1.5, rng() < 0.4 ? p[16] : p[5]);
        }
      }
    }
    // Cached accents are drawn in depth order, then reflected by lake().
    landmarks() {
      const { opt, w, h, horizon: hy, scale: s, palette: p } = this;
      if (opt.metro) this.tracks(round(h * 0.76));
      if (opt.neon) {
        const x = round(w * 0.74),
          y = round(h * 0.51);
        const neon = hex('ff87bc');
        this.rect(x - 12, y - 10, 25, 21, p[12]);
        this.rect(x - 10, y - 8, 21, 17, p[10]);
        this.rect(x - 9, y - 7, 19, 15, p[13]);
        // A neon pixel heart on a rooftop billboard.
        ['01100110', '11111111', '11111111', '01111110', '00111100', '00011000'].forEach((row, j) => {
          for (let i = 0; i < 8; i++)
            if (row[i] === '1') this.rect(x - 8 + i * 2, y - 6 + j * 2, 2, 2, j < 3 ? neon : p[6]);
        });
        for (const u of [-9, 8]) this.rect(x + u, y + 11, 2, 12, p[12]);
      }
      if (opt.arch) {
        const cx = round(w * 0.146),
          r = round(29 * s);
        for (let i = -r; i <= r; i++) {
          const t = i / r;
          const height = round((0.88 - 0.46 * t ** 2 - 0.36 * t + 0.1 * noise(opt.seed, i / 4)) * r);
          const opening = round(0.46 * r * sqrt(max(0, 1 - ((t - 0.04) / 0.46) ** 2)));
          const c = mix(p[11], p[9], 0.3 + 0.24 * noise(5, i / 3));
          this.rect(cx + i, hy - height, 1, height - opening, c);
          this.rect(cx + i, hy - height, 1, 2, p[8]);
          if (opening) this.rect(cx + i, hy - opening - 3, 1, 3, p[12]);
        }
      }
      if (opt.camp) {
        const x = round(w * 0.278),
          y = hy - 3;
        this.rect(x - 27 * s, y, 52 * s, 4, p[12]);
        for (let j = 0; j < 17 * s; j++) {
          this.rect(x - j, y + j - 17 * s, j * 1.57 + 1, 2, mix(p[10], p[16], 0.8));
          this.rect(x + j * 0.56, y + j - 17 * s, 12 * s, 2, p[10]);
          this.rect(x - j * 0.39, y + j - 17 * s, j * 0.72, 2, p[12]);
          this.dot(x - j, y + j - 17 * s, p[7]);
        }
        this.rect(x - 17 * s, y - 1, 38 * s, 2, p[13]);
        this.lights.push([x - 19 * s, hy, p[16]]);
      }
      if (opt.river) {
        for (let y = hy + 5; y < h; y++) {
          const t = (y - hy - 5) / (h - hy - 5),
            dx = round((1 + t * t * 37) * s);
          const x = round(w * (0.49 + 0.18 * sin(10 * sqrt(t + 0.04)) + 0.06 * sin(8 * t)));
          this.rect(x - dx - 2, y, dx * 2 + 5, 1, p[8]);
          this.rect(x - dx, y, dx * 2 + 1, 1, mix(p[3], p[15], 0.19 + t * 0.7));
          if (y % 3 === 0) this.rect(x - dx * 0.45, y, dx * 0.8, 1, p[6]);
        }
      }
    }
    nearby() {
      const { w, h, scale: s, opt, palette: p } = this,
        rng = random(opt.seed + 204);
      if (opt.reeds) {
        for (let i = 0; i < 96; i++) {
          const x = (0.62 + rng() * 0.38) * w,
            y = h + rng() * 9;
          const z = (4 + rng() * 25) * (x / w - 0.45) * 2 * s;
          const dx = (rng() - 0.5) * 11;
          this.line(x, y, x + dx, y - z, p[13]);
          if (i % 6 === 0) this.rect(x + dx - 1, y - z - 4, 2, 6, p[12]);
        }
      }
      if (opt.blossoms) {
        // Angular branches with layered, dappled blossoms.
        for (const dir of [1, -1]) {
          const reach = dir === 1 ? 0.47 : 0.24;
          const xx = (f) => (dir === 1 ? f * w : (1 - f) * w);
          for (let i = 0; i < 8; i++) {
            const y = round((dir === 1 ? 49 : 28) * s);
            this.line(xx(0), y + i, xx(reach * 0.44), y * 0.49 + i * 0.73, p[13]);
            this.line(
              xx(reach * 0.44),
              y * 0.49 + i * 0.73,
              xx(reach * 0.84),
              y * 0.56 + i * 0.31,
              p[13],
            );
          }
          for (let i = 0; i < 38; i++) {
            const t = rng(),
              x = xx(t * reach),
              y = round(s * (rng() * 35 + 13 * (1 - t)) * (dir === 1 ? 1 : 0.69));
            this.line(xx(t * reach * 0.72), y * 0.53, x, y, p[12]);
            const radius = round((7 + rng() * 9) * (1 - t * 0.62) * s);
            const pink = mix(hex('ff8cb1'), p[5], 0.24);
            this.disk(x, y, radius, mix(pink, p[12], 0.52));
            this.disk(x - 1, y - radius * 0.44, radius * 0.95, mix(pink, p[12], 0.22));
            for (let j = 0; j < 42; j++) {
              const a = rng() * TAU,
                r = rng() * radius * 1.27;
              this.rect(
                x + cos(a) * r,
                y + sin(a) * r,
                1 + rng() * 3,
                1 + rng() * 2,
                [pink, hex('ffb4c6'), mix(pink, p[10], 0.5), hex('ffdaea')][floor(rng() * 4)],
              );
            }
          }
        }
      }
      if (opt.crystals || opt.meadows || opt.flowers) {
        for (let x = 0; x < w; x++) {
          const edge = (abs(x / w - 0.5) * 2) ** 3;
          const z = (2 + edge * 27 + rng() * 4 + noise(opt.seed, x / 18) * 3) * s;
          this.rect(x, h - z, 1, z + 1, p[13]);
          if (!opt.crystals && rng() > 0.27) {
            const y = h - z - rng() * 11 * s;
            this.line(x, h - z + 1, x - 2, y, p[12]);
            if (rng() < 0.25 && (!opt.flowers || edge > 0.1)) {
              const c = opt.flowers ? hex('ff6774') : rng() < 0.5 ? p[7] : hex('f36b46');
              this.disk(x - 2, y, (opt.flowers ? 3 : 1.5) * s, c);
              this.dot(x - 2, y, p[16]);
            }
          }
        }
      }
      if (opt.crystals) {
        const aqua = hex('72fff6');
        for (const [u, size] of [
          [0.045, 45],
          [0.119, 35],
          [0.165, 21],
          [0.845, 25],
          [0.91, 52],
          [0.975, 33],
        ]) {
          const x = u * w,
            y = h - 5 * s;
          for (let i = 0; i < 5; i++) {
            const z = (i === 0 ? size : size * (0.3 + rng() * 0.57)) * s;
            const dx = i === 0 ? -5 : (rng() - 0.5) * 36 * s;
            for (let j = 0; j < z; j++) {
              const b = round(min(z * 0.12, j * 0.45)),
                mid = x + dx * (1 - j / z);
              this.rect(mid - b, y - z + j, b + 1, 1, mix(aqua, p[11], j / z));
              this.rect(mid + 1, y - z + j, b, 1, mix(p[5], p[12], 0.31 + j / z));
              this.dot(mid - b, y - z + j, mix(p[7], p[10], j / z));
            }
          }
        }
      }
      if (opt.palms) {
        for (const [u, dir, z] of [
          [0.018, 1, 159],
          [0.076, 1, 99],
          [0.99, -1, 121],
        ]) {
          const v = h - 5,
            len = z * s,
            x = w * u,
            bend = dir * len * 0.32;
          for (let j = 0; j < len; j++) {
            const t = j / len,
              mid = x + bend * (1 - (1 - t) ** 2),
              a = s * (6 - 4 * t);
            this.rect(mid - a, v - j, 2 * a, 1.5, p[13]);
            if (j % 5 < 2) this.rect(mid - a, v - j, 1.1 * a, 1, p[12]);
          }
          const cx = x + bend,
            cy = v - len;
          for (let j = 0; j < 11; j++) {
            const side = j % 2 ? 1 : -1,
              span = (0.5 + rng() * 0.5) * min(len * 0.54, 70 * s);
            const up = (j / 10 - 0.57) * span * 1.8;
            for (let l = 0; l < span; l++) {
              const t = l / span,
                xx = cx + side * l,
                yy = cy - up * t - 16 * sin(PI * t) * s;
              const fringe = sin(PI * t) ** 0.6 * (0.34 + 0.73 * rng()) * 16 * s;
              this.rect(xx, yy, 2, 2, p[13]);
              this.line(xx, yy, xx + side * fringe * 0.46, yy + fringe, p[13]);
            }
          }
          this.disk(cx, cy + 4, 4 * s, p[13]);
        }
      }
    }
    tracks(y) {
      const { w, h, palette: p, scale: s } = this;
      this.rect(0, y, w, 4 * s, p[13]);
      this.rect(0, y, w, 1, p[9]);
      for (let x = 13; x < w; x += round(56 * s)) {
        this.rect(x, y + 3 * s, 5 * s, h, p[12]);
        for (const d of [-1, 1]) this.line(x + 2, y + 13 * s, x + d * 12 * s, y + 3 * s, p[13]);
      }
    }
    train(phase, y) {
      const { w, scale: s, palette: p, opt } = this;
      const pitch = round(37 * s),
        count = opt.metro ? 4 : 5,
        span = count * pitch;
      const head = round(mod(phase + 0.45, 1) * (w + span + 10) - 4);
      const cream = opt.metro ? mix(p[6], p[7], 0.49) : hex('ffedc1');
      for (let i = 0; i < count; i++) {
        const x = head - pitch * (i + 1);
        this.rect(x, y - 13 * s, pitch - 2, 11 * s, p[12]);
        this.rect(x + 1, y - 12 * s, pitch - 4, 9 * s, cream);
        this.rect(x, y - 6 * s, pitch - 2, 2 * s, opt.metro ? hex('f15698') : hex('c44439'));
        this.rect(x + 2, y - 3 * s, pitch - 6, 3 * s, p[13]);
        for (let j = 0; j < 6; j++)
          this.rect(x + (3 + j * 5) * s, y - 11 * s, 3.35 * s, 4 * s, opt.metro ? p[16] : p[11]);
        this.rect(x + 5 * s, y - 15 * s, 10 * s, 2 * s, p[11]);
        this.rect(x + 3 * s, y - 11 * s, 3 * s, 7 * s, p[10]);
      }
      this.rect(head - 3, y - 8 * s, 3, 3, p[7]);
    }
    shrine() {
      const { w, horizon: y, scale: s, palette: p, opt } = this;
      this.ridge(2, 21, 37, 0.8, p[8], mix(p[6], p[8], 0.45));
      this.ridge(6, 11, 28, 0.4, p[9], p[8]);
      this.ridge(8, 3, 18, 0.3, p[10], null, 5);
      this.ridge(3, -3, 15, 0.2, p[11], null, 6);
      if (opt.pagoda) {
        const x = round(w * 0.225),
          ty = round(y - 9 * s);
        this.rect(x - 24 * s, ty, 48 * s, 10 * s, p[12]);
        this.rect(x, ty - 67 * s, 1, 25 * s, p[12]);
        for (let j = 0; j < 4; j++) {
          const a = round((17 - 2 * j) * s),
            b = ty - j * 12 * s;
          this.rect(x - a * 0.6, b - 12 * s, 1.21 * a, 13 * s, p[12]);
          for (let k = -1; k < 2; k++) this.rect(x + k * a * 0.35 - 1, b - 7 * s, 2 * s, 4 * s, p[16]);
          for (let u = -a; u <= a; u++) {
            const t = abs(u) / a;
            const z = round((t ** 3 * 6 - t * 8 + 4) * s);
            this.rect(x + u, b - 10 * s - z, 1, z, p[12]);
            this.dot(x + u, b - 10 * s - z, p[8]);
          }
        }
      }
      if (opt.gate) {
        const x = round(w * 0.64),
          red = hex('e65043'),
          deep = mix(red, p[13], 0.61);
        for (const d of [-1, 1]) {
          for (let j = 0; j < 66 * s; j++) {
            const xx = x + d * (22 * s + j * 0.053);
            this.rect(xx - 3 * s, y - 66 * s + j, 7 * s, 1, deep);
            this.rect(xx - 3 * s, y - 66 * s + j, 3 * s, 1, red);
          }
          this.rect(x + d * 25 * s - 4 * s, y - 9 * s, 9 * s, 10 * s, p[12]);
          this.rect(x + d * 22 * s - 5 * s, y - 64 * s, 11 * s, 4 * s, p[13]);
        }
        for (let i = -41 * s; i <= 41 * s; i++) {
          const b = y - s * (63 + 7 * (i / (41 * s)) ** 4);
          this.rect(x + i, b - 4 * s, 2, 4.5 * s, p[13]);
          if (abs(i) < 37 * s) this.rect(x + i, b, 2, 4 * s, red);
        }
        this.rect(x - 33 * s, y - 51 * s, 66 * s, 4 * s, red);
        this.rect(x - 4 * s, y - 61 * s, 8 * s, 13 * s, deep);
        this.rect(x - 3 * s, y - 60 * s, 6 * s, 11 * s, p[12]);
        this.rect(x - 1, y - 58 * s, 2, 6 * s, p[16]);
        for (let i = -21 * s; i <= 21 * s; i++) {
          const b = y - 46 * s + 4 * s * (1 - (i / (21 * s)) ** 2);
          this.dot(x + i, b, p[13]);
          if (round(i) % 8 === 0) this.rect(x + i, b, 2, 4 * s, p[7]);
        }
      }
    }
    skyIslands() {
      const { w, h, palette: p, scale: s, opt } = this;
      const rng = random(opt.seed + 93);
      // A sea of clouds below the floating cliffs.
      for (let layer = 0; layer < 3; layer++) {
        for (let x = 0; x < w; x++) {
          const top =
            h * (0.69 + layer * 0.13) +
            s * (13 * noise(opt.seed + layer, x / 29) + 5 * noise(layer, x / 9) + rng() * 2);
          this.rect(x, top, 1, h, mix(p[4], p[8], layer * 0.2));
          this.rect(x, top, 1, 4 + rng() * 3, p[6]);
          this.rect(x, top + 5, 1, 5 + noise(opt.seed, x / 12) * 4, p[5]);
        }
      }
      const cliff = (x, y, r, c) => {
        for (let i = -floor(r); i < r; i++) {
          const f = abs(i) / r;
          const z = max(1, (1 - f ** 1.4) * r * (0.58 + 0.3 * noise(opt.seed, i / 9) + 0.17 * rng()));
          const col = mix(c, p[13], clamp(0.16 + 0.17 * noise(39, i / 6) + (i / r) * 0.12));
          this.rect(x + i, y, 1, z, col);
          this.rect(x + i, y, 1, z * 0.34, mix(col, p[9], 0.36));
          this.rect(x + i, y - 2 - rng() * 3, 1, 5 + rng() * 3, mix(c, p[3], 0.53));
          if (i % 7 === 0) this.rect(x + i, y + z, 1, rng() * 6, c);
        }
      };
      if (opt.islands) {
        for (const [u, v, z] of [
          [0.08, 0.45, 23],
          [0.69, 0.56, 19],
          [0.87, 0.47, 46],
          [0.94, 0.23, 13],
          [0.1, 0.87, 47],
          [0.72, 0.83, 21],
        ]) {
          const x = w * u,
            y = h * v;
          cliff(x, y, z * s, p[9]);
          for (let i = -2; i <= 2; i++)
            this.pine(x + i * z * s * 0.24, y, (rng() + 0.45) * z * s * 0.56, p[10], 0, rng);
        }
      }
      const x = round(w * 0.385),
        y = round(h * 0.56),
        r = round(min(68 * s, w * 0.24));
      cliff(x, y, r, p[11]);
      if (opt.grove) {
        for (let j = 0; j < 20; j++) {
          const dir = j < 13 ? -1 : 1;
          this.pine(x + dir * r * (0.47 + 0.44 * rng()), y, (13 + rng() * 28) * s, p[12], p[10], rng);
        }
      }
      if (opt.mill) {
        for (let j = 0; j < 37 * s; j++) {
          const a = round(6 * s + j * 0.19);
          this.rect(x - a, y + j - 40 * s, 2 * a, 1, p[7]);
          this.rect(x + 1, y + j - 40 * s, a, 1, mix(p[7], p[9], 0.65));
        }
        for (let i = 0; i < 14 * s; i++) this.rect(x - i, y - 51 * s + i, 2 * i + 1, 2, hex('bd544a'));
        this.rect(x - 3 * s, y - 13 * s, 6 * s, 10 * s, p[12]);
        this.rect(x - 2 * s, y - 25 * s, 4 * s, 5 * s, p[10]);
        this.rotors = [[x, y - round(35 * s), round(28 * s), 4]];
      }
      this.cascade = [x + round(r * 0.37), y - 3];
    }
    orbit() {
      const { w, h, horizon: hy, palette: p, scale: s, opt } = this;
      if (opt.planet) {
        const cx = round(w * 0.61),
          cy = round(h * 0.345),
          r = round(49 * s);
        const c0 = mix(p[5], hex('eb90dd'), 0.45),
          c1 = mix(p[9], hex('8c5af4'), 0.55);
        for (let y = max(0, cy - r - 10); y <= min(h - 1, cy + r + 10); y++) {
          for (let x = max(0, cx - 2 * r); x <= min(w - 1, cx + 2 * r); x++) {
            const u = (x - cx) / r,
              v = (y - cy) / r,
              dist = u * u + v * v;
            const a = u * 0.937 - v * 0.35,
              b = u * 0.35 + v * 0.937;
            const ring = sqrt(a * a + 36 * b * b);
            if (dist <= 1) {
              const z = sqrt(1 - dist),
                stripe = floor((b + 0.09 * z) * r);
              let c = mix(
                c0,
                c1,
                clamp(0.44 + 0.25 * b + 0.31 * noise(opt.seed, stripe / 6) + 0.12 * noise(97, stripe)),
              );
              c = mix(c, p[12], clamp(0.48 + 0.5 * u + 0.22 * v - 0.4 * z));
              if (z < 0.25) c = mix(c, p[7], (0.25 - z) * 2.4);
              this.dot(x, y, c);
            }
            if ((b > 0 || dist > 1) && ring > 1.15 && ring < 1.97) {
              const k =
                ring > 1.82
                  ? p[6]
                  : ring > 1.73
                    ? 0
                    : ring > 1.6
                      ? p[7]
                      : ring > 1.4
                        ? c0
                        : ring > 1.33
                          ? 0
                          : p[5];
              if (k) this.dot(x, y, mix(k, p[7], 0.24 * noise(17, ring * 60) + 0.17));
            }
          }
        }
      }
      if (opt.moons) {
        for (const [u, v, r] of [
          [0.345, 0.19, 9],
          [0.884, 0.53, 12],
        ]) {
          this.disk(u * w, v * h, r * s, p[6]);
          this.disk(u * w + 2, v * h + 1, r * s * 0.9, p[9]);
          this.disk(u * w + 1, v * h - 2, r * s * 0.24, p[10]);
        }
      }
      this.ridge(1, 8, 24, 0.7, p[9], p[6]);
      this.ridge(6, -7, 27, 0.5, p[10], p[8]);
      this.ridge(3, -23, 25, 0.4, p[11], p[9]);
      const rng = random(opt.seed);
      for (let x = 0; x < w; x++) {
        const t = round(hy + 7 * s + noise(opt.seed, x / 22) * 4 * s);
        this.rect(x, t, 1, h, p[11]);
        this.rect(x, t, 1, 2, p[9]);
        this.rect(x, h - 17 * s - noise(4, x / 35) * 5, 1, h, p[12]);
        if (rng() > 0.61) this.rect(x, t + rng() * (h - t), rng() * 6, 1, p[10]);
      }
      if (opt.rocket) {
        const x = round(w * 0.27),
          y = round(hy + 12 * s);
        this.rect(x - 16 * s, y, 32 * s, 3 * s, p[13]);
        for (let j = 0; j < 42 * s; j++) {
          const a = round(min(7 * s, sqrt(j * s) * 1.9));
          this.rect(x - a, y - 45 * s + j, 2 * a + 1, 1, j < 9 * s ? p[5] : p[7]);
          this.rect(x + 1, y - 45 * s + j, a, 1, j < 9 * s ? p[10] : p[8]);
          if (j > 30 * s)
            for (const d of [-1, 1])
              this.rect(x + d * (j - 20 * s) * 0.58, y - 45 * s + j, 3 * s, 5 * s, p[5]);
        }
        this.disk(x, y - 24 * s, 4 * s, p[12]);
        this.disk(x, y - 24 * s, 2.7 * s, p[6]);
        this.rect(x - 6 * s, y - 5 * s, 12 * s, 5 * s, p[13]);
      }
    }
    railway() {
      const { w, h, horizon: hy, scale: s, opt, palette: p } = this;
      const rng = random(opt.seed + 27);
      this.ridge(2, 5, 27, 0.5, p[8], mix(p[8], p[6], 0.4));
      this.ridge(9, -8, 26, 0.4, p[9], null, 4);
      const deck = round(h * 0.62);
      this.deck = deck;
      if (opt.turbines) {
        this.rotors = [];
        for (const [u, z] of [
          [0.17, 40],
          [0.288, 71],
          [0.41, 36],
          [0.9, 49],
        ]) {
          const x = round(u * w),
            y = deck - round(z * s);
          this.rect(x - 1, y, 2.4 * s, deck - y, p[10]);
          this.rotors.push([x, y, round(0.43 * z * s), 3]);
        }
      }
      for (let x = 0; x < w; x++) {
        const y = round(hy + (0.2 - abs(x / w - 0.5)) * 42 * s + 10 * s * noise(opt.seed, x / 36));
        this.rect(x, y, 1, h, p[11]);
        if (opt.woods && x % 3 === 0) this.pine(x, y + 4, (9 + 25 * rng()) * s, p[12], 0, rng);
        const span = round(49 * s),
          t = ((x % span) - span / 2) / (span * 0.42);
        const z = abs(t) >= 1 ? h : round((6 + 18 * (1 - sqrt(1 - t * t))) * s);
        this.rect(x, deck, 1, z, p[12]);
        this.rect(x, deck, 1, 3 * s, p[10]);
        if (z < h) this.rect(x, deck + z - 2, 1, 2, p[10]);
        if (abs(t) > 1.08) this.rect(x, deck + 5 * s, 2, h, p[11]);
      }
      if (opt.poles) {
        const pitch = round(78 * s),
          height = round(28 * s);
        for (let x = 0; x < w; x++) {
          const f = (x % pitch) / pitch;
          const y = deck - height;
          if (x % pitch === 0) {
            this.rect(x, y - 3, 2, height + 3, p[12]);
            this.rect(x - 4, y, 10, 2, p[12]);
          }
          this.dot(x, y + f * (1 - f) * 22 * s, p[11]);
        }
      }
    }
    cove() {
      const { w, h, horizon: hy, scale: s, opt, palette: p } = this;
      for (let x = 0; x < w; x++) {
        const a = x / w;
        const z =
          s * max(0, 13 * noise(opt.seed, x / 26) + 5 * noise(7, x / 11) + 39 * abs(a - 0.56) - 6);
        this.rect(x, hy - z, 1, z + 1, p[9]);
        if (a > 0.71) this.rect(x, hy - z * 0.6, 1, z * 0.6 + 1, p[11]);
      }
      if (opt.hut) {
        const x = round(w * 0.73);
        for (let i = 0; i < 26 * s; i++) {
          this.rect(x - i, hy - 45 * s + i, 2 * i + 1, 2, mix(p[11], p[16], 0.23 + 0.15 * sin(i * 2)));
        }
        this.rect(x - 17 * s, hy - 19 * s, 34 * s, 14 * s, p[12]);
        for (const u of [-12, -8, 1, 5, 9]) this.rect(x + u * s, hy - 16 * s, 3 * s, 6 * s, p[16]);
        this.rect(x - 28 * s, hy - 6 * s, 99 * s, 2 * s, p[13]);
        for (let j = -2; j < 7; j++) this.rect(x + j * 11 * s, hy - 7 * s, 2 * s, 8 * s, p[13]);
        this.lights.push([x, hy, p[16]]);
      }
    }
    animateDetails(phase) {
      const { w, h, horizon: hy, scale: s, opt, palette: p, data } = this;
      const a = phase * TAU;
      if (opt.canoe) {
        const x = round(w * 0.374 + 8 * sin(a)),
          y = hy + round((h - hy) * 0.47 + sin(2 * a));
        for (let j = 0; j < 4 * s; j++) this.rect(x - 13 * s + j, y + j, 27 * s - 2 * j, 1, p[13]);
        this.rect(x - 8 * s, y - 2 * s, 16 * s, 2 * s, p[11]);
        this.disk(x - 3 * s, y - 8 * s, 2.5 * s, p[12]);
        this.rect(x - 5 * s, y - 6 * s, 5 * s, 6 * s, p[13]);
        this.line(x - 3 * s, y - 5 * s, x + 11 * s, y - 15 * s + sin(a), p[12]);
        this.line(x + 11 * s, y - 15 * s + sin(a), x + 16 * s, y, p[11]);
        this.rect(x - 10 * s, y - 4 * s, 2, 4, p[16]);
        for (let i = 0; i < 3; i++)
          this.rect(x - 9 * s + 2 * sin(a + i), y + 5 + i * 2, 16 * s - i * 4, 1, p[10]);
      }
      if (opt.lanterns) {
        for (let i = 0; i < 10; i++) {
          const x = round(w * (0.09 + i * 0.091) + 4 * cos(a + i * 3));
          const y =
            hy + round((h - hy) * (0.12 + 0.54 * (0.5 + 0.5 * sin(31 * i))) + 1.2 * sin(a * 2 + i));
          for (let j = 0; j < 4; j++) this.rect(x - 3 + 2 * cos(a + i + j), y + j * 2, 6 - j, 1, p[16]);
          this.rect(x - 4, y - 1, 9, 2, p[12]);
          this.rect(x - 3, y - 7, 7, 6, hex('f5723e'));
          this.rect(x - 2, y - 6, 5, 5, p[16]);
          this.rect(x - 1, y - 5, 3, 4, p[7]);
        }
      }
      if (opt.metro) this.train(phase, round(h * 0.76));
      if (opt.rail) this.train(phase, this.deck);
      if (opt.blimp) {
        const x = round(w * 0.73 + cos(a) * 23 * s),
          y = round(h * 0.18 + sin(a) * 4 * s);
        this.rect(x - 23 * s, y - 6 * s, 7 * s, 13 * s, p[11]);
        this.rect(x - 6 * s, y + 6 * s, 12 * s, 5 * s, p[12]);
        for (let i = -7 * s; i <= 7 * s; i++) {
          const dx = round(20 * s * sqrt(max(0, 1 - (i / (7 * s)) ** 2)));
          this.rect(x - dx, y + i, dx * 2 + 1, 1, i < -3 * s ? p[8] : i < 1 ? p[10] : p[11]);
        }
        this.rect(x - 12 * s, y, 24 * s, 2 * s, p[6]);
        this.rect(x + 18 * s, y - 1, 2, 2, sin(4 * a) > 0.1 ? p[7] : p[5]);
      }
      if (opt.sails) {
        for (const [f, t, size] of [
          [0.336, 0.41, 1],
          [0.575, 0.15, 0.57],
        ]) {
          const x = round(f * w + cos(a + f * 9) * s * 12),
            y = round(hy + (h - hy) * t + sin(2 * a) * 1.3);
          const k = size * s;
          this.rect(x, y - 27 * k, 1, 27 * k, p[12]);
          for (let j = 0; j < 21 * k; j++) {
            const dy = y - 24 * k + j;
            this.rect(x + 2, dy, 1 + j * 0.49, 1, p[7]);
            if (j > 4 * k) this.rect(x - 1 - j * 0.49, dy, 1 + j * 0.42, 1, mix(p[6], p[7], 0.41));
          }
          for (let j = 0; j < 4 * k; j++) this.rect(x - 12 * k + j, y + j, 25 * k - 2 * j, 1, p[12]);
          this.rect(x - 14 * k, y + 4 * k, 31 * k, 1, p[7]);
          for (let j = 0; j < 5; j++)
            this.rect(
              x - 6 * k + sin(a * 2 + j) * 3,
              y + (7 + j * 2) * k,
              (11 - j) * k,
              1,
              mix(p[7], p[15], j * 0.14 + 0.26),
            );
        }
      }
      if (opt.surf) {
        for (let x = 0; x < w; x++) {
          const shore = round(
            h - 17 * s + sin(x / 57) * 6 * s + 4 * sin(2 * a + x / 32) + noise(opt.seed, x / 8) * 2,
          );
          if (opt.scene === 9) this.rect(x, shore, 1, h, mix(p[8], p[3], 0.49));
          for (let j = 0; j < 3; j++) {
            const y = round(shore - j * 12 * s + sin(x / 13 + j * 9 + a * 2) * 1.6);
            if (j === 0 || noise(j, x / 18 + sin(a) * 2) > 0.07) {
              this.rect(x, y, 1, 1.3 + (1 + sin(x * 4 + a * 3)) * 0.74, p[7]);
              if (x % 4 === 0) this.dot(x, y - 3, p[6]);
            }
          }
        }
      }
      if (opt.camp) {
        const x = round(w * 0.278 - 19 * s);
        for (let i = 0; i < 4; i++)
          this.rect(x + i - 2, hy - 6 - round(2 * sin(a * 7 + i)), 1, 4, p[16]);
        this.rect(x - 1, hy - 6, 2, 3, p[7]);
      }
      if (opt.mist) {
        for (let j = 0; j < 18 * s; j++)
          for (let x = 0; x < w; x++) {
            const idx = (hy + j) * w + x;
            const k =
              0.35 +
              0.31 * noise(opt.seed + (j % 3), x / 49 + sin(a) * 0.4) +
              0.16 * sin(j * 0.8 + cos(a) + x / 18);
            data[idx] = mix(data[idx], p[6], k * (1 - j / (18 * s)));
          }
      }
      if (opt.balloons) {
        const pos =
          opt.scene === 6
            ? [
                [0.76, 0.26, 12],
                [0.9, 0.16, 6],
              ]
            : [
                [0.19, 0.22, 11],
                [0.36, 0.31, 6],
              ];
        for (const [u, v, z] of pos) {
          const x = round(w * u + sin(a + v) * s * 12),
            y = round(h * v + cos(a * 2 + u * 8) * s * 4);
          const r = round(z * s);
          for (let j = -r; j <= r * 1.27; j++) {
            const dx = round(r * (j > 0 ? 1 - (0.53 * j) / r : sqrt(1 - (j / r) ** 2)));
            this.rect(x - dx, y + j, dx * 2 + 1, 1, hex('c04a54'));
            this.rect(x - dx * 0.64, y + j, dx * 1.13, 1, p[7]);
            this.rect(x - dx * 0.29, y + j, dx * 0.47, 1, hex('f7794b'));
          }
          for (let d of [-1, 1])
            this.line(x + d * r * 0.36, y + r * 1.26, x + d * r * 0.22, y + r * 1.68, p[12]);
          this.rect(x - r * 0.28, y + r * 1.64, r * 0.56, r * 0.42, p[12]);
        }
      }
      if (opt.tumbleweed) {
        for (let i = 0; i < 2; i++) {
          const x = round(mod(phase + 0.235 + i * 0.51, 1) * (w + 24) - 12);
          const y = round(h - 28 * s - abs(sin(5 * a + i)) * 11 * s);
          for (let j = 0; j < 16; j++) {
            const t = a * 6 + j * 2.39,
              b = (4 + (j % 4)) * s;
            this.line(
              x + b * cos(t),
              y + b * sin(t),
              x - 5 * s * cos(t + 0.74),
              y - 5 * s * sin(t + 0.74),
              j % 3 ? p[13] : p[9],
            );
          }
        }
      }
      if (opt.meteors) {
        for (let i = 0; i < 3; i++) {
          const t = mod(phase + i / 3 + 0.088, 1) * 4;
          if (t > 1) continue;
          const x = w * ([0.86, 0.43, 0.64][i] - 0.28 * t),
            y = h * (0.025 + 0.23 * t);
          for (let j = 0; j < 37 * s; j++) {
            const u = round(x + j),
              v = round(y - j * 0.47);
            if (u < 0 || v < 0 || u >= w) continue;
            const idx = v * w + u;
            data[idx] = mix(data[idx], p[7], min(1, 3 * sin(t * PI)) * (1 - j / (37 * s)));
          }
          if (t > 0.06 && t < 0.96) this.disk(x, y, 1.5, p[7]);
        }
      }
      if (opt.satellite) {
        const x = round(w * 0.34 + cos(a) * w * 0.092),
          y = round(h * 0.49 + sin(a) * 14 * s);
        this.line(x - 18 * s, y + 6 * s, x + 18 * s, y - 6 * s, p[7]);
        for (const d of [-1, 1])
          for (let j = 6 * s; j < 19 * s; j++) {
            const b = y - (d * j) / 3;
            this.rect(x + d * j, b - 3 * s, 1, 7 * s, j % 4 < 1 ? p[8] : p[10]);
            this.dot(x + d * j, b - 4 * s, p[6]);
          }
        this.rect(x - 4 * s, y - 3 * s, 8 * s, 7 * s, p[7]);
        this.rect(x - 2 * s, y - 2 * s, 5 * s, 6 * s, p[9]);
        this.line(x, y - 3 * s, x - 3 * s, y - 9 * s, p[7]);
        this.dot(x - 3 * s, y - 9 * s, p[16]);
      }
      if (this.rotors) {
        for (const [x, y, r, count] of this.rotors) {
          for (let j = 0; j < count; j++) {
            const angle = a + (j * TAU) / count + x * 0.02;
            const dx = cos(angle),
              dy = sin(angle);
            for (let k = 0; k < r; k += 0.5) {
              const b = count === 4 ? (k > 6 ? 5 : 1) : (1 - k / r) * 3 + 0.4;
              this.line(
                x + dx * k,
                y + dy * k,
                x + dx * k + dy * b,
                y + dy * k - dx * b,
                count === 4 ? p[12] : p[10],
              );
              if (count === 4 && k > 6 && floor(k) % 4 === 0)
                this.line(
                  x + dx * k + dy,
                  y + dy * k - dx,
                  x + dx * k + dy * 4,
                  y + dy * k - dx * 4,
                  p[16],
                );
            }
          }
          this.disk(x, y, 2.5, p[12]);
          this.dot(x, y, p[7]);
        }
      }
      if (opt.falls) {
        const [x, y] = this.cascade;
        for (let j = 0; j < h - y; j++) {
          const width = round(5 * s + 1.8 * sin(j / 35) + (j / (h - y)) * 4);
          for (let i = -width; i <= width; i++) {
            const streak = sin(a * 4 - j * 0.18 + i) + noise(9, i);
            const c = streak > 0.6 ? p[7] : streak > -0.45 ? hex('83efed') : hex('3bacd7');
            const idx = (y + j) * w + x + i;
            data[idx] = mix(c, data[idx], clamp((j / (h - y) - 0.49) * 2.5));
          }
        }
      }
      if (opt.petals)
        for (const { x, y, q, k } of this.particles.slice(0, 75)) {
          const t = mod(phase + q, 1),
            u = mod(x + w * t + 13 * sin(t * TAU * 3), w),
            v = mod(y + h * t, h);
          this.rect(u, v, k, 1, k === 2 ? hex('ffd4ea') : hex('ff95bd'));
          if (k === 3) this.dot(u + 1, v - 1, hex('ffeced'));
        }
    }
    makeParticles() {
      const rng = random(this.opt.seed + 45);
      this.particles = Array.from({ length: 250 }, () => ({
        x: rng() * this.w,
        y: rng() * this.h,
        q: rng(),
        k: 1 + floor(rng() * 3),
      }));
    }
    frame(phase) {
      const { w, h, horizon: hy, palette: p, opt, base, data, scale: s } = this;
      phase = mod(phase, 1);
      data.set(base);
      for (const { x, y, base: c, q, large } of this.stars) {
        const a = 0.51 + 0.4 * sin((phase + q) * TAU);
        if (data[y * w + x] !== c) continue;
        this.dot(x, y, mix(c, p[7], a));
        if (large && a > 0.64) {
          for (const [u, v] of [
            [1, 0],
            [-1, 0],
            [0, -1],
            [0, 1],
          ])
            this.dot(x + u, y + v, mix(c, p[7], a - 0.53));
        }
      }
      for (const { x, y, length, q, glow } of this.waves) {
        const a = (phase * 2 + q) * TAU;
        const dx = round(x + 3 * sin(a)),
          len = round(length * (0.63 + 0.36 * cos(a)));
        const c = base[y * w + clamp(dx, 0, w - 1)];
        const f = 0.54 + 0.46 * sin(a * 1.5);
        const tint = glow ? p[7] : p[14];
        this.rect(
          dx - len / 2,
          y,
          len,
          1,
          mix(c, tint, glow ? (0.22 + 0.77 * f) * (1 - (0.32 * (y - hy)) / (h - hy)) : 0.45 * f),
        );
      }
      for (const [x, y, c] of this.lights) {
        if (!this.water) {
          if (sin(phase * TAU + x * 4 + y) > 0.77) this.rect(x, y, 1, 2, c);
        } else
          for (let j = 2; j < 29; j += 3) {
            const a = sin(TAU * phase * 2 + j * 5 + x);
            const dx = round(x + 2 * a);
            this.rect(
              dx,
              y + j,
              round(3 + 2 * a),
              1,
              mix(base[(y + j) * w + dx], c, (0.6 + a * 0.31) * (1 - j / 29)),
            );
          }
      }
      if (this.smoke)
        for (let i = 0; i < 9; i++) {
          const t = mod(phase + i / 9, 1);
          const x = round(this.smoke[0] + t * 8 * s + sin(t * 11 + phase * TAU) * 1.4);
          const y = round(this.smoke[1] - t * 22 * s);
          const c = base[y * w + x];
          this.rect(x, y, 1 + t * 4, 2, mix(c, p[7], 0.46 * (1 - t)));
        }
      this.animateDetails(phase);
      if (opt.birds) {
        for (let i = 0; i < 6; i++) {
          const f = mod(phase + 0.327 + i * 0.024, 1);
          const x = round(f * (w + 16) - 8);
          const y = round(hy * (0.34 + 0.12 * sin(f * TAU + 0.2)) + [0, -4, 2, 7, -3, 4][i] * s);
          const a = round(1.5 * sin((phase * 9 + i * 0.31) * TAU));
          const k = i % 3 === 1 ? 3 : 2;
          this.line(x - k, y - a, x - 1, y, p[12]);
          this.line(x + 1, y, x + k, y - a, p[12]);
          this.dot(x, y + 1, p[12]);
          this.dot(x, y, p[12]);
        }
      }
      for (const i of this.front) data[i] = this.fore[i];
      if (opt.weather !== 0) {
        const kind = opt.weather;
        for (const { x, y, q, k } of this.particles.slice(0, [0, 250, 176, 45][kind])) {
          const a = (phase + q) * TAU;
          if (kind === 1) {
            const t = mod(phase * (k + 3) + q, 1);
            const u = round(mod(x - t * h * 0.24, w)),
              v = round(t * (h + 14) - 8);
            const c = data[v * w + u] || p[10];
            this.line(u, v, u - 1, v + 2 + k, mix(c, 0xffffffff, 0.17 + 0.09 * k));
          } else if (kind === 2) {
            const u = round(mod(x + 7 * sin(a) + 2 * sin(a * 4), w));
            const v = round(mod(y + phase * k * h, h));
            this.rect(
              u,
              v,
              k === 3 ? 2 : 1,
              k === 3 ? 2 : 1,
              mix(data[v * w + u] || p[9], 0xffffffff, 0.45 + 0.16 * k),
            );
          } else {
            const u = round(x + 7 * cos(a)),
              v = round(h * 0.39 + y * 0.6 + sin(a * 2) * 4);
            const f = (1 + sin(a * k)) * 0.5;
            const c = data[v * w + u];
            if (f > 0.5) this.disk(u, v, 2, mix(c, p[16], 0.21 * f));
            this.dot(u, v, mix(c, hex('ffff9e'), f));
          }
        }
      }
      return data;
    }
  }
  const api = {
    Landscape,
    preset,
    scenes,
    switches,
    palettes,
    sizes,
    registerDuskline,
    random,
    noise,
    mix,
    hex,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Duskline = api;
})(globalThis);
