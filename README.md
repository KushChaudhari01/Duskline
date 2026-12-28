# Duskline

Created animated landscapes in Natural or Pixel art style and export them as phone wallpapers, desktop backgrounds, and eight-second GIFs. The editor works entirely in the browser and has no runtime dependencies.

![Ember Lake at sunset, with a fishing boat and reflections](docs/ember-lake.gif)

## Try it

Open [the studio](https://duskline-pixel-studio.funnybatch64.chatgpt.site) or double-click `dist/index.html` in a modern browser. No install or API keys are needed. To rebuild the downloadable files shown under **Open source**, run `python release.py`.

1. Pick one of ten scenes. Choose a style and palette, then adjust the sun, clouds, weather, and six scene details.
2. Change the seed to generate new terrain. **Randomize** also changes the scene and styling. Undo and redo let you explore without losing your previous version.
3. Select **9:16** under the preview for a phone wallpaper. Use the timeline to freeze a specific frame.
4. Choose **Export** to save your work.

| Format | What you get |
| --- | --- |
| PNG | Natural mode draws the scene directly at your chosen resolution. Pixel art uses whole-pixel scaling. The default widescreen export is 1920 × 1080. The largest is 3840 × 2160. |
| GIF | Eight seconds on a loop. Natural uses 200 frames at 25 fps. Pixel art uses 100 frames at 12.5 fps. |
| Live | A self-contained HTML wallpaper. Open it locally and click for full screen. Space toggles playback. |

Live exports run in a browser or a wallpaper host that supports local HTML. They do not install or change operating system settings.

## Scene guide

| Landscape | Details to try |
| --- | --- |
| Ember Lake | A fishing boat, drifting lanterns and a cabin with warm windows |
| Neon City | Elevated rail, a rooftop billboard and an airship |
| Azure Coast | A sea arch, sailboats and breaking waves |
| Silent Peak | A campsite, shooting stars and low mist |
| Red Canyon | Hot air balloons, a winding river and tumbleweeds |
| Sakura Shrine | A torii gate, a pagoda, lanterns and falling petals |
| Cloud Haven | A windmill and waterfall on a floating island |
| Orbit Rise | A ringed planet, a satellite and glowing crystals |
| Golden Rails | A moving train, spinning turbines and wildflowers |
| Palm Cove | Palms, hibiscus and a bungalow on stilts |

## Save and share

**Heart** saves a recipe in local storage for this browser and origin. Browser data clearing can remove it. **Share** copies a link when hosted, or a short code when offline. Paste either one into another copy of the studio and choose **Open scene code**. The recipe describes the whole loop and excludes the playhead position. Original v1 codes still open in Pixel art with newer layers off. New v2 recipes include the style and six detail choices. A link carries the settings in its URL fragment. There are no remote image, font, or rendering services.

Press **?** for keyboard shortcuts. The editor and exported live wallpaper start paused if the device prefers reduced motion.

## Development

Use Node.js 20 or later to run the dependency-free renderer and GIF tests.

```sh
node --test tests/renderer.test.js
python release.py
python -m http.server 8000 --directory dist
```

The last command is optional. Visit http://localhost:8000 for link sharing. Any static host can serve the generated `dist/` directory. The release script uses Python 3.10+ with the standard library. It produces `Duskline.html` with the CSS, scripts, icon, and source archive embedded, plus a separate `Duskline-source.zip`.

Optional end-to-end tests use Python, Playwright, Pillow and a local installation of Google Chrome.

```sh
python -m pip install playwright pillow
python tests/browser.py
```

## How it works

- `dist/natural.js` draws high-resolution paths, caches foreground and background layers, and updates moving objects and reflections with continuous timing. The preview and live HTML adapt to the screen refresh rate up to 60 fps.
- `dist/landscape.js` draws into packed RGBA buffers using a seeded generator. A landscape caches the terrain, sky, reflections and foreground, then redraws animated details for a normalized phase.
- `dist/gif.js` quantizes the first frame into a global palette, keeps an index for unchanged pixels, crops each delta, and writes GIF LZW blocks. Rapidly changing highlights can differ slightly from the PNG.
- `dist/app.js` connects controls, undo history, sharing, local storage and downloads. The scene code format is versioned.
- `dist/index.html`, `style.css` and `sun.svg` contain the interface and original icon.

See [Contributing](CONTRIBUTING.md) for tips on adding a scene or palette. Code and included example artwork are available under the [MIT license](LICENSE). You may use the PNGs and GIFs you create freely.
