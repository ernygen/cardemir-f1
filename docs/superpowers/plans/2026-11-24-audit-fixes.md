# Audit Fixes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix all 11 findings of the 2026-11-24 audit and pin the points maths with tests.

**Architecture:** No build and no framework: ES modules that run directly in the browser (GitHub Pages). Tests use Node's built-in `node:test` + `node:assert`, with no added dependency. The pure functions (`computeRound`, `computeTable`, `tableWithChanges`, `applyOfficialStandings`, `powerRankings.js`) are tested; DOM code is checked by hand in the browser.

**Tech Stack:** Vanilla JS (ES modules), Jolpica F1 API, Node 20 (`node --test`).

**Spec:** The audit report in this conversation (findings 1–11). Finding numbers appear below as `[#N]`.

## Global Constraints

- No new dependency, no `package.json`. Tests: `node --test tests/`.
- Node 20 has no `localStorage`; the `typeof localStorage === "undefined"` guards in `powerRankings.js` must stay (the tests rely on them).
- Interface texts keep their current language (Power editor in Turkish, the rest in English). One language for everything is left to the UI/UX work.
- The cache version becomes `v=9` at the end of this work; every import uses the same spelling (Task 7).
- Every task ends with its own commit; the commit message ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Disqualified driver (1997 Schumacher):** the official standings may have no `position` field → this driver goes to the end of the list, without a crash. (Task 2 test)
2. **Season before 1958:** `constructorStandings` returns an empty list → History shows "—" as team champion, the Constructors tab keeps working with the raw sum. (Task 2 test)
3. **Standings request fails (429/timeout):** the season must still load, with only the raw sum. (Task 2: `.catch(() => null)`)
4. **More than 30 drivers in the 1950s:** standings cut off at the default `limit=30` → ask with `?limit=100`. (Task 2)
5. **0 or 1 races with a Power score:** the arrows show `NEW`, without a crash. (Task 4 test)

---

## File Map

| File | Responsibility | Tasks |
|---|---|---|
| `tests/core.test.mjs` (new) | All tests of pure functions | 1–5 |
| `providers/f1ApiProvider.js` | API, points, tables | 1, 2, 4, 6 |
| `powerRankings.js` | Storing and parsing Power scores | 3, 5, 6 |
| `app.js` | DOM / render | 2, 5, 6, 7 |
| `assets.js` | Image URLs | 6 |
| `index.html` | Page skeleton, cache version | 7 |

---

### Task 1: Test setup + `computeRound` tests [#6]

**Files:**
- Create: `tests/core.test.mjs`
- Modify: `providers/f1ApiProvider.js:75` (export `computeRound`)

**Interfaces:**
- Produces: `export function computeRound(roundNo, name, date, rows, sprint = false, qualiRows = [])` — the `year` parameter is removed (unused), and both callers ([f1ApiProvider.js:176](../../../providers/f1ApiProvider.js), :185) are updated.
- Produces: test helper `row(id, grid, pos, status = "Finished", points = 0)` → an object shaped like a Jolpica `Results` row (`{ grid, position, status, points, Driver: { driverId: id, code: id.toUpperCase().slice(0,3), givenName: id, familyName: id }, Constructor: { constructorId: "t_"+id, name: "T"+id } }`). The tests of later tasks use it too.

- [ ] **Step 1: Write the failing tests** (`tests/core.test.mjs`, `node:test` + `node:assert/strict`)
  - `PGC split: tied gains share slot points` — 4 drivers: a grid 4→P1 (+3), b grid 3→P2 (+1), c grid 2→P3 (−1), d grid 5→P4 (+1). Expected: `pgcSplit.get("a") === 25`, `pgcSplit.get("b") === 16.5`, `pgcSplit.get("d") === 16.5`, `pgcSplit.get("c") === 12`.
  - `PGNS: no split, tie broken by finish` — same data: `pgns.get("b") === 18`, `pgns.get("d") === 15`.
  - `pit lane start counts from the back` — a driver with grid `"0"` counts as starting from the largest grid+1: grid 0 → P1, with 3 as the largest other grid, gives `gain === 3`.
  - `reverse: last classified gets 25, DNF excluded` — 3 classified + 1 `"Accident"`: last classified `reverse.get(...) === 25`, DNF `reverse.has(...) === false`.
  - `sprint uses 8-point scale` — with `sprint=true` the best gainer has `pgcSplit === 8`.
  - `+1 Lap counts as classified` — status `"+1 Lap"` → `classified === true`.

- [ ] **Step 2: Run it and see it fail**
  Run: `node --test tests/`
  Expected: FAIL — import error, because `computeRound` is not exported.

- [ ] **Step 3: Export `computeRound` and remove the `year` parameter.**

- [ ] **Step 4: Run it and see it pass**
  Run: `node --test tests/` → all tests PASS. (If the current maths is right, no other code change is needed; if a test breaks, first check its expectation against the rule in this file, then fix the code.)

- [ ] **Step 5: Commit** — `test: add node:test suite for computeRound`

---

### Task 2: Official championship order [#1]

**Files:**
- Modify: `providers/f1ApiProvider.js` (`loadSeason`, `computeTable`, `getChampions`)
- Test: `tests/core.test.mjs`

**Interfaces:**
- Consumes: the `row()` helper of Task 1.
- Produces: `export function applyOfficialStandings(data, driverJson, teamJson)` — builds `data.official = { drivers: Map<driverId, {pos, points, wins}>, teams: Map<constructorId, {pos, points, wins}> }` from the API JSON. If the JSON is `null` or `StandingsLists` is empty, that Map is **empty**. Without a `position`, `pos = Infinity`.
- Produces: `computeTable(..., { metric: "real", upto: Infinity })` — if the matching Map of `data.official` has entries: the `value` of every row is the official `points`, `wins` the official `wins`; sorted by `pos`, ascending. Rows not in the Map go last with their raw values. With a finite `upto` (comparison with the previous race) nothing changes.
- Produces: `getChampions(data).team` — `null` if `data.official.teams` is empty.

- [ ] **Step 1: Write the failing tests**
  - `official standings override raw sum (1988 case)` — two drivers, `prost` ahead on the raw sum; in the official JSON `senna` is pos 1 / 90 points, `prost` pos 2 / 87. Expected: `computeTable(d,{metric:"real"})[0].id === "senna"`, `.value === 90`; `getChampions(d).driver.id === "senna"`.
  - `disqualified driver without position goes last` — one driver in the official JSON has no `position` field (only `positionText: "D"`) → last in the order, no error.
  - `no constructors championship before 1958` — team JSON `StandingsLists: []` → `getChampions(d).team === null`; `computeTable(d,{who:"teams",metric:"real"})` returns a filled list with the raw sum.
  - `finite upto ignores official` — `computeTable(d,{metric:"real",upto: <seq of the first event>})` returns the raw value.

- [ ] **Step 2: Run** → FAIL (no `applyOfficialStandings`).

- [ ] **Step 3: Implement**
  - `applyOfficialStandings` with the contract above.
  - Add to the `Promise.all` in `loadSeason`: `fetchJson(`/${year}/driverStandings.json?limit=100`).catch(() => null)` and `constructorStandings.json?limit=100` in the same way; then `applyOfficialStandings(res, dj, tj)`.
  - `computeTable`: add the sort branch for `metric === "real" && upto === Infinity` by the rule above (driver and team paths).
  - `getChampions`: `data.official?.teams.size ? cw : null` for the team.
  - The History card in `app.js` already shows "—" for a null `c.team` ([app.js:452-455](../../../app.js)); no change needed, check it in the browser.

- [ ] **Step 4: Run** → PASS.

- [ ] **Step 5: Check in the browser** — `python -m http.server 8000`, season 1988 → History: Senna 90; season 1955 → Constructors' Champion "—"; season 1997 → Villeneuve is champion, the page does not crash.

- [ ] **Step 6: Commit** — `fix: use official standings for champions and final tables`

---

### Task 3: Power Rankings storage — clear + export + move the data [#2, #3]

**Files:**
- Modify: `powerRankings.js:74-84` (`clearRoundPowerRankings`), `powerRankings.js:18-45` (`DEFAULT_POWER_RANKINGS`)
- Modify: `app.js` (an export button in the editor)
- Test: `tests/core.test.mjs`

**Interfaces:**
- Produces: `clearRoundPowerRankings(year, round)` → does not delete the entry but writes `current[round] = []` (an empty list overrides the default; `applyPowerRankings` already treats an empty list as "no data").
- Produces: `export function exportPowerRankings(year): string` → `JSON.stringify(getPowerRankings(year), null, 2)`.

- [ ] **Step 1: Write the failing test**
  - `clear hides a default round` — at the start of the test set `globalThis.localStorage` to a simple Map-based fake (`getItem/setItem/removeItem`), at the end `delete globalThis.localStorage`. After `clearRoundPowerRankings("2026", 19)`, `getPowerRankings("2026")[19]` → `[]` (length 0). After `resetAllPowerRankings("2026")`, R19 has 10 entries again.

- [ ] **Step 2: Run** → FAIL (R19 still has 10 entries).

- [ ] **Step 3: Fix `clearRoundPowerRankings`, add `exportPowerRankings`.**

- [ ] **Step 4: Run** → PASS.

- [ ] **Step 5: Add the button to the editor** — in `powerEditorHtml`, add a "Copy JSON" button to `.powerActions` (`<button id="prExportBtn" class="powerBtnSec">`, label in the editor's language); in `initPowerEditor`, a click calls `navigator.clipboard.writeText(exportPowerRankings(S.season))` and `prStatusMsg` says that it was copied (or that it could not be copied).

- [ ] **Step 6: Move the existing data** — with `https://ernygen.github.io/cardemir-f1/` open in the user's Chrome, read `localStorage.getItem("cardemir_power_rankings_2026")` (with the Chrome extension, read only). Write this object into `DEFAULT_POWER_RANKINGS[2026]` (merged with the existing R19/R20). Format: `{ code, score }` — the `id`/`name` fields of an entry may stay, `applyPowerRankings` resolves all of them.

- [ ] **Step 7: Check in the browser** — in a private window (empty localStorage) the Power tab shows every race that was entered; "clear this round" on R19 → R19 disappears; "reset all" → it comes back.

- [ ] **Step 8: Commit** — `fix: power rankings clear/export, ship saved rankings as defaults`

---

### Task 4: Power arrows [#4]

**Files:**
- Modify: `providers/f1ApiProvider.js:426-437` (`tableWithChanges`)
- Test: `tests/core.test.mjs`

**Interfaces:**
- Produces: `tableWithChanges(data, opts)` — for `opts.metric === "power"` the point of comparison is the `seq` of the second to last event with `powerList.length > 0`. Without two such events, every row gets `prev: null, diff: null`. The other metrics do not change.

- [ ] **Step 1: Failing tests**
  - `power arrows skip events without rankings` — 3 GPs: R1 and R2 with Power scores (the order changes in R2), R3 without. Expected: `diff !== 0` in at least one row.
  - `power arrows with one ranked event` — only R1 has scores → every `diff === null`.
  (Set up the data by filling `events[i].powerList/power/powerWinner` directly, not through `computeRound` + `applyPowerRankings`.)

- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** — `fix: power ranking arrows compare against previous ranked event`

---

### Task 5: `parsePowerInput` tests + simpler driver matching [#6, #11]

**Files:**
- Modify: `providers/f1ApiProvider.js:248-258`
- Test: `tests/core.test.mjs`

**Interfaces:**
- Produces (inside the module): `const sameDriver = (d, key) => d.code?.toUpperCase() === String(key).toUpperCase() || d.id?.toLowerCase() === String(key).toLowerCase()` — `applyPowerRankings` uses it in both `find` calls.

- [ ] **Step 1: Tests** (`parsePowerInput`, second argument: `[{id:"norris",code:"NOR",name:"Lando Norris"},{id:"hulkenberg",code:"HUL",name:"Nico Hülkenberg"}]`)
  - `"norris 9,8"` → `{id:"norris", score:9.8}`
  - `"1. Lando Norris 9.8"` → `id:"norris"`, `score:9.8`
  - `"HUL 8"` → `id:"hulkenberg"`
  - a repeated line → one entry (the first stays)
  - the result is sorted by score, descending
  - `calculatePowerPoints(3)` → `[25, 13, 1]`; `calculatePowerPoints(1)` → `[25]`
- [ ] **Step 2: Run** → PASS expected (a characterization test; if it breaks, ask the user about the behaviour, do not change it silently).
- [ ] **Step 3: Add `sameDriver` and use it in both `find` calls.**
- [ ] **Step 4: Run** → all tests PASS.
- [ ] **Step 5: Commit** — `test: pin power input parsing; dedupe driver lookup`

---

### Task 6: Dead code, repetition, small UI bugs [#7, #8, #9, #10]

**Files:** `providers/f1ApiProvider.js`, `powerRankings.js`, `assets.js`, `app.js`

**Interfaces:**
- Produces (inside the module, `f1ApiProvider.js`): `function powerCmp(sort): (a, b) => number` — the same three comparisons as now for `"avg" | "score" | "pts"`; used to sort drivers and teams.

- [ ] **Step 1: Delete** [#7] — `POWER_POINTS` (`powerRankings.js:3`), `loadSeasonsList`, `getPG`, `getPGC`, `getTers`, `getTeamPGC`, `getTeamTers`, `getTeamStandings`, `hasDriver2026`, `driverPhoto2026`. Simplify the collecting loop in `loadSeason`: the `drivers` list holds only `{id, code, name, team, teamId}`; the `teams` Map and `res.teams` go completely. Before deleting, check every name again with `grep -rn` to be sure it is unused.
- [ ] **Step 2: Merge** [#8] — replace [f1ApiProvider.js:362-369](../../../providers/f1ApiProvider.js) and :410-416 with `powerCmp(sort)`. Replace the copy of the photo code in `drvResult` of `app.js` (`app.js:154-157`) with a call to `photoFor(x, "dphoto sm")`.
- [ ] **Step 3: Editor round** [#9] — `PR_SELECTED_ROUND = null` in `$("season").onchange`. In `$("roundFilter").onchange`, `PR_SELECTED_ROUND = Number(round)` if the chosen event is a GP.
- [ ] **Step 4: Bingo** [#10] — wrap the write calls at `app.js:642`, `:650`, `:653` in `try { … } catch {}` (the same pattern as on the reading side).
- [ ] **Step 5: Run** — `node --test tests/` → PASS.
- [ ] **Step 6: Smoke test in the browser** — every tab opens in 2026 and 1988 without console errors; the Power sort buttons (points/average/total) give three different orders; after season 2026→1950→2026 the editor shows the last race.
- [ ] **Step 7: Commit** — `refactor: remove dead code, merge duplicate sorting and photo logic`

---

### Task 7: Cache version [#5]

**Files:** `index.html`, `app.js:1-4`, `providers/f1ApiProvider.js:6`

- [ ] **Step 1:** Add `?v=9` to every local import: `./config.js?v=9`, `./providers/f1ApiProvider.js?v=9`, `./assets.js?v=9`, `./powerRankings.js?v=9`; in the provider `../powerRankings.js?v=9`. Every `?v=8` in `index.html` becomes `?v=9`.
  Note: `app.js` and the provider must resolve to the same `powerRankings.js?v=9` URL; otherwise the module loads twice.
- [ ] **Step 2:** The tests do not import URLs with `?v=9` (Node uses file paths) — `node --test tests/` → PASS.
- [ ] **Step 3:** In the browser's Network tab, check that every module loads once, with `?v=9`.
- [ ] **Step 4:** One line each in the README: "Raise all `?v=N` values together when you deploy." and "Tests: `node --test tests/`".
- [ ] **Step 5: Commit** — `fix: version all module imports to avoid stale cache after deploy`

---

## Afterwards

When this plan is done: the UI/UX and theme work (its own brainstorming and its own plan). Left to that work: one interface language (now a mix of Turkish and English), and whether visitors see the Power editor.
