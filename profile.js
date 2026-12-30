// One driver's or one team's season: rank in every championship, race by race, head-to-head with teammates.
import { computeTable, scoreIn } from "./providers/f1ApiProvider.js?v=14";
import { rescore, hasChampionship } from "./scoring.js?v=14";

const METRICS = { real: {}, quali: { scoring: "quali" }, nosprint: { scoring: "nosprint" }, pg: {}, pgnn: {}, pgc: {}, pgns: { metric: "pgc", split: false }, reverse: {}, power: {} };

function ranksOf(data, id, who) {
  return Object.fromEntries(Object.entries(METRICS).map(([k, o]) => {
    if (o.scoring && !hasChampionship(data, k)) return [k, null];
    const i = computeTable(rescore(data, o.scoring), { who, metric: o.scoring ? "real" : o.metric || k, split: o.split ?? true }).findIndex((x) => x.id === id);
    return [k, i >= 0 ? i + 1 : null]; // null: no entry (e.g. Power outside seasons with rankings)
  }));
}

// How a driver got the total: finished events with places gained and lost, and the event with the best score (the first one if equal)
export function gainStats(data, id, metric = "pg", split = true) {
  let up = 0, down = 0, best = null;
  for (const ev of data.events) {
    const d = ev.drivers.find((x) => x.id === id);
    if (!d?.classified) continue;
    if (d.gain > 0) up++;
    if (d.gain < 0) down++;
    const value = scoreIn(ev, d, metric, split);
    if (!best || value > best.value) best = { ev, value };
  }
  return { up, down, best };
}

// Everyone who drove for the same team in the same Grand Prix: who was ahead in qualifying and in the race
export function headToHead(data, id) {
  const mates = new Map();
  for (const ev of data.events) {
    const me = ev.drivers.find((d) => d.id === id);
    if (!me || ev.sprint) continue;
    for (const m of ev.drivers.filter((d) => d.teamId === me.teamId && d.id !== id)) {
      const h = mates.get(m.id) || { mate: { id: m.id, name: m.name }, quali: [0, 0], race: [0, 0], races: 0 };
      h.races++;
      const qa = ev.qualiPos?.get(id), qb = ev.qualiPos?.get(m.id);
      if (qa && qb) h.quali[qa < qb ? 0 : 1]++;
      if (me.placed && m.placed) h.race[me.finish < m.finish ? 0 : 1]++;
      mates.set(m.id, h);
    }
  }
  return [...mates.values()].sort((a, b) => b.races - a.races);
}

export function driverProfile(data, id) {
  const races = data.events.flatMap((ev) => {
    const me = [...ev.drivers, ...(ev.absent || [])].find((d) => d.id === id);
    return me ? [{ key: ev.key, name: ev.name, grid: me.gridRaw, finish: me.finish, gain: me.gain, status: me.status, label: me.label, placed: me.placed }] : [];
  });
  const number = data.events.findLast((ev) => ev.drivers.some((d) => d.id === id))?.drivers.find((d) => d.id === id).number ?? null;
  return { number, ranks: ranksOf(data, id, "drivers"), races, h2h: headToHead(data, id) };
}

// All teammates of a career, latest first. seasons: [{ year, h2h }]
export function careerMates(seasons) {
  const out = new Map();
  for (const { year, h2h } of [...seasons].sort((a, b) => b.year - a.year)) for (const h of h2h) {
    const m = out.get(h.mate.id) || { mate: h.mate, years: [], races: 0, quali: [0, 0], race: [0, 0] };
    m.years.unshift(Number(year));
    m.races += h.races;
    for (const k of ["quali", "race"]) m[k] = m[k].map((v, i) => v + h[k][i]);
    out.set(h.mate.id, m);
  }
  return [...out.values()].sort((a, b) => b.years.at(-1) - a.years.at(-1) || b.races - a.races);
}

// [2003, 2005, 2006] -> "2003, 2005–2006"
export function yearRanges(years) {
  const runs = [];
  for (const y of years) runs.at(-1)?.[1] === y - 1 ? (runs.at(-1)[1] = y) : runs.push([y, y]);
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", ");
}

// drivers: only their races for this team; races: every event with the team's cars and the points they scored
export function teamProfile(data, id) {
  const drivers = new Map();
  const races = [];
  for (const ev of data.events) {
    const cars = ev.drivers.filter((d) => d.teamId === id);
    const out = (ev.absent || []).filter((d) => d.teamId === id);
    if (!cars.length && !out.length) continue;
    races.push({ key: ev.key, name: ev.name, cars: [...cars, ...out], points: cars.reduce((a, d) => a + d.realPoints, 0) });
    for (const d of cars) {
      if (!drivers.has(d.id)) drivers.set(d.id, { ...d, points: 0, starts: 0, wins: 0, best: null });
      const x = drivers.get(d.id);
      x.points += d.realPoints;
      if (ev.sprint) continue;
      x.starts++;
      if (d.finish === 1) x.wins++;
      if (d.placed && (x.best === null || d.finish < x.best)) x.best = d.finish;
    }
  }
  const ranks = ranksOf(data, id, "teams");
  if (data.official?.teams?.size === 0) ranks.real = null; // no constructors' championship before 1958
  return { ranks, races, drivers: [...drivers.values()].sort((a, b) => b.points - a.points || b.starts - a.starts) };
}
