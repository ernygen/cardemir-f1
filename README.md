<p align="center">
  <img src="logo.png" alt="Cardemir" width="120">
</p>

<h1 align="center">Cardemir F1 🏁</h1>

<p align="center">
  Formula 1 seasons, re-scored. Real results from 1991 to today, plus championships F1 never ran.<br>
  <a href="https://ernygen.github.io/cardemir-f1/"><b>ernygen.github.io/cardemir-f1</b></a>
</p>

<p align="center">
  <img alt="Seasons" src="https://img.shields.io/badge/seasons-1991%E2%80%932026-8fd3c7?style=flat-square">
  <img alt="Data" src="https://img.shields.io/badge/data-Jolpica%20F1%20API-e10600?style=flat-square">
</p>

---

## What if the title went to whoever gained the most places?

Every championship below is built from the same race results; only the scoring changes.

| Championship | How it's scored |
|---|---|
| **Drivers' / Constructors'** | The real points. While a season runs: title / P2 / P3 battles, and hover a position to see who can still finish there |
| **Position Gain (PG)** | Grid − finish, added up over the season. **PGNN** counts losses as 0 |
| **Position Gaining (PGC)** | The best gainers of each race score that year's F1 points (25-18-15… since 2010); ties split the points |
| **Position Gaining No Split (PGNS)** | Same, but straight positional points, no splitting |
| **Reverse** | Classified finishers scored back to front (last gets the winner's points of that year), DNFs score nothing |
| **Power Rankings** | 25-1 by the order of F1's Aramco Power Rankings for each Grand Prix |
| **Qualifying** | That year's F1 points by qualifying position; "wins" are poles |

PG, PGNN, PGC and PGNS share one **Position Gain** tab with four cards at the top. Every championship page starts with what it is, how you score, and an example from a real race.

## Features

- **Scoring selector:** re-score any season with the 2010+, 2003–09 or 1991–2002 points, without sprints, or as a qualifying championship. (Under 1991 points, Massa wins 2008.)
- **Points chart:** the top 5 of every championship, race by race.
- **Driver profiles:** click any name to see their rank in every championship, every race, the qualifying/race head-to-head with every teammate since 1991, and their whole career.
- **Team pages:** click any team for its car, drivers, every race and every season since 1991.
- **Everything is linked:** drivers, teams, races and seasons, with flags and logos.
- **History:** champions of every season since 1950, who won where, and who would have been champion under each system for every season since 1991.
- **Records:** all-time bests since 1991, such as the biggest single-race gain, a win from furthest back, and the most PGC and Reverse titles.
- **Tracks and Results:** the calendar as track cards, a page for every race, and one big table with every start and finish.
- **Next race countdown:** shown while the season still has races to run.
- **Shareable links:** the season, tab, round, driver, team and scoring are all in the URL, e.g. [`#s=2021&t=drivers&sc=s2003`](https://ernygen.github.io/cardemir-f1/#s=2021&t=drivers&sc=s2003).
- **Works on phones:** the menu folds, and tables drop their less important columns.

## Data & credits

Results from the [Jolpica F1 API](https://api.jolpi.ca/ergast/f1/) (past seasons are saved in the repo, the current one is live). Logos, cars and driver photos © Formula One; older photos and logos from Wikipedia; team colours from OpenF1.

## Scoring notes

- Pit-lane starters count from the back of the grid when working out gains.
- PGC, PGNS, Reverse and Qualifying use the real points of their year: 25-18-15… since 2010, 10-8-6… in 2003–09, 10-6-4… in 1991–2002, 9-6-4… before. Sprints score 8-7-…-1 (3-2-1 in 2021).
- Lapped cars (`+N Laps`) count as classified in old seasons.
- The historic scales score Grands Prix only. The 2010+ scale doesn't double 2014 Abu Dhabi.

---

<p align="center">
  Built together with <b>OpenCode (Muse Spark)</b>, from Eren's Excel concept (<code>F126.xlsx</code>, concept only, no data taken from it) to a live F1 site. 🤖
</p>
