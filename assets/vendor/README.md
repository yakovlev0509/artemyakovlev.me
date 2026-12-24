# Vendored libraries

The site has no build step. These files are copied in so the page does not depend on a CDN.

| File | Source | Used by |
| --- | --- | --- |
| `anime.esm.min.js` | [anime.js](https://github.com/juliangarnier/anime) 5.1.0, `dist/bundles/anime.esm.min.js`, unchanged (MIT) | `assets/cv.js` |
| `three.min.js` | [three.js](https://github.com/mrdoob/three.js) r188 (MIT), only the classes `assets/drive.js` imports, bundled with esbuild | `assets/drive.js` |

To rebuild `three.min.js` after adding an import to `drive.js`: `npm pack three@0.188.0`, unpack it, write an entry file that re-exports the names `drive.js` imports from `three`, then run `npx esbuild entry.js --bundle --minify --format=esm --legal-comments=none --outfile=three.min.js`.
