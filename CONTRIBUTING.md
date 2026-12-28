# Contributing to Duskline

Use a local copy and open `dist/index.html`. The studio uses browser APIs and plain JavaScript. Keep it usable without installation or a network connection.

## Add a palette

In `dist/landscape.js`, append a named row to `palettes`. Each row has 17 six-digit RGB colors in order.

| Index | Use |
| --- | --- |
| 0–3 | Sky from zenith to horizon |
| 4–6 | Cloud shadows to highlights |
| 7 | Sun, moon and bright reflections |
| 8–13 | Distant terrain through foreground silhouettes |
| 14–15 | Water from horizon to foreground |
| 16 | Window light and warm accents |

Keep existing indices stable so old scene codes continue to work. Mark new night palettes in the landscape constructor. Check swatch spacing on a phone if you add additional colors.

## Draw a scene

Append a recipe to `scenes` in `dist/landscape.js`. Define six detail rows with a stable key, label, icon, and optional default. Add icons to `dist/app.js` if needed. The row order is part of the share code. Implement each detail in both the pixel renderer and `dist/natural.js`. Register water and foreground layers as needed. Update the scene count in the mobile gallery and tests. Use `random(seed)` for reproducible geometry. Keep moving objects a function of the supplied phase. A periodic animation must reach the same pixels at phases 0 and 1. Exported frames use [0, 1) so the endpoint is never repeated.

## Check your change

Run the tests in the README, then try desktop and portrait output, a saved recipe, and all three export formats. For a visual change, share the scene code, a preview, and the expected behavior with your patch. Include only original or compatibly licensed material. Avoid modifying generated archives directly.
