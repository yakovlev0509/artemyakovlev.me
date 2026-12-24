# artemyakovlev.me

My CV and portfolio page, served by GitHub Pages at <https://yakovlev0509.github.io/artemyakovlev.me/>.

It is a static site with no build step.

- `index.html` is the whole page: markup, styles, and the script for the theme switch, the career map and the stack filter.
- `assets/cv.js` is the motion layer (letter effects, the map drawing itself, counters). The page works without it.
- `assets/drive.js` is the Career drive: a three.js night city where scrolling drives a car past one stop per career step. The stops are the `STOPS` list at the top of the file. It loads only when the browser has WebGL2 and the visitor has not asked for reduced motion, and it is hidden in print.
- `assets/vendor/` holds anime.js and a trimmed three.js build, copied in so the page does not depend on a CDN.
- `assets/apps/` holds the icons of my own apps; `assets/portrait.jpg` and `assets/og.jpg` are the portrait and the share image.
- `ArtemYakovlevCV(2026).pdf` is the downloadable CV. The page also prints as a clean paper CV.

## Editing the career map

Each role appears twice in `index.html`: as a bar in the map (`<a class="lane">`) and as an entry in the list (`<li class="role">`), linked by the role's `id`.

Bars are placed by decimal years: `--a` is the start and `--b` the end, where a month adds a twelfth. July 2023 to September 2025 is `--a:2023.5; --b:2025.75`. The same numbers go into `data-a` and `data-b`.

The stack filter reads `data-tags` on each role.

## Preview locally

```bash
python3 -m http.server 4173
```

Then open <http://localhost:4173>.
