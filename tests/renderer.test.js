const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Landscape, scenes, preset, palettes, sizes } = require('../dist/landscape.js');
const GIF = require('../dist/gif.js');

test('Each scene renders an opaque, animated, periodic frame at every aspect ratio', () => {
  for (let scene = 0; scene < scenes.length; scene++) {
    for (const [ratio, [w, h]] of Object.entries(sizes)) {
      const renderer = new Landscape(preset(scene, ratio));
      const start = renderer.frame(0).slice();
      assert.equal(start.length, w * h);
      assert.ok(start.every((pixel) => pixel >>> 24 === 255));
      assert.notDeepEqual(renderer.frame(0.18), start);
      assert.deepEqual(renderer.frame(1), start);
    }
  }
});

test('The same seed and options reproduce the same result after scrubbing', () => {
  for (let i = 0; i < palettes.length; i++) {
    const options = { ...preset(i % scenes.length), seed: i * 157, palette: i, weather: i % 4 };
    const a = new Landscape(options),
      b = new Landscape(options);
    a.frame(0.95);
    a.frame(0.18);
    assert.deepEqual(a.frame(0.25), b.frame(0.25));
    assert.deepEqual(a.frame(-0.25), b.frame(0.75));
    assert.notDeepEqual(new Landscape({ ...options, seed: 608931 }).frame(0.25), b.frame(0.25));
  }
});

test('Weather loops cleanly at both limits of the scene controls', () => {
  for (let weather = 0; weather <= 3; weather++)
    for (const extreme of [0, 100]) {
      const r = new Landscape({
        ...preset(0, '9:16'),
        sun: extreme,
        cloud: extreme,
        weather,
        seed: extreme ? 999999 : 0,
      });
      const first = r.frame(0).slice();
      assert.deepEqual(r.frame(1), first);
      assert.ok(r.frame(0.99).every((c) => c >>> 24 === 255));
    }
});

test('GIF header, loop count, dimensions, first image, and terminator', () => {
  const r = new Landscape(preset(3));
  const encoder = new GIF(r.w, r.h, 2, 8);
  encoder.add(r.frame(0));
  encoder.add(r.frame(0.01));
  const bytes = Buffer.from(encoder.finish());
  assert.equal(bytes.toString('ascii', 0, 6), 'GIF89a');
  assert.equal(bytes.readUInt16LE(6), r.w * 2);
  assert.equal(bytes.readUInt16LE(8), r.h * 2);
  const loop = bytes.indexOf('NETSCAPE2.0');
  assert.ok(loop > 0);
  assert.equal(bytes.readUInt16LE(loop + 13), 0);
  assert.equal(bytes.readUInt16LE(loop + 20), 8);
  assert.equal(bytes.at(-1), 59);
});

test('Invalid GIF sizes and missing frames are rejected', () => {
  assert.throws(() => new GIF(0, 2));
  const writer = new GIF(3, 3);
  assert.throws(() => writer.finish());
  assert.throws(() => writer.add(new Uint32Array(4)));
});
test('Each of the 60 detail switches changes the pixel artwork', () => {
  scenes.forEach(({ details, name }, i) => {
    const opt = preset(i);
    assert.equal(details.length, 6);
    assert.equal(new Set(details.map(([key]) => key)).size, 6);
    const before = new Landscape(opt).frame(0);
    for (const [key, label] of details) {
      const after = new Landscape({ ...opt, [key]: !opt[key] }).frame(0);
      assert.ok(
        before.some((v, j) => after[j] !== v),
        name + ' / ' + label,
      );
    }
  });
});
