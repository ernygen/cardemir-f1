// One driver's season: rank in every championship, race-by-race, head-to-head with teammates.
import { computeTable } from "./providers/f1ApiProvider.js?v=13";

const METRICS = { real: {}, pg: {}, pgnn: {}, pgc: {}, pgns: { metric: "pgc", split: false }, ters: {}, power: {} };

export function driverProfile(data, id) {
  const ranks = {};
  for (const [k, o] of Object.entries(METRICS)) {
    const i = computeTable(data, { metric: o.metric || k, split: o.split ?? true }).findIndex((x) => x.id === id);
    ranks[k] = i >= 0 ? i + 1 : null; // null: no entry (e.g. Power outside seasons with rankings)
  }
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
