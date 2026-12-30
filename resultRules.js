// Rules of the what-if results, without the page: how fast every car and driver is, and the races that follow from it.
// Everything is worked out again from { cars, engines, seed, races } of a season (order: how cars were saved before), so only Eren's own changes are saved.
import { FIRST, LAST } from "./data/teams.js?v=19";
import { SUMMARY } from "./data/summary.js?v=14";
import { CALENDARS } from "./data/calendars.js?v=1";
import { ENGINES, HISTORY, RATINGS, REAL_ENGINES, WEIGHT } from "./data/engines.js?v=1";
import { TEAMS, realTimeline, teamsIn } from "./timelineRules.js?v=19";
import { DRIVERS, RACED } from "./lineupRules.js?v=22";
import { pointsFor } from "./scoring.js?v=14";

const REAL = realTimeline();
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);

// --- Drivers: how good they were against their real team mates, season by season ---
// Every pair of team mates says "a is this much better than b"; the pairs link all drivers, so one scale fits everyone.
const NEAR = 2.5, PULL = 0.06; // how much a driver stays the same from year to year, and how much everyone is pulled to the middle
const skill = new Map(); // "id year" -> number, 0 = an average driver
{
  const nodes = new Map();
  for (let y = FIRST - 6; y <= LAST; y++) for (const d of SUMMARY.seasons[y].drivers) if (d.starts) nodes.set(`${d.id} ${y}`, { v: 0, d, y, links: [] });
  for (const n of nodes.values()) {
    for (const [mate, , q1, q2, r1, r2] of n.d.mates) {
      const other = nodes.get(`${mate} ${n.y}`), count = q1 + q2 + r1 + r2;
      if (other && count) n.links.push([other, Math.log((q1 + r1 + 1.5) / (q2 + r2 + 1.5)), count / (count + 10)]);
    }
    for (let k = 1; k <= 4; k++) { // the season before, also after a year out
      const before = nodes.get(`${n.d.id} ${n.y - k}`);
      if (before) { n.links.push([before, 0, NEAR / k]); before.links.push([n, 0, NEAR / k]); break; }
    }
  }
  for (let i = 0; i < 400; i++) for (const n of nodes.values()) {
    let sum = 0, weight = PULL;
    for (const [o, gap, w] of n.links) { sum += w * (o.v + gap); weight += w; }
    n.v = sum / weight;
  }
  for (const [k, n] of nodes) skill.set(k, n.v);
}
export function driverSkill(id, year) { // a season they did not race: the nearest one they did
  const y = DRIVERS.get(id).years.reduce((a, b) => (Math.abs(b - year) < Math.abs(a - year) ? b : a));
  return skill.get(`${id} ${y}`) ?? 0;
}

// --- Cars: every real car of the season goes to a team of this timeline ---
// Real teams of a season, best car first: { team, value 0..1 }
const realCars = {};
for (const y of YEARS) {
  const points = {}, rank = {};
  for (const d of SUMMARY.seasons[y].drivers) {
    const team = d.teamId === "spyker_mf1" ? "mf1" : d.teamId;
    points[team] = (points[team] || 0) + d.points.real;
  }
  for (const t of SUMMARY.seasons[y].teams) rank[t.id] = t.ranks.real;
  const teams = teamsIn(REAL, y).map((b) => TEAMS.get(b.id).team).sort((a, b) => (points[b] || 0) - (points[a] || 0) || (rank[a] || 99) - (rank[b] || 99));
  const top = points[teams[0]];
  realCars[y] = teams.map((team, i) => ({ team, value: 0.6 * Math.sqrt((points[team] || 0) / top) + 0.4 * (1 - i / (teams.length - 1)) }));
}
export const carsOf = (year) => realCars[year].map((c) => c.team);
const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
// "1996 renault, 2000 bmw" in 1998 -> renault
const since = (text, year) => text?.split(", ").map((t) => t.split(" ")).findLast(([y]) => +y <= year)?.[1];
export const realEngine = (team, year) => since(REAL_ENGINES[team], year);
const ratings = Object.fromEntries(Object.entries(RATINGS).map(([y, text]) => [y, Object.fromEntries(text.split(", ").map((t) => { const [id, n] = t.split(" "); return [id, +n]; }))]));
// 100 = the best engine of the season; undefined: it did not race that year
export const engineRating = (engine, year) => ratings[year][engine];
// The power of a car, 0..1: a real one, or the average of two. None: the slowest of the season.
// The results behind it already have the car's own engine in them, so another engine counts only by how much better or worse it is
export function power(year, cars, engine) {
  const own = cars.length ? cars : [realCars[year].at(-1).team], value = average(realCars[year].filter((c) => own.includes(c.team)).map((c) => c.value));
  const rating = engineRating(engine, year);
  if (rating === undefined) return value;
  const gap = rating - average(own.map((c) => engineRating(realEngine(c, year), year)));
  return Math.min(1, Math.max(0, value + WEIGHT(year) * gap / 100));
}
// The engine of a team: with its own real car the real one, else the one of its history, else the one of its car
function engineOf(id, year, cars) {
  const { team } = TEAMS.get(id), real = realEngine(cars[0] ?? realCars[year].at(-1).team, year);
  return cars.length === 1 && cars[0] === team ? real : since(HISTORY[team ?? id], year) ?? real;
}
const lineage = (team) => REAL.find((r) => r.bars.some((b) => TEAMS.get(b.id).team === team))?.id;

// Eren: these count as the same team, so the car goes there first when the real one is not here
const SAME = { lotus_racing: "lotus_f1", mercedes: "brawn" };

// Eren: BMW stands for Mercedes and Jaguar for Red Bull, also when another team has that car too;
// Aston Martin Red Bull has the average of both, when Red Bull itself is not here
const GIVEN = { bmw_sauber: ["mercedes"], jaguar: ["red_bull"], aston_martin: ["red_bull", "aston_martin"] };
// and so has the Red Bull he named Red Bull Sauber, with the real Sauber under its name of that year
const SAUBER = ["sauber", "bmw_sauber", "alfa"];
const given = (bar, real) => (TEAMS.get(bar.id).team === "red_bull" && /sauber/i.test(bar.name) ? ["red_bull", real.find((t) => SAUBER.includes(t))] : GIVEN[TEAMS.get(bar.id).team]);

// Both regular drivers of a real team that is not here, together in one team: that team has the car
function pairHome(team, year, lineup) {
  const pair = [...RACED[year].values()].filter((d) => d.teamId === team).sort((a, b) => b.starts - a.starts).slice(0, 2);
  return pair.length === 2 ? Object.keys(lineup).find((t) => pair.every((d) => lineup[t].includes(d.id))) : undefined;
}

// The draft: [{ id, cars, engine, power }] best first. cars = the real teams whose car it is, two = their average. before = the order a year ago,
// went = real team -> the team here that its drivers took the car to; it stays there until a pair takes it somewhere else
export function draftCars(rows, year, lineup, before = [], went = new Map()) {
  const grid = teamsIn(rows, year), has = new Map();
  const left = [], real = carsOf(year), here = (team) => grid.some((b) => TEAMS.get(b.id).team === team);
  for (const b of grid) {
    const cars = given(b, real);
    if (cars?.every((c) => real.includes(c)) && (cars.length === 1 || TEAMS.get(b.id).team === cars[0] || !here(cars[0]))) has.set(b.id, cars);
  }
  for (const team of real) { // best car first, so a team with a claim to two has the better one
    let options = grid.filter((b) => TEAMS.get(b.id).team === team);
    if (!options.length) { // the team is not here
      const home = pairHome(team, year, lineup);
      if (home) went.set(team, home);
      const row = rows.find((r) => r.bars.some((b) => TEAMS.get(b.id).team === team && b.to < year));
      options = [
        ...grid.filter((b) => SAME[team] && TEAMS.get(b.id).team === SAME[team]),
        ...grid.filter((b) => b.id === went.get(team)),
        ...grid.filter((b) => row?.bars.includes(b)), // what the team became here
        ...grid.filter((b) => TEAMS.get(b.id).row === lineage(team)), // the same team in reality, under another name
      ];
    }
    const taker = options.find((b) => !has.has(b.id));
    if (taker) has.set(taker.id, [team]);
    else if (![...has.values()].flat().includes(team)) left.push(team);
  }
  const was = (id) => { const i = before.indexOf(id); return i < 0 ? 99 : i; };
  for (const b of grid.filter((b) => !has.has(b.id)).sort((a, b) => was(a.id) - was(b.id))) has.set(b.id, left.splice(0, 1));
  return ranked(year, [...has].map(([id, cars]) => ({ id, cars })));
}
const ranked = (year, cars) => cars.map((c) => { const engine = c.engine ?? engineOf(c.id, year, c.cars); return { ...c, engine, power: power(year, c.cars, engine) }; }).sort((a, b) => b.power - a.power);
export function carOrders(rows, lineups, saved) {
  const out = {}, went = new Map();
  let before = [];
  for (const y of YEARS) {
    let cars = draftCars(rows, y, lineups[y], before, went);
    const { order, cars: own = {}, engines = {} } = saved[y] || {};
    if (order && order.length === cars.length && cars.every((c) => order.includes(c.id))) cars = cars.map((c, i) => ({ id: order[i], cars: c.cars }));
    out[y] = ranked(y, cars.map((c) => ({ id: c.id, cars: own[c.id] ?? c.cars, engine: engines[c.id] })));
    before = out[y].map((c) => c.id);
  }
  return out;
}

// --- Races ---
const CAR = 3.6, DRIVER = 0.62, RACE = 0.62, TEAM = 0.3;
// The same season, race and driver always draw the same luck: another line-up or order changes only what it should
function luck(...key) {
  let h = 2166136261;
  for (const c of key.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const bell = (...key) => { let s = 0; for (let i = 0; i < 6; i++) s += luck(i, ...key); return (s - 3) * Math.SQRT2; };

function race(year, key, cars, lineup, seed, retire) {
  const field = cars.flatMap(({ id: team, power: car }) => lineup[team].filter(Boolean).map((id) => ({
    id,
    pace: CAR * car + DRIVER * driverSkill(id, year) + RACE * bell(year, seed, key, id) + TEAM * bell(year, seed, key, team),
    out: luck("out", year, seed, key, id) < retire * (1.3 - 0.6 * car),
    stopped: luck("lap", year, seed, key, id),
  })));
  return {
    order: field.filter((d) => !d.out).sort((a, b) => b.pace - a.pace).map((d) => d.id),
    out: field.filter((d) => d.out).sort((a, b) => b.stopped - a.stopped).map((d) => d.id),
  };
}
const sameDrivers = (a, b) => a.length === b.length && new Set(a).size === a.length && a.every((d) => b.includes(d));

export function runSeason(year, cars, lineup, own = {}) {
  const { races, out } = CALENDARS[year], seed = own.seed || 0, grid = cars.flatMap((c) => lineup[c.id].filter(Boolean));
  const drivers = new Map(cars.flatMap((c) => lineup[c.id].filter(Boolean).map((id) => [id, { id, team: c.id, points: 0, wins: 0, podiums: 0, places: Array(grid.length).fill(0), results: [] }])));
  const done = races.map(([name, country, sprint], i) => {
    const fixed = own.races?.[i + 1], mine = Boolean(fixed && sameDrivers([...fixed.order, ...fixed.out], grid));
    const r = { round: i + 1, name, country, mine, ...(mine ? fixed : race(year, i + 1, cars, lineup, seed, out)) };
    r.order.forEach((id, p) => {
      const d = drivers.get(id);
      d.points += pointsFor(year)[p] || 0;
      d.places[p]++;
      if (p === 0) d.wins++;
      if (p < 3) d.podiums++;
      d.results[i] = p + 1;
    });
    if (year >= 2019 && year <= 2024) { // the point for the fastest lap, for one of the first ten
      const lap = r.order.slice(0, 10).sort((a, b) => luck("lap", year, seed, i, b) - luck("lap", year, seed, i, a))[0];
      if (lap) drivers.get(lap).points++;
      r.fastest = lap;
    }
    if (sprint) {
      r.sprint = race(year, `${i + 1}S`, cars, lineup, seed, out / 3).order;
      r.sprint.forEach((id, p) => { drivers.get(id).points += pointsFor(year, true)[p] || 0; });
    }
    return r;
  });
  const better = (a, b) => b.points - a.points || (a.places.map((n, i) => b.places[i] - n).find(Boolean) ?? 0);
  const teams = cars.map((c) => {
    const pair = lineup[c.id].filter(Boolean).map((id) => drivers.get(id)), sum = (k) => pair.reduce((n, d) => n + d[k], 0);
    return { ...c, points: sum("points"), wins: sum("wins"), podiums: sum("podiums"), places: Array.from({ length: grid.length }, (_, i) => pair.reduce((n, d) => n + d.places[i], 0)) };
  });
  return { year, races: done, drivers: [...drivers.values()].sort(better), teams: teams.sort(better) };
}

export function allSeasons(rows, lineups, saved) {
  const orders = carOrders(rows, lineups, saved);
  return Object.fromEntries(YEARS.map((y) => [y, runSeason(y, orders[y], lineups[y], saved[y])]));
}

// Totals of all seasons, most titles first
export function allTime(seasons) {
  const sum = (kind) => {
    const all = new Map();
    for (const s of Object.values(seasons)) s[kind].forEach((x, i) => {
      if (!all.has(x.id)) all.set(x.id, { id: x.id, titles: 0, wins: 0, podiums: 0, points: 0, seasons: 0 });
      const t = all.get(x.id);
      t.titles += i === 0 ? 1 : 0;
      for (const k of ["wins", "podiums", "points"]) t[k] += x[k];
      t.seasons++;
    });
    return [...all.values()].sort((a, b) => b.titles - a.titles || b.wins - a.wins || b.podiums - a.podiums || b.points - a.points);
  };
  return { drivers: sum("drivers"), teams: sum("teams") };
}

// Two drivers of a race change places, also with one who retired
export function swap(race, a, b) {
  const turn = (list) => list.map((d) => (d === a ? b : d === b ? a : d));
  return { order: turn(race.order), out: turn(race.out) };
}

// Saved results from a file or the browser: null unless every part is right. Lists of drivers and teams are checked against the grid when used
export function checkResults(saved) {
  const object = (v) => typeof v === "object" && v && !Array.isArray(v), ids = (v, known) => Array.isArray(v) && v.every((x) => known.has(x));
  if (!object(saved)) return null;
  const out = {};
  for (const [year, s] of Object.entries(saved)) {
    if (!CALENDARS[year] || !object(s)) return null;
    const own = out[year] = {};
    if (s.seed !== undefined) { if (!Number.isInteger(s.seed) || s.seed < 0) return null; own.seed = s.seed; }
    if (s.order !== undefined) { if (!ids(s.order, TEAMS)) return null; own.order = [...s.order]; }
    if (s.cars !== undefined) {
      const known = new Set(carsOf(year));
      if (!object(s.cars) || !Object.entries(s.cars).every(([id, c]) => TEAMS.has(id) && ids(c, known) && c.length < 3)) return null;
      own.cars = Object.fromEntries(Object.entries(s.cars).map(([id, c]) => [id, [...c]]));
    }
    if (s.engines !== undefined) {
      if (!object(s.engines) || !Object.entries(s.engines).every(([id, e]) => TEAMS.has(id) && Object.hasOwn(ENGINES, e))) return null;
      own.engines = { ...s.engines };
    }
    if (s.races !== undefined) {
      if (!object(s.races)) return null;
      own.races = {};
      for (const [round, r] of Object.entries(s.races)) {
        if (!CALENDARS[year].races[round - 1] || !object(r) || !ids(r.order, DRIVERS) || !ids(r.out, DRIVERS)) return null;
        own.races[round] = { order: [...r.order], out: [...r.out] };
      }
    }
  }
  return out;
}
