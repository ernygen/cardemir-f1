// One driver's or one team's season: rank in every championship, race by race, head-to-head with teammates.
import { computeTable } from "./providers/f1ApiProvider.js?v=14";

const METRICS = { real: {}, pg: {}, pgnn: {}, pgc: {}, pgns: { metric: "pgc", split: false }, ters: {}, power: {} };

function ranksOf(data, id, who) {
  return Object.fromEntries(Object.entries(METRICS).map(([k, o]) => {
    const i = computeTable(data, { who, metric: o.metric || k, split: o.split ?? true }).findIndex((x) => x.id === id);
    return [k, i >= 0 ? i + 1 : null]; // null: no entry (e.g. Power outside seasons with rankings)
  }));
}

export function driverProfile(data, id) {
  const ranks = ranksOf(data, id, "drivers");
  const races = [];
  const mates = new Map();
  for (const ev of data.events) {
    const me = ev.drivers.find((d) => d.id === id);
    if (!me) continue;
    races.push({ key: ev.key, name: ev.name, grid: me.gridRaw, finish: me.finish, gain: me.gain, status: me.status });
    if (ev.sprint) continue;
    for (const m of ev.drivers.filter((d) => d.teamId === me.teamId && d.id !== id)) {
      const h = mates.get(m.id) || { mate: { id: m.id, name: m.name }, quali: [0, 0], race: [0, 0], races: 0 };
      h.races++;
      const qa = ev.qualiPos?.get(id), qb = ev.qualiPos?.get(m.id);
      if (qa && qb) h.quali[qa < qb ? 0 : 1]++;
      if (me.classified && m.classified) h.race[me.finish < m.finish ? 0 : 1]++;
      mates.set(m.id, h);
    }
  }
  return { ranks, races, h2h: [...mates.values()].sort((a, b) => b.races - a.races) };
}

// drivers: only their races for this team; races: every event with the team's cars and the points they scored
export function teamProfile(data, id) {
  const drivers = new Map();
  const races = [];
  for (const ev of data.events) {
    const cars = ev.drivers.filter((d) => d.teamId === id);
    if (!cars.length) continue;
    races.push({ key: ev.key, name: ev.name, cars, points: cars.reduce((a, d) => a + d.realPoints, 0) });
    for (const d of cars) {
      if (!drivers.has(d.id)) drivers.set(d.id, { ...d, points: 0, starts: 0, wins: 0, best: null });
      const x = drivers.get(d.id);
      x.points += d.realPoints;
      if (ev.sprint) continue;
      x.starts++;
      if (d.finish === 1) x.wins++;
      if (d.classified && (x.best === null || d.finish < x.best)) x.best = d.finish;
    }
  }
  const ranks = ranksOf(data, id, "teams");
  if (data.official?.teams?.size === 0) ranks.real = null; // no constructors' championship before 1958
  return { ranks, races, drivers: [...drivers.values()].sort((a, b) => b.points - a.points || b.starts - a.starts) };
}
