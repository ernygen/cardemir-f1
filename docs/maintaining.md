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
| Finished seasons | Saved in `data/<year>.json` (1976–2026), so they load without any API call. 1977 is corrected by hand: the API drops too many points (right: Lauda 72, Reutemann 42, Ferrari 95, McLaren 60), so do not save it again |
| Teams and drivers of the next season | `data/grid.js`, from the FIA entry list. Shown on Drivers and Constructors until the first race |
| History, careers, records | `data/summary.js`, built from the saved seasons |
| Cars, driver photos | © Formula One (`media.formula1.com`): cars by year 2019–2026, driver photos by year 2019–2026, headshots ~2014+ |
| Team logos | White SVG files in `images/teams/<id>.svg`, listed in `TEAM_LOGO` in `assets.js` (older logos are `<id>_<last year>.svg`, their years listed in `LOGO_UNTIL`), else the saved Wikipedia picture. All have the same 64 × 28 frame: after adding one, run `node scripts/logo-size.mjs` |
| Logos of teams before 1991 | In their own colours, `images/teams-old/<id>.webp` (at most 256 × 112), with the colour of the box behind them in `OLD_LOGO` in `assets.js` |
| Flags | [flag-icons](https://github.com/lipis/flag-icons) SVG in `images/flags/` (MIT); a new country needs its file there; nationality and country names are mapped in `assets.js` |
| Driver photos before 2019 | `images/drivers/<id>_<last year>.webp` (450 px wide, 4:5), years in `ERA_PHOTO` in `assets.js`. Every new one needs its author and licence in `images/drivers/credits.html` |
| Other older photos and logos | Wikipedia, collected once into `data/images.js`; no car images before 2019 |
| Team colours | OpenF1 `team_colour` |

## Keeping it up to date

```bash
node scripts/snapshot-seasons.mjs 1990 1999   # save finished seasons (never a season still running: a saved season never updates)
node scripts/build-summary.mjs                # rebuild History / careers / Records after saving seasons
node scripts/snapshot-images.mjs              # find Wikipedia photos and logos for new drivers and teams
```

## Design

- `cardemir.css` is the shared Cardemir design language (field: F1), copied from section 9 of the design file 1.3. Three changes: fonts load from `fonts/`, the unused Pixel font is out, and the menu folds at 1180 px instead of 960.
- `styles.css` holds only what this site adds. Use the variables, cut corners top left and bottom right.
- The name on a driver or team page is in Cardy (`.name`), never below 40 px. Pages use the full window width instead of the 992 px in the design file.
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
