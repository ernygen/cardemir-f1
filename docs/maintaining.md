# Maintaining Cardemir F1

Notes for working on the site. What the site does is in the [README](../README.md).

## Run it locally

```bash
python -m http.server 8000     # then open http://localhost:8000
npm test                       # or: node --test tests/  (Node 20+, no installs)
```

It's plain HTML, CSS and ES modules, with no build step and no dependencies. GitHub Pages serves the repo as is.

## Data & images

| What | Where it comes from |
|---|---|
| Calendar and results | [Jolpica F1 API](https://api.jolpi.ca/ergast/f1/), live for the current season |
| Finished seasons | Saved in `data/<year>.json` (2000–2026), so they load without any API call |
| History, careers, records | `data/summary.js`, built from the saved seasons |
| Cars, driver photos | © Formula One (`media.formula1.com`): cars by year 2019–2026, driver cutouts 2024–2026, headshots ~2014+ |
| Team logos | SVG files: F1's white logos from 2024 on (also used for earlier seasons of the same team), Wikipedia for teams that are gone (`WIKI_SVG` in `assets.js`) |
| Flags | [flag-icons](https://github.com/lipis/flag-icons) SVG through jsDelivr; nationality and country names are mapped in `assets.js` |
| Older photos and logos | Wikipedia, collected once into `data/images.js`; no car images before 2019 |
| Team colours | OpenF1 `team_colour` |

## Keeping it up to date

```bash
node scripts/snapshot-seasons.mjs 1990 1999   # save finished seasons (never a season still running: a saved season never updates)
node scripts/build-summary.mjs                # rebuild History / careers / Records after saving seasons
node scripts/snapshot-images.mjs              # find Wikipedia photos and logos for new drivers and teams
```

## Design

- `cardemir.css` is the shared Cardemir design language (field: F1), copied from the design file 1.1. Two changes: fonts load from `fonts/`, and the menu folds at 1180 px instead of 960.
- `styles.css` holds only what this site adds. Use the variables, cut corners top left and bottom right. Numbers and tags use Cardemir Timing (digits of equal width), not Cardemir Pixel. Phone titles use Cardemir Condensed.
- Titles use the Cardemir typeface, not Aygen Hand as the design file says: the thin handwriting is hard to read next to data. The footer signature keeps it. The name on a driver profile is in Cardy.
- Photos are asked for at the size they are shown (`sized` in `assets.js`, widths in `PHOTO_W` in `app.js`). If you change a photo box in `styles.css`, change its width there too, or it gets blurry.
- The texts that explain each championship are in `explain.js`.
- Logos are in `images/brand/`. The F1 notice at the bottom of the page must stay.

## Power Rankings

- The data lives in `powerData.js`, one line per Grand Prix in ranking order: `20: "NOR 9.8,VER 9.6,…"`.
- A GitHub Action (`.github/workflows/power-rankings.yml`) runs on Tuesday and Wednesday mornings, or by hand with "Run workflow". It finds formula1.com's newest Power Rankings articles and adds any new round **with codes only** (`"NOR,VER,…"`). It never changes a round that is already there, and a driver it can't identify shows as `???`.
- F1 publishes the scores only as an image, so add them by hand: edit the line on GitHub (`NOR,VER` → `NOR 9.8,VER 9.6`).
- The in-page editor is hidden from visitors. Open the site once with `#admin` to show it in your browser (`#noadmin` hides it again). It saves only in that browser; "Copy line for powerData.js" gives you the line to paste into the repo.

## Deploying

Every import carries a cache-busting `?v=N`. When you change any module, bump them **all together**, or visitors may mix cached old modules with new ones. To list them:

```bash
grep -rn "?v=" --include=*.js --include=*.mjs --include=*.html . | grep -v brag-output
```
