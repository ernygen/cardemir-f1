# What-if timeline: design and plan

Approved by Eren on 2026-12-28 ("Evet, başla").

**Why:** Eren rewrites F1 history. First the teams (this page), later driver line-ups and season results on that grid.

**What:** `timeline.html`, a page of its own on the Cardemir F1 site, English, not in the menu until Eren asks. Seasons 1996 to 2026, one row per team lineage, filled with real history.

- Drag either end of a bar, or pick the years, to make a team live longer or shorter. Remove a team, undo, go back to real history.
- Teams that never raced wait in a list below with what happened and a source. "Let them race" puts them on the timeline.
- Teams per season above the timeline; red above 13 (26 cars).
- Kept in the browser, saved to and opened from a file. That file is the input of the next phase.

**Approaches for teams that took over another:** (A, chosen) one row per lineage: a longer team takes the seasons of the next one, and either can move to its own row. (B) all teams independent: freer, but history stops fitting together.

**Calls made while building**
- A shortened team leaves a gap; the next team does not move by itself.
- A team that is swallowed whole or removed goes to the list below and can come back: to its old row if those years are free, else to a new row.
- Spyker MF1 (the last races of 2006) is part of Midland 2006: the timeline works in whole seasons.
- Added on Eren's request (28 December): a team moves to another row only where its years are free, else it gets a row of its own at that place. Whole rows move up and down.
- Added on Eren's request (28 December): a team can have another name; it is then shown in place of the logo.
- Logos drawn by Kalem from the sources in `images/drivers/credits.html`; without a readable logo the name is shown.
- No own teams, drivers or results in this phase.

**Files:** `data/teams.js` (teams, real rows, never raced), `timelineRules.js` (pure edits and file check), `timeline.js` + `timeline.html` + `timeline.css` (page), `tests/timeline.test.mjs`.

**Tests:** real rows equal the saved results of every season; longer, shorter, swallow, move, bring back; bad files are refused.

## Addition: teams needed, and the line-ups page (2026-12-28)

- The counter above the timeline shows "your teams / teams needed". Needed = how many teams really raced that season. Red: too few, or more than 13.
- `lineups.html` gives every team of the timeline two seats per season. Rules in `lineupRules.js`, tests in `tests/lineups.test.mjs`.
- A season Eren changed is saved whole. Every other season is a draft made from the season before: a driver whose team lives on stays, a real move is followed when the new team (or the one that stands for it) exists here, a driver who did not race that year is left out. Seats still empty go to the best drivers without a team that season (Eren said yes to this on 2026-12-28); a seat Eren emptied himself stays empty.
- Storage: `cardemir-f1-lineups` next to the timeline's own key. The saved file has the timeline and only the seasons Eren changed, so drafts stay drafts; a file with only a timeline keeps the line-ups there are.
- Next: season results.

## Addition: logos for names Eren gave (2026-12-28)

- `NAMED_LOGOS` in `data/teams.js`: name -> file in `images/teams-named/`. The logo goes with the name, so another new name shows as text.
- Made by Kalem. Ford and BMW are real logos, the other five are combinations made for this site (sources in `images/drivers/credits.html`).

## Addition: drivers page (2026-12-28)

- `drivers.html`: the line-ups turned around, a row per driver with a bar per team (`careers` in `lineupRules.js`). Sorted by first season, then by length. Read only: a bar opens that season in the line-ups (`lineups.html#2012`).
- It reads the two saved keys of the other pages and follows them while they are open.
