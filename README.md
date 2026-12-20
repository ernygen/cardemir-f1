<p align="center">
  <img src="logo.png" alt="Cardemir" width="120">
</p>

<h1 align="center">Cardemir F1 🏁</h1>

<p align="center">
  Formula 1 seasons, re-scored. Real results from 2000 to today, plus championships F1 never ran.<br>
  <a href="https://ernygen.github.io/cardemir-f1/"><b>ernygen.github.io/cardemir-f1</b></a>
</p>

<p align="center">
  <img alt="Seasons" src="https://img.shields.io/badge/seasons-2000%E2%80%932026-8fd3c7?style=flat-square">
  <img alt="No build" src="https://img.shields.io/badge/build-none-8fd3c7?style=flat-square">
  <img alt="Dependencies" src="https://img.shields.io/badge/dependencies-0-8fd3c7?style=flat-square">
  <img alt="Data" src="https://img.shields.io/badge/data-Jolpica%20F1%20API-e10600?style=flat-square">
</p>

---

## What if the title went to whoever gained the most places?

Every championship below is built from the same race results; only the scoring changes.

| Championship | How it's scored |
|---|---|
| **Drivers' / Constructors'** | The real points. While a season runs: title / P2 / P3 battles, and hover a position to see who can still finish there |
| **Position Gain (PG)** | Grid − finish, added up over the season. **PGNN** counts losses as 0 |
| **Position Gaining (PGC)** | The top 10 gainers of each race score 25-18-15…; ties split the points |
| **Position Gaining No Split (PGNS)** | Same, but straight positional points, no splitting |
| **Reverse** | Classified finishers scored back to front (last gets 25), DNFs score nothing |
| **Power Rankings** | 25-1 by the order of F1's Aramco Power Rankings for each Grand Prix ([how it's kept](#power-rankings)) |
| **Qualifying** | 25-18-15… by qualifying position; "wins" are poles |

PG, PGNN, PGC and PGNS share one **Position Gain** tab with a selector at the top.

## Features

- **Scoring selector:** re-score any season with the 2010+, 2003–09 or 1991–2002 points, without sprints, or as a qualifying championship. (Under 1991 points, Massa wins 2008.)
- **Points chart:** the top 10's cumulative points, race by race.
- **Driver profiles:** click any name to see their rank in every championship, every race, the qualifying/race head-to-head with teammates, and their whole career.
- **History:** champions of every season since 1950, who won where, and who would have been champion under each system for every season since 2000.
- **Records:** all-time bests since 2000, such as the biggest single-race gain, a win from furthest back, and the most PGC and Reverse titles.
- **Tracks and Grid / Race:** the calendar as track cards, plus a grid-to-finish matrix with average qualifying and race positions.
- **Next race countdown:** shown while the season still has races to run.
- **Shareable links:** the season, tab, round, driver and scoring are all in the URL, e.g. [`#s=2021&t=drivers&sc=s2003`](https://ernygen.github.io/cardemir-f1/#s=2021&t=drivers&sc=s2003).
- **Works on phones:** tabs scroll, and tables drop their less important columns.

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
| Logos, cars, driver photos | © Formula One (`media.formula1.com`): team logos and cars by year 2019–2026, driver cutouts 2024–2026, headshots ~2014+ |
| Older photos and logos | Wikipedia, collected once into `data/images.js`; no car images before 2019 |
| Team colours | OpenF1 `team_colour` |

### Keeping it up to date

```bash
node scripts/snapshot-seasons.mjs 1990 1999   # save finished seasons (never a season still running: a saved season never updates)
node scripts/build-summary.mjs                # rebuild History / careers / Records after saving seasons
node scripts/snapshot-images.mjs              # find Wikipedia photos and logos for new drivers and teams
```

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

## Scoring notes

- Pit-lane starters count from the back of the grid when working out gains.
- In PGC, PGNS and Reverse, sprints score 8-7-…-1; Grands Prix use the 25 scale.
- Lapped cars (`+N Laps`) count as classified in old seasons.
- The historic scales score Grands Prix only. The 2010+ scale doesn't double 2014 Abu Dhabi.

---

<p align="center">
  Built together with <b>OpenCode (Muse Spark)</b>, from Eren's Excel concept (<code>F126.xlsx</code>, concept only, no data taken from it) to a live F1 site. 🤖
</p>
