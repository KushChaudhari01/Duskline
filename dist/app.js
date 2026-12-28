(() => {
  'use strict';
  const { Landscape, scenes, palettes, sizes, preset, switches, Natural } = window.Duskline;
  const $ = (id) => document.getElementById(id);
  const paths = {
    grass: '<path d="M4 20h16M12 20q-1-12 3-17M9 20Q8 10 3 8m12 12q2-8 6-9M6 5l2 3m11-3-1 2"/>',
    waves: '<path d="M2 6q2 3 5 0t5 0 5 0 5 0M2 12q2 3 5 0t5 0 5 0 5 0M2 18q2 3 5 0t5 0 5 0 5 0"/>',
    mist: '<path d="M4 7h11M2 12h20M8 17h12"/>',
    boat: '<path d="M3 16h18l-3 5H6Zm9 0V3l7 10h-7m-3-6-5 6h5Z"/>',
    train:
      '<rect x="5" y="2" width="14" height="16" rx="4"/><path d="M5 11h14M5 6h14M12 6v5M9 18l-3 4m9-4 3 4M9 14h.1m5.9 0h.1"/>',
    sign: '<rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 17v4m8-4v4M7 9h10M7 12h6"/>',
    balloon: '<path d="M9 16C-6-1 30-1 15 16Zm0 3h6v3H9Zm2-3q-5-8 1-13 6 5 1 13"/>',
    lantern:
      '<rect x="5" y="6" width="14" height="12" rx="4"/><path d="M9 3h6M9 21h6M10 6q-2 6 0 12m4 0q2-6 0-12"/>',
    tent: '<path d="M10 3 21 20H3L14 3m-6 17 4-7 4 7"/>',
    meteor: '<path d="m4 13 2.5-.5L8 9l1.5 3.5 3.5 1-3.5 2L8 19l-1.5-3.5Zm7-5 5-5m-2 8 7-7m-6 10 5-5"/>',
    leaf: '<path d="M5 18C-2 6 13 6 20 3c-1 7-1 22-15 15ZM3 21l12-12"/>',
    flower:
      '<circle cx="12" cy="12" r="3"/><path d="M9 8C6 1 18 1 15 8c7-4 9 6 3 6 5 6-4 11-6 4-3 7-11 2-6-4-6 0-5-10 3-6Z"/>',
    windmill:
      '<circle cx="12" cy="11" r="2"/><path d="M11 9 5 3 3 5l7 6m4 0 7-6-2-2-6 6m-3 3-7 6 2 2 6-7m2 0 6 7 2-2-7-6M12 14v8"/>',
    planet: '<circle cx="12" cy="12" r="8"/><path d="M4 12q-7 7 4 4T22 8q1-2-3-1"/>',
    rocket:
      '<path d="M12 2C6 8 8 13 8 16h8c0-3 2-8-4-14ZM8 11l-4 5v3l4-3m8-5 4 5v3l-4-3m-5 3-1 3m3-3 1 3"/><circle cx="12" cy="10" r="1"/>',
    satellite: '<path d="m7 12 5-5 5 5-5 5Zm-4-6 3-3 4 4-3 3Zm11 11 3-3 4 4-3 3Zm2-9 4-4M4 20l4-4"/>',
    crystal: '<path d="M12 2 6 9l2 9 4 4 4-4 2-9ZM6 9h12M12 2v20"/>',
    gate: '<path d="M2 4q10 3 20 0M4 10h16M8 6 6 21m10-15 2 15m-6-15v4"/>',
    bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1Z"/>',
    link: '<path d="M10 13.5a4.5 4.5 0 0 0 6.5.3l4-4a4.6 4.6 0 0 0-6.5-6.5l-2.4 2.4M14 10.5a4.5 4.5 0 0 0-6.5-.3l-4 4a4.6 4.6 0 0 0 6.5 6.5l2.4-2.4"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    heart:
      '<path d="M20.7 5.5a5.4 5.4 0 0 0-7.6 0L12 6.6l-1.1-1.1a5.4 5.4 0 0 0-7.6 7.7l8.7 8.1 8.7-8.1a5.4 5.4 0 0 0 0-7.7Z"/>',
    undo: '<path d="m9 5-6 6 6 6M3 11h10c5 0 7 2 8 7"/>',
    redo: '<path d="m15 5 6 6-6 6m6-6H11c-5 0-7 2-8 7"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3" d="M8 8h.01M16 16h.01M8 16h.01M16 8h.01M12 12h.01"/>',
    pause: '<path stroke-width="0" fill="currentColor" d="M4 3h5v18H4zm11 0h5v18h-5z"/>',
    play: '<path fill="currentColor" d="M5 3 20 12 5 21Z"/>',
    expand: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/>',
    shrink: '<path d="M8 4v5H3m18 0h-5V4m0 16v-5h5M3 15h5v5"/>',
    ratio: '<rect x="2" y="5" width="20" height="14" rx="2"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    tune: '<path d="M4 6h4m4 0h8M4 12h10m4 0h2M4 18h3m4 0h9"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/>',
    reset: '<path d="M3 5v6h6M3.6 10a8.5 8.5 0 1 1 .6 6"/>',
    sun: '<circle cx="12" cy="12" r="4.3"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
    moon: '<path d="M21 14A9.3 9.3 0 0 1 10 3a9.3 9.3 0 1 0 11 11Z"/>',
    cloud: '<path d="M6 18a4.5 4.5 0 0 1-.4-9 6.3 6.3 0 0 1 12 .5 4.3 4.3 0 0 1 .3 8.5Z"/>',
    rain: '<path d="M5 14a4 4 0 0 1 .7-7.6 6.3 6.3 0 0 1 12 .5A4 4 0 0 1 19 14M9 13l-2 5m7-5-3 8m7-5-1.5 4"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3m0 16-3-3-3 3M4 10.5l4-1.1-1-4M17 18.6l-1-4 4-1.1M4 13.5l4 1.1-1 4M17 5.4l-1 4 4 1.1"/>',
    fireflies:
      '<path d="m10 5 2.1 5.9L18 13l-5.9 2.1L10 21l-2.1-5.9L2 13l5.9-2.1Z M18 2v6m-3-3h6m-2 12v4m-2-2h4"/>',
    birds: '<path d="M2 12q4 0 7 5 2-5 7-5M11 6q3.5 0 5.5 3.5Q18.5 6 22 6"/>',
    house: '<path d="M2 11 12 3l10 8M5 9v12h14V9M10 21v-7h4v7"/>',
    tree: '<path d="m12 2-6 8h3l-5 7h16l-5-7h3Zm0 15v5"/>',
    tower:
      '<path d="m8 21 4-12 4 12m-7-3h6M8 5q-3 3 0 6m8 0q3-3 0-6M5 2q-6 6 0 12m14 0q6-6 0-12"/><circle cx="12" cy="8" r="1"/>',
    peak: '<path d="M2 20 12 3l10 17Zm6-10 3 2 3-2 2 1"/>',
    cactus: '<path d="M10 22V4a2 2 0 0 1 4 0v18m0-6q6 0 6-5V7m-10 6q-6 0-6-5V6"/>',
    hash: '<path d="M10 3 6 21M18 3l-4 18M4 8h17M3 16h17"/>',
    shuffle:
      '<path d="M3 6h2c5 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 5-4m4-5c2-3 3-3 5-3h2m-3-3 3 3-3 3"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    code: '<path d="m7 7-5 5 5 5m10-10 5 5-5 5m-3-14-4 18"/>',
    keyboard:
      '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M6 9h.1m4 0h.1m4 0h.1m4 0h.1M6 12h.1m4 0h.1m4 0h.1m4 0h.1M9 15h6"/>',
  };
  const icon = (name) =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    paths[name] +
    '</svg>';
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)));

  // Keep shared links independent of storage, host, and browser locale.
  const ratios = Object.keys(sizes);
  function encode(o) {
    const flags = scenes[o.scene].details.map(([key]) => Number(o[key]));
    return [
      'v2',
      o.scene,
      o.seed,
      o.palette,
      o.sun,
      o.cloud,
      o.weather,
      ...flags,
      ratios.indexOf(o.ratio),
      Number(o.natural),
    ].join('-');
  }
  function decode(code) {
    if (typeof code !== 'string') return null;
    const legacy = /^v1(-\d{1,6}){10}$/.test(code);
    if (!legacy && !/^v2(-\d{1,6}){14}$/.test(code)) return null;
    const values = code.split('-').slice(1).map(Number);
    const bounds = [
      legacy ? 4 : scenes.length - 1,
      999999,
      palettes.length - 1,
      100,
      100,
      3,
      ...Array(legacy ? 3 : 6).fill(1),
      ratios.length - 1,
      ...(legacy ? [] : [1]),
    ];
    if (values.some((n, i) => n > bounds[i])) return null;
    const [scene, seed, palette, sun, cloud, weather, ...flags] = values;
    const natural = legacy ? false : !!flags.pop();
    const ratio = ratios[flags.pop()];
    // Earlier recipes had exactly three layers. Leave all new artwork off.
    const old = { feature: !!flags[0], birds: !!flags[1], foreground: !!flags[2] };
    const details = legacy ? { ...switches(scene, []), ...old } : switches(scene, flags);
    return { scene, seed, palette, sun, cloud, weather, ratio, natural, ...details };
  }
  const storageKey = 'duskline.saved.v1';
  let library = [];
  try {
    const array = JSON.parse(localStorage.getItem(storageKey) || '[]');
    if (Array.isArray(array)) library = [...new Set(array.map(decode).filter(Boolean).map(encode))];
  } catch {}
  let state = decode(location.hash.slice(1)) || preset(),
    painting,
    buffer,
    toastTimer;
  let frame = 0,
    playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tick = 0,
    exportJob = null;
  const undo = [],
    redo = [];
  const ctx = $('art').getContext('2d', { alpha: false });
  const view = (data, w, h) => new ImageData(new Uint8ClampedArray(data.buffer), w, h);
  function preview(opt, phase = 0, scale = 1) {
    const canvas = document.createElement('canvas');
    const scene = opt.natural ? new Natural(opt, scale) : new Landscape(opt);
    canvas.width = scene.w * (opt.natural ? scale : 1);
    canvas.height = scene.h * (opt.natural ? scale : 1);
    const c = canvas.getContext('2d');
    if (opt.natural) {
      canvas.classList.add('smooth');
      scene.draw(c, phase);
    } else c.putImageData(view(scene.frame(phase), scene.w, scene.h), 0, 0);
    canvas.setAttribute('aria-hidden', 'true');
    return canvas;
  }
  function toast(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('show');
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
  }
  function label(el, text) {
    el.setAttribute('aria-label', text);
    el.title = text;
  }
  const setSelected = (id, i) =>
    Array.from($(id).children).forEach((el, k) => el.setAttribute('aria-pressed', i === k));
  function syncFavorite() {
    const exists = library.includes(encode(state));
    $('favorite').setAttribute('aria-pressed', exists);
    label($('favorite'), exists ? 'Remove from saved' : 'Save scene');
  }
  function toggleFavorite(code) {
    const removing = library.includes(code);
    if (removing) library = library.filter((entry) => entry !== code);
    else library.unshift(code);
    try {
      localStorage.setItem(storageKey, JSON.stringify(library));
      toast(removing ? 'Removed from saved' : 'Scene saved on this device');
    } catch {
      toast('Storage unavailable. Changes will last for this session.');
    }
    syncFavorite();
  }
  function draw() {
    if (state.natural) painting.draw(ctx, frame / 100);
    else {
      painting.frame(frame / 100);
      ctx.putImageData(buffer, 0, 0);
    }
    $('timeline').value = frame;
    $('timeline').style.setProperty('--val', (frame / 99) * 100 + '%');
    $('elapsed').textContent = '0:0' + Math.floor(frame * 0.08);
    $('timeline').setAttribute('aria-valuetext', (frame * 0.08).toFixed(2) + ' seconds');
  }
  function sync() {
    const current = scenes[state.scene];
    $('name').textContent = current.name;
    $('colorName').textContent = palettes[state.palette].name;
    $('seed').value = state.seed;
    $('ratio').value = state.ratio;
    $('player').dataset.ratio = state.ratio;
    $('undo').disabled = !undo.length;
    $('redo').disabled = !redo.length;
    const panel = $('switches');
    if (panel.dataset.scene !== String(state.scene)) {
      panel.dataset.scene = state.scene;
      panel.replaceChildren();
      for (const [key, name, glyph] of current.details) {
        const row = document.createElement('label');
        const symbol = document.createElement('i');
        symbol.innerHTML = icon(glyph);
        const toggle = document.createElement('input');
        toggle.type = 'checkbox';
        toggle.id = key;
        toggle.setAttribute('role', 'switch');
        toggle.onchange = () => change({ [key]: toggle.checked });
        row.append(symbol, name, toggle);
        panel.append(row);
      }
      const list = $('scenes'),
        item = list.children[state.scene];
      if (list.scrollWidth > list.clientWidth)
        list.scrollLeft +=
          item.getBoundingClientRect().left -
          list.getBoundingClientRect().left -
          (list.clientWidth - item.offsetWidth) / 2;
    }
    for (const [key] of current.details) $(key).checked = state[key];
    setSelected('scenes', state.scene);
    setSelected('palettes', state.palette);
    setSelected('weather', state.weather);

    for (const key of ['sun', 'cloud']) {
      $(key).value = state[key];
      $(key).style.setProperty('--val', state[key] + '%');
      $(key + 'Val').textContent = state[key] + '%';
    }
    syncFavorite();
    painting = state.natural ? new Natural(state) : new Landscape(state);
    setSelected('style', state.natural ? 0 : 1);
    $('art').classList.toggle('smooth', state.natural);
    const scale = painting.k || 1;
    $('sunText').textContent = painting.night ? 'Moon height' : 'Sun height';
    $('sunIcon').innerHTML = icon(painting.night ? 'moon' : 'sun');
    if ($('art').width !== painting.w * scale || $('art').height !== painting.h * scale) {
      $('art').width = painting.w * scale;
      $('art').height = painting.h * scale;
    }
    $('art').setAttribute(
      'aria-label',
      current.name +
        ', ' +
        palettes[state.palette].name +
        (state.natural ? ' landscape, ' : ' pixel landscape, ') +
        $('weather').children[state.weather].textContent.toLowerCase(),
    );
    buffer = state.natural ? null : view(painting.data, painting.w, painting.h);
    draw();
  }
  function change(patch, remember = true) {
    const next = patch.scene === undefined ? { ...state, ...patch } : patch;
    if (encode(next) === encode(state)) return;
    if (remember) {
      undo.push(state);
      if (undo.length > 80) undo.shift();
    }
    redo.length = 0;
    state = next;
    sync();
  }
  function travel(from, to) {
    if (!from.length) return;
    to.push(state);
    state = from.pop();
    sync();
  }
  Array.from($('style').children).forEach(
    (btn, i) => (btn.onclick = () => change({ natural: i === 0 })),
  );
  const scenePreset = (i) => ({ ...preset(i, state.ratio), natural: state.natural });
  scenes.forEach(({ name }, i) => {
    const button = document.createElement('button');
    button.append(preview(preset(i)), name);
    button.onclick = () => change(scenePreset(i));
    $('scenes').append(button);
  });
  $('browse').onclick = () => {
    open('All scenes', '<div class="scene-list" id="gallery"></div>');
    scenes.forEach(({ name }, i) => {
      const btn = document.createElement('button');
      const canvas = document.createElement('canvas');
      const thumb = $('scenes').children[i].querySelector('canvas');
      canvas.className = thumb.className;
      canvas.width = thumb.width;
      canvas.height = thumb.height;
      canvas.getContext('2d').drawImage(thumb, 0, 0);
      btn.append(canvas, name);
      btn.setAttribute('aria-pressed', i === state.scene);
      btn.onclick = () => {
        change(scenePreset(i));
        $('dialog').close();
      };
      $('gallery').append(btn);
    });
  };
  function cssColor(c) {
    return 'rgb(' + (c & 255) + ',' + ((c >> 8) & 255) + ',' + ((c >> 16) & 255) + ')';
  }
  palettes.forEach(({ name, colors }, i) => {
    const button = document.createElement('button');
    const bands = [0, 1, 2, 3].map(
      (j, k) => cssColor(colors[j]) + ' ' + k * 25 + '% ' + (k + 1) * 25 + '%',
    );
    button.style.background = 'linear-gradient(180deg,' + bands.join(',') + ')';
    label(button, name);
    button.onclick = () => change({ palette: i });
    $('palettes').append(button);
  });
  Array.from($('weather').children).forEach((btn, weather) => (btn.onclick = () => change({ weather })));

  for (const key of ['sun', 'cloud']) {
    let active = false;
    $(key).oninput = () => {
      change({ [key]: Number($(key).value) }, !active);
      active = true;
    };
    $(key).onchange = $(key).onblur = () => (active = false);
  }
  $('ratio').onchange = () => change({ ratio: $('ratio').value });
  $('seed').onchange = () => {
    if (/^\d{1,6}$/.test($('seed').value)) change({ seed: Number($('seed').value) });
    else toast('Enter a seed from 0 to 999999');
    $('seed').value = state.seed;
  };
  $('seed').onkeydown = (e) => {
    if (e.key === 'Enter') $('seed').blur();
  };
  const rand = (n) => Math.floor(Math.random() * n);
  $('reroll').onclick = () => change({ seed: rand(1000000) });
  $('shuffle').onclick = () =>
    change({
      ...preset((state.scene + 1 + rand(scenes.length - 1)) % scenes.length, state.ratio),
      natural: state.natural,
      palette: rand(palettes.length),
      sun: 28 + rand(58),
      cloud: rand(82),
      weather: rand(6) % 4,
      seed: rand(1000000),
    });
  $('reset').onclick = () => change(preset(state.scene));
  $('undo').onclick = () => travel(undo, redo);
  $('redo').onclick = () => travel(redo, undo);
  $('favorite').onclick = () => toggleFavorite(encode(state));
  function playback(value) {
    playing = value;
    $('play').innerHTML = icon(value ? 'pause' : 'play');
    label($('play'), (value ? 'Pause' : 'Play') + ' (Space)');
    tick = performance.now();
  }
  $('play').onclick = () => playback(!playing);
  $('timeline').oninput = () => {
    playback(false);
    frame = Number($('timeline').value);
    draw();
  };
  function animate(now) {
    if (playing && !document.hidden && !$('dialog').open && now - tick >= (state.natural ? 15 : 80)) {
      const delta = state.natural ? (now - tick) / 80 : Math.floor((now - tick) / 80);
      frame = (frame + delta) % 100;
      tick += delta * 80;
      draw();
    }
    requestAnimationFrame(animate);
  }
  document.addEventListener('visibilitychange', () => (tick = performance.now()));
  const expanded = () => !!document.fullscreenElement || $('player').classList.contains('expanded');
  function updateExpand() {
    $('expand').innerHTML = icon(expanded() ? 'shrink' : 'expand');
    label($('expand'), expanded() ? 'Exit full screen (F)' : 'Full screen (F)');
  }
  $('expand').onclick = async () => {
    const player = $('player');
    if (document.fullscreenElement) await document.exitFullscreen();
    else if (expanded()) player.classList.remove('expanded');
    else
      try {
        await player.requestFullscreen();
      } catch {
        player.classList.add('expanded');
      }
    updateExpand();
  };
  document.addEventListener('fullscreenchange', updateExpand);
  function open(title, html) {
    $('dialogTitle').textContent = title;
    $('content').innerHTML = html;
    if (!$('dialog').open) $('dialog').showModal();
  }
  $('close').onclick = () => $('dialog').close();
  $('dialog').onclose = () => {
    if (exportJob) exportJob.cancelled = true;
    tick = performance.now();
    $('content').replaceChildren();
  };
  $('dialog').onclick = (e) => {
    const b = $('dialog').getBoundingClientRect();
    if (
      e.target === $('dialog') &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      $('dialog').close();
  };
  $('saved').onclick = function showLibrary() {
    if (!library.length) {
      open(
        'Saved scenes',
        '<p>Tap the heart next to a scene name to keep it here. Saved scenes are stored in this browser.</p>',
      );
      return;
    }
    open('Saved scenes', '<div class="library" id="library"></div>');
    for (const code of library) {
      const entry = decode(code),
        name = scenes[entry.scene].name;
      const card = document.createElement('div');
      card.className = 'saved-card';
      const load = document.createElement('button');
      load.append(preview(entry), name + ' · ' + palettes[entry.palette].name);
      load.onclick = () => {
        change(entry);
        $('dialog').close();
      };
      const remove = document.createElement('button');
      remove.className = 'icon';
      label(remove, 'Remove ' + name);
      remove.innerHTML = icon('close');
      remove.onclick = () => {
        toggleFavorite(code);
        showLibrary();
      };
      card.append(load, remove);
      $('library').append(card);
    }
  };
  $('share').onclick = () => {
    const local = location.protocol === 'file:';
    open(
      'Share scene',
      '<p>' +
        (local
          ? 'Send this scene code to anyone with Duskline. Paste a code below to open a shared scene.'
          : 'This link recreates your landscape, including its seed, colors, and weather.') +
        '</p>' +
        '<div class="row"><input type="text" id="link" aria-label="Scene link or code"><button id="copy" class="accent">Copy</button></div>' +
        '<div class="row"><button id="import" class="outline">Open scene code</button></div>',
    );
    const link = $('link');
    link.value = (local ? '' : location.origin + location.pathname + '#') + encode(state);
    link.onfocus = () => link.select();
    $('copy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(link.value);
        $('copy').textContent = 'Copied';
      } catch {
        link.select();
        $('copy').textContent = document.execCommand('copy') ? 'Copied' : 'Select';
      }
    };
    $('import').onclick = () => {
      const opt = decode(link.value.trim().split('#').pop());
      if (!opt) {
        link.select();
        $('import').textContent = 'Invalid code. Try again';
        return;
      }
      change(opt);
      $('dialog').close();
    };
  };
  addEventListener('hashchange', () => {
    const opt = decode(location.hash.slice(1));
    if (opt) change(opt);
  });
  $('help').onclick = () =>
    open(
      'Keyboard shortcuts',
      '<dl>' +
        [
          ['Play or pause', 'Space'],
          ['Full screen', 'F'],
          ['Randomize', 'R'],
          ['Save or remove', 'S'],
          ['Undo', 'Ctrl / ⌘ Z'],
          ['Redo', 'Ctrl / ⌘ Shift Z'],
          ['Export', 'E'],
          ['Close', 'Esc'],
        ]
          .map(([a, b]) => '<dt>' + a + '</dt><dd><kbd>' + b + '</kbd></dd>')
          .join('') +
        '</dl>',
    );
  $('about').onclick = () =>
    open(
      'Duskline · 2.0',
      '<p>An animated wallpaper studio built with vanilla JavaScript and Canvas. Everything renders on your device.</p><p>Use, change, and share the code under the MIT license. Your exports are yours to use.</p><a download="Duskline-source.zip" href="Duskline-source.zip" class="accent">' +
        icon('code') +
        'Download source</a><a download="Duskline.html" href="Duskline.html" class="outline" id="offline">Get the offline app</a>',
    );
  // The live export embeds the same renderer and a validated configuration.
  // No server or relative files are needed to play a wallpaper.
  function livePlayer(options) {
    const { Natural, Landscape } = window.Duskline;
    const renderer = options.natural ? new Natural(options, 4) : new Landscape(options);
    const canvas = document.querySelector('canvas'),
      ctx = canvas.getContext('2d', { alpha: false });
    canvas.width = renderer.w * (renderer.k || 1);
    canvas.height = renderer.h * (renderer.k || 1);
    if (options.natural) canvas.style.imageRendering = 'auto';
    const image = options.natural
      ? null
      : new ImageData(new Uint8ClampedArray(renderer.data.buffer), renderer.w, renderer.h);
    let frame = 0,
      tick = performance.now(),
      playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw() {
      if (options.natural) renderer.draw(ctx, frame / 100);
      else {
        renderer.frame(frame / 100);
        ctx.putImageData(image, 0, 0);
      }
    }
    draw();
    function step(now) {
      const dt = now - tick;
      if (!playing || document.hidden) tick = now;
      else if (dt >= (options.natural ? 15 : 80)) {
        const delta = options.natural ? dt / 80 : Math.floor(dt / 80);
        tick += delta * 80;
        frame = (frame + delta) % 100;
        draw();
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        playing = !playing;
      }
    });
    canvas.addEventListener('click', async () => {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (canvas.requestFullscreen) await canvas.requestFullscreen();
    });
  }
  function liveWallpaper(options, fit) {
    const script =
      '(' +
      window.Duskline.registerDuskline.toString() +
      ')(globalThis);(' +
      window.Duskline.registerNatural.toString() +
      ')(globalThis);(' +
      livePlayer.toString() +
      ')(' +
      JSON.stringify(options) +
      ');';
    const html =
      '<!doctype html><html lang="en"><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width, initial-scale=1"><title>Duskline · ' +
      scenes[options.scene].name +
      '</title><style>body{margin:0;background:#09090c}canvas{display:block;width:100vw;height:100vh;height:100dvh;image-rendering:pixelated;object-fit:' +
      fit +
      '}</style>' +
      '<canvas aria-label="Animated landscape. Click for full screen. Space to pause."></canvas><script>' +
      script +
      '<' +
      '/script></html>';
    return new Blob([html], { type: 'text/html' });
  }
  function download(blob, filename) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  function still(canvas, scale) {
    const full = document.createElement('canvas');
    full.width = canvas.width * scale;
    full.height = canvas.height * scale;
    const c = full.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(canvas, 0, 0, full.width, full.height);
    return new Promise((resolve, reject) =>
      full.toBlob((blob) => (blob ? resolve(blob) : reject(Error('PNG unavailable'))), 'image/png'),
    );
  }
  $('export').onclick = () => {
    open(
      'Export wallpaper',
      '<div id="snapshot"></div><div class="formats" id="formats"><button>PNG<small>Current frame</small></button><button>GIF<small>8-second loop</small></button><button>Live<small>Offline HTML</small></button></div>' +
        '<label id="sizeLabel" for="size">Resolution</label><select id="size"></select><progress hidden id="progress" value="0" max="100" aria-label="Encoding"></progress>' +
        '<p id="liveNote" hidden>Click the wallpaper for full screen. Press Space to play or pause.</p><button class="accent" id="download"></button><p role="alert" id="error"></p>',
    );
    const snap = preview(state, frame / 100, state.natural ? 2 : 1);
    snap.classList.add('dialog-art');
    $('snapshot').append(snap);
    let animation = false,
      live = false;
    const { w, h } = painting;
    function format(index) {
      const gif = (animation = index === 1);
      live = index === 2;
      setSelected('formats', index);
      $('size').replaceChildren();
      $('sizeLabel').textContent = live ? 'Display mode' : 'Resolution';
      $('liveNote').hidden = !live;
      if (live) {
        $('size').add(new Option('Fill screen · crop edges', 'cover'));
        $('size').add(new Option('Fit entire scene', 'contain'));
        $('download').innerHTML = icon('download') + 'Download HTML';
        return;
      }
      const scales = gif ? [1, 2, 3] : [1, 2, 3, 4, 5, 6, 8, 10];
      for (const k of scales) {
        const defaultScale = gif ? 2 : Math.round(1920 / Math.max(w, h));
        const option = new Option(
          w * k + ' × ' + h * k + ' px   (' + k + '×)',
          String(k),
          false,
          k === defaultScale,
        );
        $('size').add(option);
      }
      $('download').innerHTML = icon('download') + 'Download ' + (gif ? 'GIF' : 'PNG');
    }
    format(0);
    Array.from($('formats').children).forEach((btn, i) => (btn.onclick = () => format(i)));
    $('download').onclick = async () => {
      const job = (exportJob = { cancelled: false });
      const scale = Number($('size').value);
      const filename =
        'duskline-' + scenes[state.scene].name.toLowerCase().replaceAll(' ', '-') + '-' + state.seed;
      const controls = Array.from($('content').querySelectorAll('button,select'));
      controls.forEach((c) => (c.disabled = true));
      const progress = $('progress');
      try {
        let blob;
        if (live) blob = liveWallpaper(state, $('size').value === 'cover' ? 'cover' : 'contain');
        else if (animation) {
          const smooth = state.natural,
            frames = smooth ? 200 : 100;
          const gif = new window.DusklineGIF(
            smooth ? w * scale : w,
            smooth ? h * scale : h,
            smooth ? 1 : scale,
            smooth ? 4 : 8,
          );
          const render = smooth ? new Natural(state, scale) : new Landscape(state);
          const temp = document.createElement('canvas');
          temp.width = w * scale;
          temp.height = h * scale;
          const c = temp.getContext('2d', { alpha: false, willReadFrequently: true });
          progress.hidden = false;
          for (let i = 0; i < frames; i++) {
            if (job.cancelled) return;
            if (smooth) {
              render.draw(c, i / frames);
              const pixels = c.getImageData(0, 0, temp.width, temp.height).data;
              gif.add(new Uint32Array(pixels.buffer));
            } else gif.add(render.frame(i / frames));
            progress.value = (100 * (i + 1)) / frames;
            if (i % 3 === 0) {
              $('download').textContent = 'Encoding ' + Math.round(progress.value) + '%';
              await new Promise((resolve) => setTimeout(resolve, 8));
            }
          }
          blob = new Blob([gif.finish()], { type: 'image/gif' });
        } else if (state.natural) {
          const hi = preview(state, frame / 100, scale);
          blob = await new Promise((resolve, reject) =>
            hi.toBlob((b) => (b ? resolve(b) : reject(Error('PNG unavailable'))), 'image/png'),
          );
        } else blob = await still(snap, scale);
        if (job.cancelled) return;
        download(blob, filename + (live ? '.html' : animation ? '.gif' : '.png'));
        $('dialog').close();
        toast(
          live
            ? 'Live wallpaper ready'
            : (animation ? 'GIF' : 'PNG') + ' ready · ' + w * scale + ' × ' + h * scale,
        );
      } catch (error) {
        if (job.cancelled) return;
        $('error').textContent = 'Export failed. Please try a smaller resolution.';
        console.error(error);
        controls.forEach((c) => (c.disabled = false));
        progress.hidden = true;
        format(live ? 2 : Number(animation));
      } finally {
        if (exportJob === job) exportJob = null;
      }
    };
  };
  document.addEventListener('keydown', (e) => {
    if ($('dialog').open || e.target.matches('input:not([type=range]),select,textarea')) return;
    const k = e.key.toLowerCase();
    if (k === 'escape' && expanded()) {
      $('expand').click();
      return;
    }
    if (e.altKey) return;
    const ctrl = e.ctrlKey || e.metaKey;
    const id = ctrl
      ? k === 'z'
        ? e.shiftKey
          ? 'redo'
          : 'undo'
        : k === 'y'
          ? 'redo'
          : null
      : { ' ': 'play', f: 'expand', s: 'favorite', r: 'shuffle', e: 'export', '?': 'help' }[k];
    if (!id || e.repeat || (k === ' ' && e.target.matches('button:focus-visible'))) return;
    if (expanded() && !['play', 'expand'].includes(id)) return;
    e.preventDefault();
    $(id).click();
  });
  sync();
  playback(playing);
  requestAnimationFrame(animate);
})();
