// High resolution Duskline renderer. Scene units match the pixel renderer,
// while all edges, atmospheric layers and animated positions are continuous.
(function registerNatural(root) {
  'use strict';
  const { random, noise, scenes, palettes, sizes } = root.Duskline;
  const { PI, sin, cos, sqrt, abs, round, floor, max, min, pow } = Math;
  const tau = 2 * PI,
    clamp = (x) => min(1, max(0, x)),
    mod = (x) => x - floor(x);
  const rgba = (c, a) => 'rgba(' + [c & 255, (c >> 8) & 255, (c >> 16) & 255, a].join(',') + ')';
  const tint = (a, b, t) => root.Duskline.mix(a, b, t);
  const white = 0xffffffff,
    warm = 0xff97d6ff,
    ice = 0xffefffff;
  function canvas(w, h) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el;
  }
  class Natural {
    constructor(o, k = 3) {
      this.o = o;
      this.k = k;
      const [w, h] = sizes[o.ratio];
      this.w = w;
      this.h = h;
      const profile = scenes[o.scene];
      this.s = min(1.16, h / 216, w / 280);
      this.hy = h * (profile.horizon ?? (o.scene === 1 ? 0.81 : o.scene === 4 ? 0.69 : 0.638));
      this.sx =
        w * ((profile.sunX ?? [0.565, 0.56, 0.37, 0.3, 0.55][o.scene]) + 0.058 * noise(o.seed, 412));
      this.sy = this.hy - (this.hy - h * 0.07) * (0.06 + (0.92 * o.sun) / 100);
      this.night = o.palette === 3 || o.palette === 4;
      this.p = palettes[o.palette].colors.slice();
      if (o.palette === 0)
        this.p =
          '39466b c68991 ffab76 ffe1aa 845e76 f19272 ffd48b fffad6 b87570 995f65 624660 35334a 202133 101622 ffb57d 4b5973 ffb253'
            .split(' ')
            .map(root.Duskline.hex);
      if (o.palette === 1)
        this.p =
          '275b91 62acdc b0dbeb ffe6c1 8babbc d7e2e3 fff6df fffffa 87a3b1 577988 375469 253f50 132734 0c1928 63c0d1 146185 ffba77'
            .split(' ')
            .map(root.Duskline.hex);
      this.water = [0, 2, 3, 5, 9].includes(o.scene);
      this.back = canvas(w * k, h * k);
      this.front = canvas(w * k, h * k);
      this.use(this.back);
      this.sky();
      this.terrain();
      this.use(this.front);
      this.foreground();
      const rng = random(o.seed + 129);
      this.points = Array.from({ length: 590 }, () => [rng(), rng(), rng(), rng()]);
      this.glare = this.c.createRadialGradient(this.sx, this.hy, 1, this.sx, this.hy, h * 0.52);
      this.glare.addColorStop(0, rgba(this.p[3], 0.18));
      this.glare.addColorStop(1, rgba(this.p[9], 0));
    }
    use(el) {
      this.c = el.getContext('2d', { willReadFrequently: true });
      this.c.setTransform(this.k, 0, 0, this.k, 0, 0);
      this.c.lineJoin = 'round';
      this.c.lineCap = 'round';
    }
    color(v, a) {
      return typeof v === 'number' ? rgba(v, a ?? 1) : v;
    }
    rect(x, y, w, h, c, a) {
      this.c.fillStyle = this.color(c, a);
      this.c.fillRect(x, y, w, h);
    }
    shape(points, c, a) {
      const ctx = this.c;
      ctx.beginPath();
      for (let j = 0; j < points.length; j += 2) ctx.lineTo(points[j], points[j + 1]);
      ctx.closePath();
      ctx.fillStyle = this.color(c, a);
      ctx.fill();
    }
    line(x, y, u, v, c, width = 0.45, a) {
      const ctx = this.c;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(u, v);
      ctx.lineWidth = width;
      ctx.strokeStyle = this.color(c, a);
      ctx.stroke();
    }
    oval(x, y, r, b, c, a, angle = 0) {
      const ctx = this.c;
      ctx.beginPath();
      ctx.ellipse(x, y, abs(r), abs(b), angle, 0, tau);
      ctx.fillStyle = this.color(c, a);
      ctx.fill();
    }
    gradient(y, v, colors) {
      const g = this.c.createLinearGradient(0, y, 0, v);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), this.color(c)));
      return g;
    }
    halo(x, y, r, c, a) {
      const g = this.c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba(c, a));
      g.addColorStop(0.36, rgba(c, a * 0.37));
      g.addColorStop(1, rgba(c, 0));
      this.rect(x - r, y - r, 2 * r, 2 * r, g);
    }
    sky() {
      const { w, h, p, hy, sx: x, sy: y, o, s, night } = this;
      const rng = random(o.seed + 2);
      this.rect(0, 0, w, h, this.gradient(0, hy, [p[0], p[1], p[2], p[3]]));
      this.halo(x, y, w * 0.63, p[3], night ? 0.18 : 0.48);
      if (o.palette === 4) {
        for (let i = 0; i < w; i += 0.39) {
          const y0 = hy * (0.38 + 0.14 * sin(i / 50) + 0.047 * sin(i / 14));
          const strength = 0.22 + 0.18 * noise(8, i / 36) + rng() * 0.06;
          this.rect(
            i,
            0,
            0.5,
            y0,
            this.gradient(0, y0, [
              rgba(p[2], 0),
              rgba(p[2], 0.015),
              rgba(p[2], strength),
              rgba(p[2], 0.02),
            ]),
          );
        }
      }
      if (night || o.scene === 7)
        for (let i = 0; i < w * 1.4; i++) {
          const xx = rng() * w,
            yy = rng() * hy * 0.83;
          this.oval(xx, yy, 0.08 + rng() * 0.26, 0.08 + rng() * 0.26, white, rng() * 0.81);
          if (i % 14 === 0) this.halo(xx, yy, 1.5, white, 0.56);
        }
      const r = (night ? 9 : 12) * s;
      this.c.globalCompositeOperation = 'screen';
      this.halo(x, y, r * 7, p[3], night ? 0.3 : 0.67);
      this.halo(x, y, r * 2.5, p[7], 0.85);
      this.c.globalCompositeOperation = 'source-over';
      this.oval(x, y, r, r, white, 0.96);
      // Perspective compresses cloud banks near the horizon.
      const count = round(o.cloud * 0.46);
      for (let i = 0; i < count; i++) {
        const cx = rng() * w,
          cy = hy * (0.08 + rng() * 0.81);
        const z = (0.33 + rng() * 0.85) * (1.22 - cy / hy) * s,
          span = (23 + rng() * 68) * z;
        const light = clamp(1 - abs(cx - x) / (w * 0.6)),
          opacity = min(1, o.cloud / 30);
        for (let j = 0; j < 60; j++) {
          const dx = rng() * 2 - 1,
            a = cx + dx * span;
          const b = cy + noise(o.seed + i, dx * 4) * 3 * z;
          const radius = max(0.1, (1 - abs(dx)) * z * (2 + rng() * 11));
          const hh = radius * (0.16 + rng() * 0.42);
          const g = this.c.createRadialGradient(a, b, 0, a, b, radius * 1.5);
          const col = tint(p[4], p[6], clamp(light * 0.55 + (cy / hy) * 0.43));
          g.addColorStop(0, rgba(col, 0.29 * opacity));
          g.addColorStop(1, rgba(col, 0));
          this.c.save();
          this.c.translate(a, b);
          this.c.scale(1, hh / radius);
          this.c.translate(-a, -b);
          this.rect(a - radius * 1.5, b - radius * 1.5, radius * 3, radius * 3, g);
          this.c.restore();
          this.oval(a, b + hh * 0.73, radius * 1.3, 0.32 * z, p[6], 0.15 * opacity);
        }
      }
      if (o.scene === 7) this.cosmos();
    }
    pine(x, y, z, c, rng) {
      const lean = (rng() - 0.5) * 0.064 * z,
        ctx = this.c;
      this.shape([x - z * 0.012, y, x + lean, y - z, x + z * 0.012, y], c);
      if (z < 31) {
        const r = 0.158 * z;
        ctx.beginPath();
        for (let j = 0; j < 7; j++) {
          const t = 0.16 + j * 0.114,
            b = y - z + t * z,
            xx = x + lean * (1 - t),
            width = r * t * (0.6 + rng() * 0.75);
          ctx.moveTo(xx, b - 0.24 * z);
          ctx.lineTo(xx + width, b);
          ctx.lineTo(xx, b - z * 0.044);
          ctx.lineTo(xx - width, b + 0.024 * z);
          ctx.closePath();
        }
        ctx.fillStyle = rgba(c, 1);
        ctx.fill();
        return;
      }
      const spread = 0.14 + rng() * 0.073;
      // Batch each branch separately to avoid triangulating overlapping crowns.
      ctx.beginPath();
      const twig = (u, v, dx, dy, r) => {
        ctx.moveTo(u, v - r);
        ctx.lineTo(u + dx, v + dy);
        ctx.lineTo(u, v + r);
        ctx.closePath();
      };
      for (let side of [-1, 1]) {
        const rows = round(22 + z * 0.23);
        for (let i = 0; i < rows; i++) {
          ctx.beginPath();
          const t = 0.025 + ((i + rng()) / rows) * 0.915,
            cx = x + lean * (1 - t),
            cy = y - z + t * z;
          const dx =
            side * spread * z * (0.72 + 0.52 * rng()) * (0.06 + pow(t, 0.79)) * (0.48 + 0.52 * rng());
          const dy = abs(dx) * (0.27 + rng() * 0.48);
          twig(cx, cy, dx, dy, 1.2);
          const count = round(abs(dx) * 0.9) + 4;
          for (let j = 0; j < count; j++) {
            const f = rng(),
              xx = cx + f * dx,
              yy = cy + f * dy;
            const len = (0.6 + abs(dx) * 0.36) * (0.37 + rng() * 0.82) * (1 - f * 0.48);
            const rise = j % 3 === 0 ? -len * 0.45 : len * (0.46 + rng() * 0.75);
            const end = side * len * (0.34 + 0.42 * rng());
            twig(xx, yy, end, rise, 0.73);
            if (z > 39)
              for (let k = 0; k < 4; k++) {
                const f2 = rng();
                twig(
                  xx + end * f2,
                  yy + rise * f2,
                  side * (0.32 + len * rng() * 0.48),
                  (0.6 + rng() * 1.8) * Math.sign(rise),
                  0.49,
                );
              }
          }
          ctx.fillStyle = rgba(c, 1);
          ctx.fill();
        }
      }
    }
    ridge(layer, alt, amplitude, col, trees = 0) {
      const { w, h, sx, hy, s, p, o } = this,
        seed = o.seed + layer * 81,
        rng = random(seed);
      const levels = [];
      for (let i = 0; i <= w * 3; i++) {
        const x = i / 3,
          dist = abs(x - sx) / w;
        const n =
          noise(seed, x / 56) * 0.28 +
          noise(seed + 19, x / 17) * 0.105 +
          noise(seed + 2, x / 6) * 0.047 +
          noise(seed + 4, x / 2) * 0.026 +
          noise(seed + 8, x / 0.69) * 0.013;
        const y = hy - (alt + amplitude * (dist * 1.72 + n)) * s;
        levels.push(x, y);
      }
      this.shape(
        [...levels, w, h, 0, h],
        this.gradient(hy - (amplitude + alt) * s, hy, [col, tint(col, p[3], 0.16)]),
      );
      this.c.save();
      this.c.clip();
      this.halo(sx, hy, w * 0.48, p[3], 0.22);
      for (let i = 0; i < levels.length - 30; i += 2) {
        const x = levels[i],
          y = levels[i + 1];
        const len = max(0, levels[i + 29] - y + rng() * 5);
        const dir = x < sx ? -1 : 1;
        this.shape(
          [x, y, x + dir * len * 0.38, y + len * 2, x + dir * len * 0.85, y + len * 3],
          p[6],
          0.033,
        );
      }
      this.c.restore();
      if (trees)
        for (let i = 0; i < levels.length; i += 2 + floor(rng() * 3) * 2) {
          this.pine(levels[i], levels[i + 1] + 1, (2 + trees * rng()) * s, col, rng);
        }
    }
    terrain() {
      const { o, w, h, s, p, hy: y } = this;
      const rng = random(o.seed + 80);
      if (o.scene === 6) {
        this.islands();
        return;
      }
      if (o.scene === 4) {
        this.canyon();
        return;
      }
      if (o.scene === 7) {
        this.spaceGround();
        return;
      }
      if (o.scene === 1) {
        this.skyline();
        return;
      }
      if (o.scene === 8) {
        this.rails();
        return;
      }
      if (o.scene === 2 || o.scene === 9) {
        this.coast();
        return;
      }
      this.ridge(2, 17, 61, p[8]);
      if (o.scene === 3) this.summit();
      this.ridge(7, 11, 42, p[9]);
      this.ridge(8, 6, 31, p[10], 3.4);
      this.ridge(5, -3, 26, p[11], 6.3);
      // The headland behind the water line anchors the cabin and trees.
      for (const dir of [-1, 1]) {
        const d = dir === 1 ? 0.315 : 0.226,
          x = dir === 1 ? w : 0;
        const edge = x - dir * d * w;
        this.shape([x, y - 24 * s, edge, y - 1, edge, y + 1, x, y + 1], p[12]);
        for (let i = 0; i < 145; i++) {
          const t = rng();
          this.pine(edge + dir * d * w * t, y - t * 20 * s, (2 + t * 26 * rng()) * s, p[12], rng);
        }
      }
      if (o.scene === 0 && o.feature) this.cabin(w * 0.782, y - 3 * s);
      if (o.scene === 5) this.temple();
      if (o.camp) {
        const x = w * 0.31;
        this.oval(x, y, 27 * s, 2 * s, p[12]);
        this.shape(
          [x - 16 * s, y - 1, x - 5 * s, y - 17 * s, x + 7 * s, y - 17 * s, x + 17 * s, y - 1],
          p[11],
        );
        this.shape([x - 16 * s, y - 1, x - 5 * s, y - 17 * s, x + 4 * s, y - 1], warm);
        this.shape([x - 9 * s, y, x - 5 * s, y - 11 * s, x - 2 * s, y], p[12]);
        this.halo(x - 18 * s, y - 3, 10, warm, 0.9);
      }
    }
    cabin(x, y) {
      const { p, s } = this;
      this.c.save();
      this.c.translate(x, y);
      this.c.scale(s, s);
      this.rect(-32, 0, 58, 1.2, p[13]);
      for (let i = -30; i <= 20; i += 5) this.rect(i, 0, 0.83, 5, p[13]);
      this.rect(-13, -11, 29, 11, p[12]);
      this.shape([-13, -10, -5, -20, 3, -10, 3, 0, -13, 0], tint(p[11], warm, 0.15));
      this.rect(7, -22, 2.6, 7, p[12]);
      this.shape([-5, -21, 10, -21, 19, -9, 3, -9], p[13]);
      this.line(-15, -9, -5, -21, p[13], 1.6);
      this.line(-15, -10, -5, -22, p[6], 0.43);
      this.line(-5, -21, 10, -21, p[8], 0.36);
      for (let i = 0; i < 9; i++) this.line(-13, -i, 16, -i, p[13], 0.32, 0.56);
      for (const u of [-11, -6, 5, 11]) {
        this.rect(u - 1, -8, 4.7, 6.7, p[13]);
        this.rect(u, -7, 2.7, 4.6, p[16]);
        this.halo(u + 1, -5, 7, warm, 0.38);
        this.line(u + 1.35, -7, u + 1.35, -2, p[10], 0.34);
        this.line(u, -5.6, u + 2.7, -5.6, p[10], 0.34);
      }
      this.oval(-5, -13, 1.2, 1.2, warm);
      this.rect(-1, -7, 2.8, 7, p[13]);
      this.c.restore();
    }
    summit() {
      const { o, w, s, p, hy: y } = this;
      const rng = random(o.seed + 15),
        cx = w * 0.61;
      for (let x = 0; x < w; x += 0.28) {
        const u = (x - cx) / s,
          dy = pow(max(0, 1 - abs(u) / 159), 1.63) * 96 + noise(o.seed, x / 6) * 2;
        const f = noise(6, x / 10) * 0.2 + noise(50, x / 3) * 0.13;
        const color = tint(p[10], p[8], clamp(0.43 - u / 60 + f));
        this.rect(x, y - dy * s, 0.53, dy * s + 1, color);
        const z = dy - 59 + f * 40 + rng() * 2;
        if (o.feature && z > 0)
          this.rect(x, y - dy * s, 0.6, z * s, tint(p[8], white, clamp(0.57 - u / 50 + f)));
      }
    }
    temple() {
      const { o, w, p, hy: y, s } = this;
      if (o.pagoda) {
        const x = w * 0.22;
        this.rect(x - 18 * s, y - 5 * s, 36 * s, 6 * s, p[12]);
        this.rect(x - 0.5, y - 71 * s, 1, 58 * s, p[12]);
        for (let i = 0; i < 4; i++) {
          const b = y - (6 + 12 * i) * s,
            r = (18 - i * 2) * s;
          this.rect(x - r * 0.49, b - 12 * s, r * 0.98, 13 * s, p[12]);
          for (let j = -2; j <= 2; j++) this.rect(x + j * r * 0.18, b - 6 * s, 1.3 * s, 3 * s, warm);
          this.shape(
            [
              x - r,
              b - 12 * s,
              x - r * 0.6,
              b - 11 * s,
              x,
              b - 20 * s,
              x + r * 0.6,
              b - 11 * s,
              x + r,
              b - 12 * s,
              x + r * 0.68,
              b - 8 * s,
              x - r * 0.68,
              b - 8 * s,
            ],
            p[12],
          );
          this.line(x - r * 0.72, b - 8 * s, x + r * 0.72, b - 8 * s, p[8], 0.5);
        }
      }
      if (o.gate) {
        const x = w * 0.65;
        for (let d of [-1, 1]) {
          this.line(x + d * 25 * s, y, x + d * 21 * s, y - 62 * s, '#782b31', 6 * s);
          this.line(x + d * 25 * s - 1, y, x + d * 21 * s - 1, y - 62 * s, '#e65b40', 2.8 * s);
          this.rect(x + d * 25 * s - 4 * s, y - 9 * s, 8 * s, 9 * s, p[13]);
        }
        this.rect(x - 34 * s, y - 50 * s, 68 * s, 4 * s, '#b8372a');
        this.rect(x - 4 * s, y - 61 * s, 8 * s, 13 * s, p[12]);
        this.rect(x - 1, y - 58 * s, 2, 6 * s, p[16]);
        this.shape(
          [
            x - 40 * s,
            y - 67 * s,
            x - 19 * s,
            y - 63 * s,
            x + 19 * s,
            y - 63 * s,
            x + 40 * s,
            y - 67 * s,
            x + 37 * s,
            y - 61 * s,
            x + 16 * s,
            y - 58 * s,
            x - 16 * s,
            y - 58 * s,
            x - 37 * s,
            y - 61 * s,
          ],
          '#ba402d',
        );
        for (const j of [0, 21]) {
          const points = [];
          for (let i = -1; i <= 1.01; i += 0.05)
            points.push(x + i * (j ? 21 : 41) * s, y + s * (j - 63 - i * i * 4));
          this.c.beginPath();
          for (let k = 0; k < points.length; k += 2) this.c.lineTo(points[k], points[k + 1]);
          this.c.lineWidth = j ? 0.66 : 4 * s;
          this.c.strokeStyle = rgba(p[13], 1);
          this.c.stroke();
        }
        for (let u = -16; u <= 16; u += 8)
          this.rect(x + u * s, y - (42 + u * u * 0.009) * s, 1.7, 4, p[7]);
      }
    }
    coast() {
      const { o, w, h, p, s, hy: y } = this;
      const rng = random(o.seed);
      for (let x = 0; x < w; x += 0.25) {
        const d = x / w;
        const f = clamp((d - 0.635) * 7);
        const z = max(
          0,
          (0.17 - abs(d - 0.36)) * (45 + noise(o.seed, x / 13) * 52) + 6 * noise(12, x / 20),
        );
        this.rect(x, y - z * s, 0.7, z * s + 1, p[9]);
        const cliff = max(
          0,
          f * ((o.scene === 2 ? 37 : 13) + noise(4, x / 15) * 6 + noise(o.seed, x / 3) * 2) + rng(),
        );
        this.rect(
          x,
          y - cliff * s,
          0.63,
          cliff * s + 1,
          tint(p[11], p[9], 0.35 + noise(32, x / 3) * 0.22),
        );
        if (f > 0.1) this.rect(x, y - cliff * s, 0.6, 1 + rng() * 1.8, tint(p[10], p[3], 0.39));
      }
      if (o.arch) {
        const x = w * 0.145,
          r = 34 * s;
        this.shape(
          [
            x - r,
            y,
            x - r * 0.85,
            y - r * 0.66,
            x - r * 0.45,
            y - r * 0.92,
            x + r * 0.36,
            y - r * 0.78,
            x + r * 0.77,
            y - r * 0.38,
            x + r,
            y,
            x + r * 0.46,
            y,
            x + r * 0.32,
            y - r * 0.33,
            x + r * 0.02,
            y - r * 0.44,
            x - r * 0.24,
            y - r * 0.4,
            x - r * 0.43,
            y,
          ],
          p[10],
        );
      }
      if (o.feature || o.hut) {
        const x = w * (o.hut ? 0.76 : 0.793),
          b = y - (o.hut ? 7 : 33) * s;
        this.c.save();
        this.c.translate(x, b);
        this.c.scale(s, s);
        if (o.feature) {
          for (let j = 0; j < 5; j++) {
            const u = 8 - j * 0.75;
            this.shape(
              [-u, -j * 9, u, -j * 9, u - 0.75, -j * 9 - 9, -u + 0.75, -j * 9 - 9],
              j % 2 ? '#bd3932' : p[7],
            );
          }
          this.shape([1, 0, 8, 0, 4.25, -45, 1, -45], p[11], 0.36);
          this.rect(-6, -46, 12, 2, p[12]);
          this.rect(-4, -53, 8, 7, p[12]);
          this.rect(-3, -52, 6, 5, warm);
          this.halo(0, -49, 11, warm, 0.6);
          this.shape([-6, -53, 0, -59, 6, -53], '#a13b37');
          for (let j = 0; j < 3; j++) this.rect(-2, -39 + 13 * j, 1.9, 4, p[12]);
          this.rect(7, -8, 14, 9, p[7]);
          this.rect(6, -11, 16, 3, '#af5041');
        } else {
          this.rect(-17, -16, 34, 17, p[12]);
          this.rect(-28, 0, 96, 1.6, p[13]);
          for (let u = -22; u < 66; u += 11) this.rect(u, 0, 1, 9, p[13]);
          for (let u = -13; u <= 13; u += 5) this.rect(u, -13, 3, 7, warm);
          this.shape([-26, -16, 0, -38, 26, -16], p[11]);
          for (let u = -26; u <= 26; u++)
            this.line(0, -38, u, -15 - rng() * 2, p[16], 0.48, rng() * 0.38);
        }
        this.c.restore();
      }
    }
    skyline() {
      const { o, w, h, p, s } = this,
        rng = random(o.seed + 4);
      this.ridge(5, 31, 8, p[8]);
      for (let j = 0; j < 4; j++) {
        for (let x = -10; x < w; ) {
          const z = (6 + rng() * 19 + j * 2) * s;
          const y = h * (0.44 + 0.1 * j) - rng() ** 2 * 35 * s;
          this.rect(x, y, z, h, p[9 + j]);
          this.rect(x, y, z * 0.22, h, p[8 + j], 0.41);
          if (rng() > 0.5) this.rect(x + z * 0.2, y - 3, z * 0.55, 4, p[9 + j]);
          this.rect(x + 4, y - rng() * 10, 0.5, 12, p[9 + j]);
          const light = rng() > 0.4 ? p[16] : p[6];
          for (let row = y + 3; row < h; row += 3.8)
            for (let u = x + 1.5; u < x + z - 1.6; u += 3)
              if (rng() > 0.37) this.rect(u, row, 1.6, 1.96, light, 0.12 + rng() * 0.68);
          x += z + rng() * 3;
        }
        if (j === 1 && o.feature) {
          const x = w * 0.31,
            y = h * 0.15;
          for (let u = 0; u < h * 0.66; u += 2) {
            const z = 17 * (u / (h * 0.61)) ** 2;
            for (const d of [-1, 1]) this.line(x + d * z, y + u, x + d * z, y + u + 2, p[11], 2);
            if (u % 6 === 0) {
              this.line(x - z, y + u, x + z, y + u + 6, p[10], 0.9);
              this.line(x + z, y + u, x - z, y + u + 6, p[10], 0.9);
            }
          }
          for (let i = 0; i < 2; i++) {
            const r = 5 + 6 * i,
              b = y + h * (0.19 + 0.18 * i);
            this.rect(x - r, b, 2 * r, 6, p[11]);
            this.rect(x - r, b + 1, 2 * r, 1.6, p[16]);
          }
          this.halo(x, y, 6, warm, 0.83);
        }
      }
      if (o.neon) {
        const x = w * 0.74,
          y = h * 0.53;
        this.rect(x - 14, y - 11, 28, 22, p[13]);
        this.halo(x, y, 31, 0xff954aff, 0.5);
        this.c.save();
        this.c.fillStyle = '#ff93ca';
        this.c.font = '20px sans-serif';
        this.c.textAlign = 'center';
        this.c.fillText('♥', x, y + 7);
        this.c.restore();
        this.rect(x - 8, y + 11, 1, 19, p[12]);
        this.rect(x + 8, y + 11, 1, 19, p[12]);
      }
      if (o.metro) {
        this.rect(0, h * 0.76, w, 4, p[13]);
        for (let x = 5; x < w; x += 52) this.rect(x, h * 0.76, 5, h, p[12]);
      }
    }
    canyon() {
      const { w, h, s, p, hy: y, o } = this,
        rng = random(o.seed);
      this.ridge(3, 14, 20, p[8]);
      const rock = (x, z, r, c) => {
        for (let u = -r; u <= r; u += 0.3) {
          const f = abs(u) / r;
          const dy =
            z * (f < 0.45 ? 0.98 - 0.13 * f : f < 0.56 ? 0.86 - (f - 0.45) * 5 : 0.71 * (1 - f)) +
            noise(81, u / 7) * 2 +
            rng();
          this.rect(
            x + u,
            y - dy,
            0.66,
            dy + 1,
            tint(c, p[6], 0.09 + (u / r) * 0.11 + 0.06 * noise(14, u / 3)),
          );
        }
      };
      for (let j = 0; j < 11; j++) rock(rng() * w, (14 + 31 * rng()) * s, (21 + rng() * 34) * s, p[9]);
      if (o.feature)
        for (const [x, z, r] of [
          [0.23, 83, 44],
          [0.32, 54, 12],
          [0.82, 54, 35],
          [0.74, 74, 14],
        ])
          rock(x * w, z * s, r * s, p[10]);
      this.rect(0, y, w, h, this.gradient(y, h, [p[9], p[11], p[12]]));
      for (let i = 0; i < 350; i++)
        this.rect(rng() * w, y + rng() * (h - y), rng() * 8, 0.35, p[8], 0.36);
      if (o.river)
        for (let i = 0; i < h - y; i += 0.28) {
          const t = i / (h - y),
            x = w * (0.49 + 0.16 * sin(10 * sqrt(t + 0.04))),
            r = (1 + t * t * 37) * s;
          this.rect(x - r, y + i, r * 2, 0.6, tint(p[3], p[15], 0.21 + t * 0.66));
        }
    }
    islands() {
      const { w, h, o, s, p } = this,
        rng = random(o.seed);
      for (let j = 0; j < 3; j++) {
        const b = h * (0.76 + j * 0.12);
        this.rect(0, b, w, h, p[5]);
        for (let i = 0; i < 150; i++) {
          const x = rng() * w,
            y = b - 10 * noise(j, x / 31);
          this.oval(x, y, 15 + rng() * 23, 4 + rng() * 13, p[6], 0.7);
        }
      }
      const cliff = (x, y, r, c) => {
        for (let j = -r; j <= r; j += 0.33) {
          const f = abs(j / r),
            z = (1 - f ** 1.5) * r * (0.64 + noise(o.seed, j / 9) * 0.24 + rng() * 0.11);
          this.rect(x + j, y, 1.05, z, tint(c, p[12], 0.23 + 0.14 * noise(2, j / 3)));
          this.rect(x + j, y - 2 - rng() * 3, 1, 5 + rng() * 3, tint(c, p[3], 0.53));
        }
      };
      if (o.islands)
        for (const [u, v, z] of [
          [0.08, 0.48, 23],
          [0.68, 0.58, 19],
          [0.87, 0.46, 42],
          [0.93, 0.2, 11],
          [0.1, 0.85, 47],
          [0.72, 0.85, 21],
        ]) {
          cliff(w * u, h * v, z * s, p[9]);
          for (let i = -2; i <= 2; i++)
            this.pine(w * u + i * z * s * 0.24, h * v, (rng() + 0.45) * z * s * 0.56, p[10], rng);
        }
      const x = w * 0.385,
        y = h * 0.56,
        r = min(68 * s, w * 0.24);
      cliff(x, y, r, p[11]);
      if (o.grove)
        for (let i = 0; i < 22; i++)
          this.pine(
            x + (i < 15 ? -1 : 1) * r * (0.47 + 0.44 * rng()),
            y,
            (12 + 29 * rng()) * s,
            p[12],
            rng,
          );
      if (o.mill) {
        this.shape(
          [x - 13 * s, y - 3, x + 13 * s, y - 3, x + 6 * s, y - 40 * s, x - 6 * s, y - 40 * s],
          p[7],
        );
        this.shape([x, y - 3, x + 13 * s, y - 3, x + 6 * s, y - 40 * s, x, y - 40 * s], p[9], 0.49);
        this.shape([x - 12 * s, y - 38 * s, x, y - 53 * s, x + 12 * s, y - 38 * s], '#a44039');
        this.rect(x - 3 * s, y - 13 * s, 6 * s, 10 * s, p[12]);
        this.rect(x - 2 * s, y - 25 * s, 4 * s, 5 * s, p[10]);
        this.rotors = [[x, y - 35 * s, 29 * s, 4]];
      }
      this.cascade = [x + r * 0.37, y - 3];
    }
    cosmos() {
      const { o, w, h, p, s } = this;
      if (o.planet) {
        const x = w * 0.61,
          y = h * 0.34,
          r = 48 * s,
          c = this.c;
        c.save();
        c.translate(x, y);
        c.rotate(-0.37);
        const rings = (start) => {
          for (let j = 1.23; j < 1.99; j += 0.012) {
            if (j > 1.68 && j < 1.76) continue;
            c.beginPath();
            c.ellipse(0, 0, r * j, r * j * 0.16, 0, start, start + PI);
            c.lineWidth = 0.53;
            c.strokeStyle = rgba(j > 1.48 ? p[7] : p[6], 0.37 + sin(j * 151) * 0.22);
            c.stroke();
          }
        };
        rings(PI);
        this.oval(0, 0, r, r, '#926ec2');
        c.save();
        c.clip();
        for (let j = -r; j < r; j += 0.28) {
          this.rect(
            -r,
            j,
            r * 2,
            0.53,
            tint(p[6], 0xffd788de, 0.5 + noise(o.seed, j / 4)),
            0.37 + noise(2, j) * 0.21,
          );
        }
        const g = c.createRadialGradient(-r * 0.62, -r * 0.54, 0, -r * 0.4, -r * 0.4, r * 1.5);
        g.addColorStop(0, '#ffe5c4ba');
        g.addColorStop(0.4, '#9576dc45');
        g.addColorStop(0.9, '#070d27fa');
        this.rect(-r, -r, r * 2, r * 2, g);
        c.restore();
        rings(0);
        c.restore();
      }
      if (o.moons)
        for (const [u, v, r] of [
          [0.345, 0.19, 9],
          [0.894, 0.53, 12],
        ]) {
          this.oval(u * w, v * h, r * s, r * s, p[9]);
          this.halo(u * w - r * s * 0.56, v * h - r * s * 0.53, r * s * 1.4, p[6], 0.88);
        }
    }
    spaceGround() {
      const { o, w, h, hy: y, p, s } = this;
      this.ridge(1, 8, 27, p[9]);
      this.ridge(6, -4, 27, p[10]);
      this.ridge(3, -23, 25, p[11]);
      this.rect(0, y + 9 * s, w, h, this.gradient(y, h, [p[10], p[13]]));
      if (o.rocket) {
        this.c.save();
        this.c.translate(w * 0.27, y + 10 * s);
        this.c.scale(s, s);
        this.shape([-10, 0, -5, -19, 5, -19, 10, 0, 0, -7], p[8]);
        this.rect(-5, -34, 10, 32, p[7]);
        this.shape([-5, -34, 0, -47, 5, -34], p[5]);
        this.rect(0, -34, 5, 32, p[8], 0.75);
        this.oval(0, -25, 3.4, 3.4, p[12]);
        this.oval(-0.2, -25, 2.3, 2.3, p[6]);
        this.rect(-5, -5, 10, 5, p[13]);
        this.c.restore();
      }
    }
    rails() {
      const { o, w, h, s, p, hy } = this,
        y = h * 0.62;
      const rng = random(o.seed);
      this.ridge(2, 5, 27, p[8]);
      this.ridge(9, -8, 26, p[9], 3);
      this.ridge(1, -41, 39, p[10], o.woods ? 23 : 0);
      if (o.turbines) {
        this.rotors = [];
        for (const [u, z] of [
          [0.17, 40],
          [0.288, 71],
          [0.41, 36],
          [0.9, 49],
        ]) {
          const x = u * w,
            b = y - z * s;
          this.shape([x - s, y, x + s, y, x + 0.46 * s, b, x - 0.46 * s, b], p[10]);
          this.rotors.push([x, b, 0.42 * z * s, 3]);
        }
      }
      const span = 49 * s;
      for (let x = 0; x < w; x += span) {
        this.rect(x, y, span + 0.25, 8 * s, p[12]);
        this.rect(x - 3.5 * s, y, 7 * s, h, p[12]);
        this.c.beginPath();
        this.c.arc(x + span / 2, y + 29 * s, span * 0.5, PI, tau);
        this.c.lineWidth = 7 * s;
        this.c.strokeStyle = rgba(p[12], 1);
        this.c.stroke();
        this.rect(x - 3.5 * s, y + 9, 1.9 * s, h, p[11]);
        for (let j = 0; j < 7; j++) this.rect(x + rng() * span, y + 4 + rng() * 3, 3, 0.4, p[11]);
      }
      this.rect(0, y, w, 2, p[10]);
      if (o.poles) this.poles(y, 29 * s, 78 * s);
    }
    poles(y, z, spacing) {
      const { w, p, c } = this;
      for (let x = 0; x < w + spacing; x += spacing) {
        this.rect(x - 1, y - z, 2, z, p[12]);
        this.rect(x - 5, y - z + 3, 10, 1, p[12]);
        c.beginPath();
        c.moveTo(x, y - z + 3);
        c.quadraticCurveTo(x + spacing * 0.5, y - z + 18, x + spacing, y - z + 3);
        c.strokeStyle = rgba(p[12], 1);
        c.lineWidth = 0.54;
        c.stroke();
      }
    }
    foreground() {
      const { o, w, h, s, p, c } = this,
        rng = random(o.seed + 41);
      if (o.foreground && o.scene === 1) {
        this.poles(h, h * 0.64, w * 0.843);
        this.rect(0, h - 11 * s, w, 11 * s, p[13]);
        this.rect(0, h - 26 * s, w, 1, p[13]);
        for (let x = 0; x < w; x += 18 * s) this.rect(x, h - 26 * s, 1, 16 * s, p[13]);
      }
      if (o.foreground && [0, 3].includes(o.scene)) {
        const flip = o.scene === 3;
        for (let i = 0; i < 33; i++) {
          const a = rng() * 0.236;
          this.pine((flip ? 1 - a : a) * w, h + 2, (12 + (0.26 - a) * 261 * rng()) * s, p[12], rng);
        }
        for (const [u, z] of [
          [0.19, 54],
          [0.16, 95],
          [0.085, 136],
          [0.005, 181],
          [0.04, 113],
          [0.13, 79],
          [0.26, 34],
          [0.976, 59],
          [0.935, 36],
          [0.89, 23],
          [1, 73],
        ])
          this.pine((flip ? 1 - u : u) * w, h + 3, (z + rng() * 13) * s, p[13], rng);
      }
      if (o.foreground && o.scene === 4) {
        for (const [u, z] of [
          [0.104, 62],
          [0.18, 28],
          [0.91, 46],
          [0.8, 25],
        ]) {
          const x = u * w,
            y = h - 9 * s,
            k = (s * z) / 40;
          this.line(x, y, x, y - 40 * k, p[13], 4.5 * k);
          for (const d of [-1, 1]) {
            const v = y - (22 - d * 5) * k;
            c.beginPath();
            c.moveTo(x, v);
            c.quadraticCurveTo(x + d * 8 * k, v, x + d * 8 * k, v - 5 * k);
            c.lineTo(x + d * 8 * k, v - 13 * k);
            c.lineWidth = 3.3 * k;
            c.strokeStyle = rgba(p[13], 1);
            c.stroke();
          }
        }
      }
      if (o.blossoms)
        for (const dir of [1, -1]) {
          const reach = dir === 1 ? 0.47 : 0.24;
          const xx = (f) => (dir === 1 ? f * w : (1 - f) * w);
          for (let i = 0; i < 37; i++) {
            const t = rng(),
              x = xx(t * reach),
              y = s * (rng() * 30 + 14 * (1 - t)) * (dir === 1 ? 1 : 0.69);
            const r = (7 + rng() * 12) * (1 - t * 0.7) * s;
            const bend = xx(t * reach * 0.63);
            this.line(xx(0), 36 * s, bend, 23 * s - 8 * t, p[12], 1 + 3 * (1 - t));
            this.line(bend, 23 * s - 8 * t, x, y, p[12], 0.4 + 1.5 * (1 - t));
            for (let j = 0; j < 142; j++) {
              const a = rng() * tau,
                l = r * rng() ** 0.5,
                sz = (rng() * 1.7 + 0.28) * s;
              this.oval(
                x + cos(a) * l,
                y + sin(a) * l,
                sz,
                sz * 0.81,
                tint(0xffad79e7, 0xfff1e4ff, rng() * 0.87),
                0.83,
              );
            }
          }
        }
      if (o.palms) {
        for (const [u, dir, z] of [
          [0.01, 1, 155],
          [0.055, 1, 96],
          [0.99, -1, 127],
        ]) {
          const v = h - 5,
            len = z * s,
            x = w * u,
            bend = dir * len * 0.32;
          for (let j = 0; j < len; j += 0.35) {
            const t = j / len,
              mid = x + bend * (1 - (1 - t) ** 2),
              a = s * (5.1 - 3.85 * t);
            this.rect(mid - a, v - j, 2 * a, 0.7, p[13]);
          }
          const cx = x + bend,
            cy = v - len;
          for (let j = 0; j < 15; j++) {
            const side = j % 2 ? 1 : -1,
              span = (0.52 + rng() * 0.46) * min(len * 0.54, 69 * s);
            const up = (j / 14 - 0.59) * span * 1.8;
            for (let i = 0; i < span; i += 0.43) {
              const t = i / span,
                xx = cx + side * i,
                yy = cy - up * t - 15 * sin(PI * t) * s;
              const fringe = sin(PI * t) ** 0.6 * (0.36 + 0.67 * rng()) * 14 * s;
              this.line(xx, yy, xx + side * fringe * 0.57, yy + fringe, p[13], 0.71);
            }
          }
        }
      }
      if (o.crystals)
        for (const [u, size] of [
          [0.05, 45],
          [0.12, 35],
          [0.165, 21],
          [0.845, 25],
          [0.91, 52],
          [0.975, 33],
        ]) {
          const x = u * w,
            y = h - 5 * s;
          for (let i = 0; i < 6; i++) {
            const z = (i === 0 ? size : size * (0.3 + rng() * 0.57)) * s,
              dx = i === 0 ? -5 : (rng() - 0.5) * 36 * s;
            this.shape(
              [x - 6, y, x + dx - 4, y - z * 0.73, x + dx, y - z, x + dx + 5, y - z * 0.74, x + 7, y],
              this.gradient(y - z, y, ['#a5fffb', p[5], p[12]]),
            );
            this.shape([x, y, x + dx, y - z, x + dx + 5, y - z * 0.74, x + 7, y], p[12], 0.57);
          }
        }
      if (
        (o.foreground && o.scene !== 1) ||
        o.reeds ||
        o.meadows ||
        o.flowers ||
        o.crystals ||
        o.palms
      ) {
        for (let i = 0; i < w * 4; i++) {
          const x = rng() * w,
            f = x / w,
            edge = abs(f - 0.5) * 2;
          if (!o.foreground && !o.meadows && !o.crystals && !o.flowers && !o.palms && f < 0.68) continue;
          const dy = (edge ** 3 * (14 + rng() * 22) + (o.scene === 4 ? 16 : 0) + rng() * 3) * s;
          this.line(x, h, x - 3, h - dy, p[13], 1.3);
          if (o.reeds && f > 0.67 && rng() < 0.29) {
            const u = x + (rng() - 0.5) * 9,
              y = h - dy - rng() * 14 * s;
            this.line(x, h, u, y, p[13], 0.58);
            if (rng() < 0.23) this.line(u, y, u - 0.4, y - 4 * s, p[12], 1.28);
          }
          if ((o.meadows || o.flowers || o.scene === 2) && rng() < 0.105) {
            const y = h - dy - rng() * 9 * s;
            this.line(x, h, x - 2, y, p[12], 0.64);
            this.oval(x - 2, y, 1.27, 1.03, rng() < 0.35 ? p[7] : o.flowers ? '#fa686d' : p[16]);
          }
        }
      }
    }
    lake(a) {
      const { w, h, sx, sy, hy: y, p, c, k, o, s, night } = this,
        depth = h - y;
      // Reflect the actual geometry in perspective. Shorter waves collect
      // near the horizon and progressively disrupt the reflection up close.
      c.fillStyle = this.gradient(y, h, [p[14], p[15]]);
      c.fillRect(0, y, w, depth);
      c.save();
      c.translate(0, 2 * y);
      c.scale(1, -1);
      const step = max(1, round(k * 0.45)),
        n = Math.ceil((depth * k) / step);
      for (let j = 0; j < n; j++) {
        const t = j / n,
          q = (j * step) / k,
          b = step / k;
        const wobble = sin(117 * sqrt(t) + a * 3) + 0.46 * sin(47 * t - a * 2) + 0.36 * cos(3.9 * j + a);
        const dx = wobble * (0.18 + 2.62 * t) * s;
        const v = max(0, y - q * 0.97 + (1.5 * t + 0.25) * wobble);
        c.globalAlpha = 1;
        c.drawImage(
          this.back,
          0,
          v * k,
          w * k,
          max(1, b * k),
          dx - 4,
          (Math.ceil(y * k) - j * step) / k - b,
          w + 8,
          b + 0.1,
        );
      }
      c.restore();
      this.rect(0, y, w, depth, this.gradient(y, h, [rgba(p[14], 0.11), rgba(p[15], 0.27)]));
      this.rect(0, y, w, depth, this.glare);
      this.rect(0, y, w, depth, this.gradient(y, h, [rgba(p[13], 0.03), rgba(p[11], 0.19)]));
      if (o.mist)
        this.rect(
          0,
          y - 5,
          w,
          26 * s,
          this.gradient(y - 5, y + 21 * s, [
            rgba(p[6], 0),
            rgba(p[6], 0.45),
            rgba(p[6], 0.13),
            rgba(p[6], 0),
          ]),
        );
      for (let i = 0; i < 466; i++) {
        const [u, t, z, q] = this.points[i],
          f = mod((a / tau) * (1 + floor(z * 4)) + q),
          v = sin(tau * f);
        const glint = i < 164,
          dx = (u - 0.5) * (13 + t * 38) * s;
        const x = (glint ? sx + dx : w * u) + 1.4 * v;
        const yy = y + depth * t * t + 0.28 * cos(a * 2 + q * 7);
        const l = (0.51 + 0.49 * v) * (0.5 + t * 6) * s;
        const alpha = glint
          ? (0.4 + 0.36 * v) * clamp(1 - abs(dx) / (6 + t * 28)) * clamp(1 - (y - sy) / (y * 1.6))
          : 0.12 + 0.11 * v;
        this.rect(x, yy, l, glint ? 0.49 : 0.34, glint ? white : z < 0.5 ? p[7] : p[11], alpha);
      }
      if (o.surf) {
        for (let j = 0; j < 3; j++) {
          c.beginPath();
          for (let x = 0; x <= w; x += 1.2) {
            const yy =
              h -
              15 * s -
              j * 11 * s +
              sin(x / 43) * 6 * s +
              sin(a * 2 + x / 42) * 4 +
              noise(28, x / 10) * 1.8;
            c.lineTo(x, yy);
          }
          c.lineWidth = j ? 1.12 : 2;
          c.strokeStyle = rgba(white, j ? 0.48 : 0.82);
          c.stroke();
          if (o.scene === 9 && j === 0) {
            c.lineTo(w, h);
            c.lineTo(0, h);
            c.fillStyle = rgba(tint(p[8], p[3], 0.63), 0.96);
            c.fill();
          }
        }
      }
    }
    move(a, f) {
      const { o, w, h, hy, s, p, c } = this;
      if (o.feature && o.scene === 0) {
        for (let j = 0; j < 16; j++) {
          const t = mod(f + j / 16);
          this.halo(
            w * 0.782 + s * (8 + 12 * t + 2 * sin(9 * t + a)),
            hy - s * (24 + t * 24),
            (1 + 5 * t) * s,
            p[7],
            0.24 * (1 - t),
          );
        }
      }
      if (o.canoe || o.sails) {
        for (const [u, v, z] of o.canoe
          ? [[0.37, 0.49, 1]]
          : [
              [0.32, 0.41, 1],
              [0.55, 0.16, 0.56],
            ]) {
          const x = w * u + sin(a + u * 7) * 10 * s,
            y = hy + (h - hy) * v + 0.49 * sin(a * 2 + u);
          c.save();
          c.translate(x, y);
          c.scale(s * z, s * z);
          c.rotate(0.026 * sin(a * 2 + v));
          this.oval(0, 2, 17, 1.5, p[10], 0.45);
          this.shape([-14, -2, -6, -1, 14, -2, 10, 1.4, -10, 1.4], p[13]);
          this.line(-12, 2, 15, 2, p[7], 0.37);
          if (o.sails) {
            this.line(0, -2, 0, -28, p[13], 0.6);
            this.shape([1, -26, 11, -4, 1, -4], p[7]);
            this.shape([-1, -23, -1, -4, -10, -4], tint(p[7], p[6], 0.26));
            this.shape([-10, 4, 9, 4, 2, 17], p[7], 0.18);
          } else {
            this.oval(-3, -8, 1.5, 1.6, p[13]);
            this.shape([-6, -1, -5, -6, -3, -7, 0, -5, 2, -1], p[13]);
            this.line(-2, -4, 11, -13 + 0.6 * sin(a), p[13], 0.52);
            this.line(11, -13 + 0.6 * sin(a), 16, 0, p[12], 0.27);
            this.halo(-10, -3, 3, warm, 0.82);
          }
          c.restore();
        }
      }
      if (o.lanterns)
        for (let i = 0; i < 10; i++) {
          const x = w * (0.09 + i * 0.091) + 4 * cos(a + i * 3),
            y = hy + (h - hy) * (0.12 + 0.54 * (0.5 + 0.5 * sin(31 * i))) + sin(a * 2 + i);
          this.halo(x, y - 1, 9, warm, 0.64);
          this.rect(x - 3, y - 6, 6, 5, '#f78147');
          this.rect(x - 2, y - 5, 4, 4, p[7]);
          this.oval(x, y, 4, 0.86, p[12]);
          for (let j = 0; j < 4; j++)
            this.rect(x - 3 + cos(a + i + j), y + 2 + j * 1.75, 6 - j, 0.8, warm, 0.79);
        }
      if (o.metro || o.rail) {
        const pitch = 37 * s,
          cars = o.metro ? 4 : 5,
          head = mod(f + 0.45) * (w + cars * pitch + 12) - 6,
          y = h * (o.metro ? 0.76 : 0.62);
        for (let i = 0; i < cars; i++) {
          const x = head - pitch * (i + 1);
          c.save();
          c.translate(x, y);
          c.scale(s, s);
          this.rect(0, -13, 36, 11, p[12]);
          this.rect(1, -12, 34, 9, o.metro ? p[6] : p[7]);
          this.rect(1, -6, 34, 2, o.metro ? '#ef5399' : '#bc3d35');
          for (let j = 0; j < 6; j++) this.rect(3 + j * 5, -11, 3.2, 4, o.metro ? warm : p[11]);
          this.rect(4, -14, 11, 1, p[11]);
          this.rect(3, -3, 29, 2, p[13]);
          for (const u of [5, 9, 27, 31]) this.oval(u, -1.5, 1.5, 1.5, p[13]);
          c.restore();
        }
        this.halo(head - 1, y - 7, 4, warm, 0.76);
      }
      if (o.blimp) {
        const x = w * 0.73 + cos(a) * 23 * s,
          y = h * 0.18 + sin(a) * 4 * s;
        this.rect(x - 4 * s, y + 5 * s, 10 * s, 5 * s, p[12]);
        this.shape([x - 21 * s, y + 7 * s, x - 21 * s, y - 7 * s, x - 10 * s, y], p[11]);
        this.oval(x, y, 21 * s, 7 * s, this.gradient(y - 7 * s, y + 7 * s, [p[6], p[10], p[12]]));
        this.rect(x - 12 * s, y, 24 * s, 1.6 * s, p[6]);
      }
      if (o.balloons)
        for (const [u, v, z] of o.scene === 6
          ? [
              [0.78, 0.25, 12],
              [0.9, 0.14, 6],
            ]
          : [
              [0.19, 0.22, 11],
              [0.36, 0.29, 6],
            ]) {
          const x = w * u + sin(a + v) * 12 * s,
            y = h * v + cos(a * 2 + u * 8) * 4 * s,
            r = z * s;
          for (const d of [-1, 1])
            this.line(x + d * r * 0.55, y + r * 0.7, x + d * r * 0.2, y + r * 1.66, p[12], 0.35);
          this.shape(
            [
              x - r * 0.82,
              y + r * 0.56,
              x + r * 0.82,
              y + r * 0.56,
              x + r * 0.3,
              y + r * 1.23,
              x - r * 0.3,
              y + r * 1.23,
            ],
            '#af5148',
          );
          this.oval(x, y, r, r, '#bf5145');
          this.oval(x, y, r * 0.63, r, p[7]);
          this.oval(x, y, r * 0.32, r, '#ea723e');
          this.rect(x - r * 0.28, y + r * 1.63, r * 0.56, r * 0.44, p[12]);
        }
      if (o.tumbleweed)
        for (let i = 0; i < 2; i++) {
          const x = mod(f + 0.235 + i * 0.51) * (w + 24) - 12,
            y = h - 29 * s - abs(sin(5 * a + i)) * 12 * s;
          for (let j = 0; j < 26; j++) this.oval(x, y, 6 * s, 2.3 * s, p[13], 0.17, a * 6 + j * 1.66);
          for (let j = 0; j < 14; j++) {
            const t = a * 6 + j * 2.39,
              b = (5 + (j % 4)) * s;
            this.line(
              x + b * cos(t),
              y + b * sin(t),
              x - 6 * s * cos(t + 0.74),
              y - 6 * s * sin(t + 0.74),
              j % 3 ? p[13] : p[9],
              0.49,
            );
          }
        }
      if (o.satellite) {
        const x = w * 0.27 + cos(a) * w * 0.063,
          y = h * 0.47 + sin(a) * 14 * s;
        c.save();
        c.translate(x, y);
        c.rotate(-0.37);
        c.scale(s, s);
        this.rect(-18, 0, 36, 0.5, p[7]);
        for (const dx of [-18, 6]) {
          this.rect(dx, -3, 12, 7, p[9]);
          for (let j = 0; j <= 12; j += 3) this.rect(dx + j, -3, 0.26, 7, p[6]);
        }
        this.rect(-4, -3, 8, 7, p[7]);
        this.rect(-2, -2, 5, 6, p[9]);
        this.line(0, -3, -3, -9, p[7]);
        c.restore();
      }
      if (o.meteors)
        for (let j = 0; j < 3; j++) {
          const t = mod(f + j / 3 + 0.088) * 4;
          if (t >= 1) continue;
          const x = w * ([0.86, 0.43, 0.64][j] - 0.28 * t),
            y = h * (0.025 + 0.23 * t);
          const g = c.createLinearGradient(x, y, x + 39 * s, y - 19 * s);
          g.addColorStop(0, rgba(white, sin(t * PI)));
          g.addColorStop(1, rgba(p[7], 0));
          this.line(x, y, x + 39 * s, y - 19 * s, g, 0.84);
          this.halo(x, y, 3, white, sin(t * PI));
        }
      for (const [x, y, r, n] of this.rotors || []) {
        for (let j = 0; j < n; j++) {
          c.save();
          c.translate(x, y);
          c.rotate(a + (j * tau) / n + x * 0.04);
          if (n === 3) this.shape([-1, -1, r * 0.18, -2, r, 0, r * 0.18, 1], p[11]);
          else {
            this.rect(0, -0.8, r, 1.4, p[12]);
            this.rect(6, 0, r - 6, 4, p[12]);
            for (let k = 7; k < r; k += 4) this.rect(k, 0, 1, 3.6, p[16]);
          }
          c.restore();
        }
        this.oval(x, y, 2.4, 2.4, p[12]);
      }
      if (o.falls) {
        const [x, y] = this.cascade;
        for (let i = -8; i <= 8; i++) {
          const col = i % 3 ? 0xffe4d17a : white;
          const g = this.gradient(y, h * 0.94, [
            rgba(col, 0.89),
            rgba(col, 0.65 + 0.3 * sin(i + a * 4)),
            rgba(col, 0),
          ]);
          this.line(x + i * 0.6, y, x + i * 1.21, h * 0.94, g, 1.42);
          const t = mod(f * 5 + i * 0.46);
          this.line(x + i * 0.59, y + t * 48, x + i * 0.67, y + t * 48 + 9, white, 0.58, (1 - t) * 0.71);
        }
      }
      if (o.birds)
        for (let j = 0; j < 6; j++) {
          const t = mod(f + 0.327 + j * 0.024),
            x = t * (w + 16) - 8,
            y = hy * (0.34 + 0.12 * sin(t * tau + 0.2)) + [0, -4, 2, 7, -3, 4][j] * s;
          const fl = sin(a * 10 + j * 0.61),
            z = s * (j % 3 === 1 ? 3.2 : 2.56);
          for (const d of [-1, 1]) {
            c.beginPath();
            c.moveTo(x, y);
            c.quadraticCurveTo(x + d * z * 0.38, y - 1.1, x + d * z, y - fl * 1.76);
            c.lineWidth = 0.58;
            c.strokeStyle = rgba(p[12], 1);
            c.stroke();
          }
          this.oval(x, y, 0.58, 0.42, p[12]);
        }
    }
    draw(ctx, f) {
      const { o, w, h, k, p, points } = this;
      f = mod(f);
      const a = f * tau;
      this.c = ctx;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.drawImage(this.back, 0, 0, w, h);
      if (this.water) this.lake(a);
      this.move(a, f);
      ctx.drawImage(this.front, 0, 0, w, h);
      if (o.petals || o.weather)
        for (let j = 0; j < 300; j++) {
          const [x, y, q, z] = points[j],
            b = 1 + floor(z * 3),
            d = a + q * tau;
          if (o.petals && j < 96)
            this.oval(
              mod(x + f) * w + 6 * sin(3 * d),
              mod(y + f) * h,
              1.2,
              0.44,
              '#ffc8df',
              0.91,
              d * 3,
            );
          if (o.weather === 1) {
            const t = mod(f * (b + 3) + y),
              u = x * w - t * h * 0.23;
            this.line(
              u < 0 ? u + w : u,
              t * h,
              (u < 0 ? u + w : u) - 1.5,
              t * h + b + 4,
              white,
              0.46,
              0.39,
            );
          }
          if (o.weather === 2)
            this.oval(
              mod(x + 0.017 * sin(d)) * w,
              mod(y + f * b) * h,
              0.28 + 0.62 * z,
              0.27 + 0.6 * z,
              white,
              0.78,
            );
          if (o.weather === 3 && j < 49) {
            const u = x * w + 7 * cos(d),
              v = h * (0.39 + y * 0.6) + 4 * sin(d * 2),
              l = (1 + sin(d * b)) * 0.5;
            this.halo(u, v, 4, warm, l * 0.56);
            this.oval(u, v, 0.62, 0.62, p[7], l);
          }
        }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    }
  }
  root.Duskline.Natural = Natural;
  root.Duskline.registerNatural = registerNatural;
})(globalThis);
