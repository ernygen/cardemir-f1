// Rules of the what-if line-ups, without the page. A line-up is { teamBarId: [driver, driver] } for one season, null = empty seat.
// Seasons Eren changed are saved; every other season is a draft that follows from the season before.
import { FIRST, LAST } from "./data/teams.js?v=19";
import { SUMMARY } from "./data/summary.js?v=14";
import { TEAMS, realTimeline, teamsIn, readTimeline } from "./timelineRules.js?v=19";

const REAL = realTimeline();
// Who really raced: year -> driver id -> { id, name, nat, team, teamId, starts, rank }
export const RACED = {};
export const DRIVERS = new Map(); // id -> { id, name, nat, years }
for (let y = FIRST; y <= LAST; y++) {
  RACED[y] = new Map();
  for (const d of SUMMARY.seasons[y].drivers) {
    if (!d.starts) continue;
    RACED[y].set(d.id, { id: d.id, name: d.name, nat: d.nat, team: d.team, teamId: d.teamId === "spyker_mf1" ? "mf1" : d.teamId, starts: d.starts, rank: d.ranks.real });
    if (!DRIVERS.has(d.id)) DRIVERS.set(d.id, { id: d.id, name: d.name, nat: d.nat, years: [] });
    DRIVERS.get(d.id).years.push(y);
  }
}

const realRow = (team) => REAL.find((r) => r.bars.some((b) => TEAMS.get(b.id).team === team))?.id;
const inRow = (row, year) => row.bars.find((b) => b.from <= year && year <= b.to);
const isReal = (bar, year) => teamsIn(REAL, year).some((b) => TEAMS.get(b.id).team === TEAMS.get(bar.id).team);

// The team of this timeline that stands for a real team: itself, else what followed it in its row, else a team of the same real lineage
function standIn(rows, team, year) {
  const grid = teamsIn(rows, year);
  const itself = grid.find((b) => TEAMS.get(b.id).team === team);
  if (itself) return itself.id;
  const row = rows.find((r) => r.bars.some((b) => TEAMS.get(b.id).team === team && b.to < year));
  const next = row && inRow(row, year);
  if (next && !isReal(next, year)) return next.id;
  return grid.find((b) => !isReal(b, year) && TEAMS.get(b.id).row === realRow(team))?.id;
}

export const seats = (lineup) => Object.values(lineup).flat().filter(Boolean);

export function draft(rows, year, before) {
  const lineup = Object.fromEntries(teamsIn(rows, year).map((b) => [b.id, []]));
  const wants = Object.fromEntries(Object.keys(lineup).map((id) => [id, []]));
  const had = new Map(Object.entries(before || {}).flatMap(([team, pair]) => pair.filter(Boolean).map((d) => [d, team])));
  for (const d of RACED[year].values()) {
    const old = had.get(d.id), last = RACED[year - 1]?.get(d.id);
    const row = old && rows.find((r) => r.bars.some((b) => b.id === old));
    const stay = row && inRow(row, year)?.id;
    const moved = !last || realRow(last.teamId) !== realRow(d.teamId);
    const there = standIn(rows, d.teamId, year);
    const team = moved ? there || stay : stay || there;
    if (team) wants[team].push({ ...d, had: Boolean(old), left: moved && !there });
  }
  for (const [team, list] of Object.entries(wants)) {
    const most = Math.max(0, ...list.map((d) => d.starts));
    const regular = (d) => d.starts * 2 >= most; // stand-ins for a few races come last, then those who left for a team that is not here
    list.sort((a, b) => regular(b) - regular(a) || a.left - b.left || b.had - a.had || a.rank - b.rank);
    lineup[team] = [list[0]?.id ?? null, list[1]?.id ?? null];
  }
  // Empty seats: the best drivers left without one, a first driver for every team before a second. They stay the year after like all others
  const seated = new Set(seats(lineup)), races = Math.max(...[...RACED[year].values()].map((d) => d.starts));
  const full = (d) => d.starts * 2 >= races;
  const free = [...RACED[year].values()].filter((d) => !seated.has(d.id)).sort((a, b) => full(b) - full(a) || a.rank - b.rank);
  const open = Object.values(lineup).flatMap((pair) => [0, 1].filter((i) => !pair[i]).map((i) => ({ pair, i }))).sort((a, b) => a.i - b.i);
  for (const { pair, i } of open) pair[i] = free.shift()?.id ?? null;
  return lineup;
}

// Every season: the saved one where there is one, else the draft
export function allLineups(rows, saved) {
  const out = {};
  for (let y = FIRST; y <= LAST; y++) {
    out[y] = saved[y] ? Object.fromEntries(teamsIn(rows, y).map((b) => [b.id, saved[y][b.id] || [null, null]])) : draft(rows, y, out[y - 1]);
  }
  return out;
}

// The seasons turned around: driver id -> [{ team, from, to }], a new entry for every change of team or year out. Longest career first within a debut year
export function careers(all) {
  const out = new Map();
  for (const [y, lineup] of Object.entries(all)) for (const [team, pair] of Object.entries(lineup)) for (const d of pair) {
    if (!d) continue;
    if (!out.has(d)) out.set(d, []);
    const last = out.get(d).at(-1);
    if (last?.team === team && last.to === y - 1) last.to = +y;
    else out.get(d).push({ team, from: +y, to: +y });
  }
  return new Map([...out].sort(([, a], [, b]) => a[0].from - b[0].from || seasons(b) - seasons(a)));
}
export const seasons = (stints) => stints.reduce((n, s) => n + s.to - s.from + 1, 0);

// A driver into a seat; one who has another seat swaps places with whoever is here
export function place(lineup, team, seat, driver) {
  const here = lineup[team][seat];
  return Object.fromEntries(Object.entries(lineup).map(([t, pair]) => [t, pair.map((d, i) => (t === team && i === seat ? driver : d === driver ? here : d))]));
}
export const release = (lineup, driver) => Object.fromEntries(Object.entries(lineup).map(([t, pair]) => [t, pair.map((d) => (d === driver ? null : d))]));

// Saved line-ups from a file or the browser: null unless every part is right
export function checkLineups(saved) {
  if (typeof saved !== "object" || !saved || Array.isArray(saved)) return null;
  const out = {};
  for (const [year, lineup] of Object.entries(saved)) {
    if (!RACED[year] || typeof lineup !== "object" || !lineup) return null;
    const seen = new Set();
    out[year] = {};
    for (const [team, pair] of Object.entries(lineup)) {
      if (!TEAMS.has(team) || !Array.isArray(pair) || pair.length !== 2) return null;
      for (const d of pair) {
        if (d === null) continue;
        if (!DRIVERS.has(d) || seen.has(d)) return null;
        seen.add(d);
      }
      out[year][team] = [...pair];
    }
  }
  return out;
}
// A file of this page has both; one of the timeline page has no line-ups: saved is undefined
export function readAll(text) {
  const rows = readTimeline(text);
  if (!rows) return null;
  const { lineups } = JSON.parse(text);
  if (lineups === undefined) return { rows };
  const saved = checkLineups(lineups);
  return saved && { rows, saved };
}
