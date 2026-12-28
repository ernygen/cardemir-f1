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
