# Cardemir F1 — new features + polish (design)

Approved 2026-12-17 ("olur" to the proposed order and design).

## Why
Make the site's idea — alternative championships on real F1 data — more visible and shareable,
now that 2000–2026 seasons are saved locally (`data/<year>.json`) and no longer depend on the API.

## Goals (in build order, one commit each)
1. **Shareable links** — season, tab, championship mode, round and open driver live in the URL hash
   (`#s=2008&t=pg&m=pgc&r=18`, `&d=<driverId>` for a profile). Opening a link restores that view;
   back/forward work. `#admin` / `#noadmin` keep working.
2. **"Who would be champion"** — History tab gets a table, one row per saved season (2000–2026):
   real champion, PGC, PGNS, Reverse and PG champions side by side; a cell is highlighted when it
   differs from the real champion. Click a year → that season.
3. **Points chart** — Drivers tab: cumulative points per event for the top 10 (hand-drawn SVG,
   no library), lines in team colour; hover/focus a line or legend entry highlights that driver.
   Follows the selected scoring (see 5).
4. **Driver profile** — clicking a driver (any table) opens a profile view: photo, team, the
   season's rank and points in every championship (real, PG, PGNN, PGC, PGNS, Reverse, Power if any),
   race-by-race grid → finish → gain table, head-to-head vs teammate(s) (qualifying and race,
   races where both classified/started), and career 2000–2026 (one row per season: team, rank,
   points, wins, PGC rank). Has its own link (goal 1). Close returns to the tab.
5. **Alternative scoring + qualifying championship** — Drivers/Constructors tabs get a "Scoring"
   selector: Official (default, unchanged), 2010+ scale (25-18-15-12-10-8-6-4-2-1, no fastest lap),
   2003–09 (10-8-6-5-4-3-2-1), 1991–02 (10-6-4-3-2-1), No sprints, Qualifying (qualifying position
   scored on the 2010+ scale, GPs only). Non-official scoring hides the official-standings override.
6. **Records tab** — all-time 2000–2026: biggest single-race gain, most PGC/Reverse titles, most
   race wins with a lower-than-P10 grid, most "lost to the real champion under PGC" etc. — a short list
   of 6–8 records, each with holder, value and season/race.
7. **Mobile polish** — tab bar scrolls without the visible scrollbar; wide tables scroll inside
   their card; low-value columns hide below 600px; profile and chart usable on a phone.
8. **Next-race countdown** — when the loaded season has a future race (2027 onwards), a small card
   above the content: next GP name, date/time in the visitor's timezone, days/hours left.
9. **Polish of existing pages** (Claude's call, user didn't specify): consistent wording ("Data:"
   lines now mention saved seasons), consistent logos/empty states; no layout redesign.

## Non-goals / anti-goals
- No new dependencies, no build step (static GitHub Pages site stays as is).
- Don't load all 27 season files in the browser (~13 MB): cross-season views (2, 4 career, 6)
  read a generated summary.
- Don't change existing championship math or its tests.
- Design stays: dark, mint accent, F1 red only for P1/winner/live, English UI, Titillium.

## Approach
Picked: **precomputed summary + views in the existing app.js render switch.**
- `scripts/build-summary.mjs` (same pattern as `snapshot-images.mjs`) runs `buildSeason` +
  `computeTable` in Node over every `data/<year>.json` and writes `data/summary.js`
  (per-season champions per metric, per-driver career rows, records). Rerun after saving seasons.
- Alternatives dropped: (a) loading every season in the browser — too heavy, slow on phones;
  (b) splitting app.js into a framework/components — big rewrite with no visible gain.
- New pure logic (URL parse/format, alternative scoring, quali table, summary building, H2H)
  goes into testable modules with node tests, like `tests/core.test.mjs`.

## Left to the builder
File split within the static-module style, exact copy, chart sizing, which records make the list.
