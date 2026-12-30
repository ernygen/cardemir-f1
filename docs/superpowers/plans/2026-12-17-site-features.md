# Cardemir F1 new features Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Shareable links, cross-season "who would be champion", points chart, driver profiles, alternative scoring + qualifying championship, records, mobile polish and a next-race countdown.

**Architecture:** Static ES-module site (no build). New pure logic lives in small modules at the repo root with node tests; `app.js` keeps its `render()` switch and only wires views. Cross-season data comes from `data/summary.js`, generated in Node by `scripts/build-summary.mjs` from `data/<year>.json` (same pattern as `scripts/snapshot-images.mjs`).

**Tech Stack:** Vanilla JS ES modules, hand-written SVG, `node --test tests/`.

**Spec:** `docs/superpowers/specs/2026-12-17-site-features-design.md`

## Global Constraints

- No new dependencies, no build step; GitHub Pages serves the repo root.
- Browser never loads more than one `data/<year>.json` at a time; cross-season views read `data/summary.js` only.
- Existing championship math and its tests stay unchanged.
- Design: dark, mint accent, F1 red only for P1/winner/live, English UI, Titillium (CSS vars already in `styles.css`).
- Every new/changed module import uses the shared `?v=N` cache suffix; bump all of them together in the last task that ships (README "Deploying" rule).
- Tests import modules without `?v=` (like `tests/core.test.mjs`).

## Review Focus

1. Unknown/out-of-range URL values (`#s=1890`, `t=foo`, `d=` a driver not in that season) → fall back to defaults, never a blank page. Test in Task 1.
2. Driver who changed team mid-season → H2H compares only races where both were teammates that race; chart colour = latest team. Test in Task 5.
3. Season or round without qualifying data (pre-2003 gaps, sprints) → Qualifying scoring shows an empty-state row, not NaN. Test in Task 4.
4. Ties for a championship (equal points) → summary picks the one with more wins, then better best-finish, and records `tied: true`; History shows "A / B". Test in Task 2.
5. Season with no Power Rankings data (everything but 2026) → profile and summary show "—" for Power, not 0th place. Test in Task 5.

---

### Task 1: Shareable links (URL hash state)

**Files:**
- Create: `urlState.js`
- Modify: `app.js` (boot, tab/season/round/mode handlers, `hashchange`)
- Test: `tests/features.test.mjs`

**Interfaces:**
- Produces: `parseHash(hash: string, seasons: {min:number,max:number}) -> {season:string, tab:string, mode:string, round:string, driver:string, scoring:string}`; `formatHash(state) -> string` (omits defaults; returns `""` for the default view).
- Keys: `s` season, `t` tab, `m` PG mode, `r` round key, `d` driverId, `sc` scoring. Defaults: season `DEFAULT_SEASON`, tab `drivers`, mode `pg`, round `""`, driver `""`, scoring `official`.
- `#admin` / `#noadmin` are left to the existing IS_ADMIN code and parse as defaults.

- [ ] **Step 1: Write failing tests** `url: round trip`, `url: bad values fall back` — `parseHash(formatHash({season:"2008",tab:"pg",mode:"pgc",round:"18",driver:"",scoring:"official"}))` deep-equals the input; `parseHash("#s=1890&t=foo&m=zzz", {min:1950,max:2026})` gives `season:"2026", tab:"drivers", mode:"pg"`; `parseHash("#admin", …).tab === "drivers"`.
- [ ] **Step 2: Run** `node --test tests/` → FAIL (module not found).
- [ ] **Step 3: Implement `urlState.js`** with `URLSearchParams` on the hash; valid tabs/modes/scorings are exported constant lists (`TAB_KEYS`, `PG_MODE_KEYS`, `SCORING_KEYS`) so app.js and tests share them.
- [ ] **Step 4: Wire app.js:** boot reads `parseHash(location.hash)` into `S`; every state change calls `history.replaceState` for search/round, `history.pushState` for season/tab/driver; `hashchange`/`popstate` re-reads and re-renders. A `driver` that is not in the loaded season is cleared after load.
- [ ] **Step 5: Run** `node --test tests/` → PASS; in the browser open `/#s=2008&t=pg&m=pgc&r=18` → 2008, Position Gain, PGC, R18 selected; back button returns to previous view.
- [ ] **Step 6: Commit** `feat: shareable links (season/tab/mode/round in the URL)`.

### Task 2: Season summary (cross-season data)

**Files:**
- Create: `summary.js` (pure), `scripts/build-summary.mjs`, generated `data/summary.js`
- Modify: `README.md` (one line under "Data & images": rerun after saving seasons)
- Test: `tests/features.test.mjs`

**Interfaces:**
- Consumes: `buildSeason(year, raw)`, `computeTable(data, opts)` from `providers/f1ApiProvider.js`.
- Produces: `seasonSummary(data) -> { season, champions: {real, pg, pgnn, pgc, pgns, reverse}, drivers: [{id, code, name, team, teamId, ranks:{real,pg,pgnn,pgc,pgns,reverse}, points:{…same keys}, wins, starts}], records: Record[] }` where each champion is `{id, code, name, teamId, value, tied:boolean, others:string[]}` (others = names tied on value after the tie-break fails).
- `Record = {key, label, holder:{id,name}, value:number, season:string, race?:string}`; `mergeRecords(perSeason: Record[][]) -> Record[]` keeps the best per key (higher value wins; earlier season on equal value).
- Record keys: `biggestGain` (single race grid−finish), `winFromBack` (lowest grid that won), `mostPgcTitles`, `mostReverseTitles`, `pgcLostToChampion` (seasons where the real champion was not PGC champion, count per real champion), `mostWinsSeason`. Title-count records are computed in `mergeRecords` from `champions`.
- `data/summary.js` exports `SUMMARY = { seasons: {"2000": seasonSummary, …}, records: Record[] }` (drivers per season kept; races are not).
- Tie-break for champions: value, then wins, then best single finish.

- [ ] **Step 1: Failing tests** `summary: champions per metric` (two-race fake season built with the `row()` helper from core tests: assert `champions.pgc.id` and `champions.real.id`), `summary: tie → tied flag and others`, `records: merge keeps best and earlier season on equal`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement `summary.js`.**
- [ ] **Step 4: Implement `scripts/build-summary.mjs`:** read every `data/\d{4}.json`, `buildSeason`, `seasonSummary`, write `data/summary.js` (header comment "Generated by scripts/build-summary.mjs"). Run it: prints one line per season; file < 1 MB.
- [ ] **Step 5: Run** `node --test tests/` → PASS. Spot-check: `SUMMARY.seasons["2008"].champions.real.code === "HAM"`, `["2021"].champions.real.code === "VER"`.
- [ ] **Step 6: Commit** `feat: cross-season summary (champions, careers, records)`.

### Task 3: History — "who would be champion"

**Files:** Modify `app.js` (history branch of `render()`), `styles.css`.

**Interfaces:** Consumes `SUMMARY` (Task 2), `formatHash` (Task 1).

- [ ] **Step 1:** Under the existing History cards, add table "Who would be champion" — columns Year, Real, PGC, PGNS, Reverse, PG; one row per year in `SUMMARY.seasons`, newest first; a cell gets class `diff` (mint outline) when its driver ≠ real champion; tied cells read "A / B". Year cell is a link `#s=<year>&t=history`.
- [ ] **Step 2: Verify in browser:** History shows 27 rows; 2008 real HAM; clicking 2006 loads 2006 History. Search box filters rows by driver name.
- [ ] **Step 3: Commit** `feat: history — champion under each system, every season`.

### Task 4: Scoring selector + qualifying championship

**Files:**
- Create: `scoring.js`
- Modify: `providers/f1ApiProvider.js` (`buildSeason` stores `ev.qualiPos: Map<driverId, number>` on GP events from `qualiByRound`), `app.js` (selector `#scoring` shown on drivers/teams tabs), `index.html` (`<select id="scoring">` beside `#pgMode`)
- Test: `tests/features.test.mjs`

**Interfaces:**
- Produces: `SCALES = { s2010:[25,18,15,12,10,8,6,4,2,1], s2003:[10,8,6,5,4,3,2,1], s1991:[10,6,4,3,2,1] }`; `rescore(data, scoring) -> data'` returning a shallow copy whose `events[].drivers[].realPoints` are replaced and `official` removed (so `computeTable` reuses its "real" path). Scorings: `official` (returns data unchanged), `s2010`, `s2003`, `s1991` (GP finish of classified drivers; sprints dropped), `nosprint` (official GP points, sprints dropped), `quali` (GP `qualiPos` on the s2010 scale; sprints dropped; `finish` for win counting = quali position so "W" means poles).
- Labels: "Official", "25-18-15… (2010+)", "10-8-6… (2003–09)", "10-6-4… (1991–02)", "No sprints", "Qualifying".

- [ ] **Step 1: Failing tests** `scoring: s2003 scale`, `scoring: nosprint drops sprints`, `scoring: quali uses qualiPos`, `scoring: quali with no qualiPos → all zero, no NaN` (Review Focus 3), `scoring: official is identity`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement `scoring.js` and `ev.qualiPos` in `buildSeason`.**
- [ ] **Step 4: Wire UI:** selector visible on Drivers'/Constructors' tabs; `S.scoring` in the URL (`sc`); tables, last-race panel and battles use `rescore(S.data, S.scoring)`; battles/"can still finish" hidden when scoring ≠ official. If every value is 0 under `quali`, the table shows "No qualifying data for this season".
- [ ] **Step 5: Run tests → PASS;** browser: 2008 + "10-6-4…" changes order vs Official; 2026 + Qualifying shows poles in W.
- [ ] **Step 6: Commit** `feat: alternative scoring and qualifying championship`.

### Task 5: Points chart + driver profile

**Files:**
- Create: `chart.js`, `profile.js`
- Modify: `app.js` (chart under the Drivers table; profile view when `S.driver`; driver rows get `data-driver="<id>"` and open the profile on click/Enter), `styles.css`
- Test: `tests/features.test.mjs`

**Interfaces:**
- Consumes: `computeTable`, `rescore` (Task 4), `SUMMARY` (Task 2), `teamColor`, `photoFor` (app.js).
- Produces:
  - `pointsSeries(data, {top=10, metric="real"}) -> [{id, code, teamId, points:number[]}]` — cumulative after each event in `data.events` order, top N by final total.
  - `chartSvg(series, labels:string[], colorOf:(teamId)=>string) -> string` — `viewBox="0 0 800 300"`, one `<polyline data-id>` per driver plus a legend of `<button data-id>`; hover/focus on either adds class `hl` to that line (wired in app.js).
  - `driverProfile(data, id) -> { ranks:{real,pg,pgnn,pgc,pgns,reverse,power}, races:[{key,name,grid,finish,gain,status}], h2h:[{mate:{id,name}, quali:[a,b], race:[a,b], races:number}] }` — rank `null` when the driver has no entry (Power outside 2026 → "—"); H2H only counts events where both drove for the same `teamId` that event; race H2H only when both classified, quali H2H only when both have `qualiPos`.
- Career block reads `SUMMARY.seasons[y].drivers` for every year where the id appears.

- [ ] **Step 1: Failing tests** `chart: cumulative series, top N`, `profile: h2h only same-team events` (driver switches team after event 1 — Review Focus 2), `profile: power rank null without rankings` (Review Focus 5).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement `chart.js`, `profile.js`.**
- [ ] **Step 4: Wire UI:** chart card below the Drivers table (follows scoring); profile view replaces `#content` with: header (photo, name, team colour bar, Close button → clears `d`), ranks grid, race table, H2H cards, career table (Year, Team, Rank, Pts, Wins, PGC rank; year links to that season's profile).
- [ ] **Step 5: Run tests → PASS;** browser: 2021 Drivers chart shows VER/HAM lines crossing; click HAM → profile with H2H vs BOT; link `#s=2021&d=hamilton` opens it directly; Escape/Close returns.
- [ ] **Step 6: Commit** `feat: points chart and driver profiles`.

### Task 6: Records tab

**Files:** Modify `app.js` (`TABS` gets `["records","Records"]`, new render branch), `urlState.js` (`TAB_KEYS`), `styles.css`.

- [ ] **Step 1:** Render `SUMMARY.records` as cards (label, holder with photo via `photoFor`, value, season/race link). Season selector and search are hidden on this tab.
- [ ] **Step 2: Verify in browser:** 6 records shown, each links to its season; `#t=records` opens the tab.
- [ ] **Step 3: Commit** `feat: all-time records tab (2000–2026)`.

### Task 7: Mobile, countdown, polish, release

**Files:** Modify `styles.css`, `app.js`, `providers/f1ApiProvider.js` (schedule keeps `time`), `index.html`, `README.md`, all `?v=` imports.

**Interfaces:** Produces `nextRace(schedule, now:Date) -> {name, date:Date} | null` exported from `providers/f1ApiProvider.js` (first schedule entry whose `date`+`time` (UTC, default 12:00Z when missing) is after `now`).

- [ ] **Step 1: Failing tests** `nextRace: first future race`, `nextRace: finished season → null`.
- [ ] **Step 2: Implement `nextRace`;** card above `#content` when non-null: "Next: <GP> · <local date/time> · in Xd Yh", updates every minute.
- [ ] **Step 3: Mobile CSS (≤600px):** `nav#tabs` scrolls with hidden scrollbar; every `table` wrapped in `.tscroll{overflow-x:auto}`; hide Gap/SW/Team columns in drivers table and Status in race tables; chart scales to width; profile grids become one column.
- [ ] **Step 4: Polish:** rules footer "Data:" line → "Data: saved seasons 2000–2026 + Jolpica F1 API (live)"; error card text "Couldn't load this season"; empty tables use one "No results" style.
- [ ] **Step 5:** Bump every `?v=12` → `?v=13`; README tab list gets Records, profiles, scoring, links.
- [ ] **Step 6: Verify:** `node --test tests/` PASS; browser at 375px width: tabs scroll, tables don't overflow the page, profile readable; desktop unchanged apart from new features.
- [ ] **Step 7: Commit** `feat: mobile polish, next-race countdown, copy fixes`.
