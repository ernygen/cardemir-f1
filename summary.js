// Cross-season summary: champions under every system, per-driver season rows, records.
// Built in Node by scripts/build-summary.mjs into data/summary.js, so the browser never loads every season.
import { computeTable } from "./providers/f1ApiProvider.js?v=14";
import { headToHead } from "./profile.js?v=14";

const METRICS = { real: {}, pg: {}, pgnn: {}, pgc: {}, pgns: { metric: "pgc", split: false }, reverse: {} };

export function seasonSummary(data) {
  const gps = data.events.filter((e) => !e.sprint);
  const bestFinish = new Map();
  const starts = new Map();
  const podiums = new Map(); // by driver id and by team id
  for (const ev of gps) for (const d of ev.drivers) {
    starts.set(d.id, (starts.get(d.id) || 0) + 1);
    if (d.finish) bestFinish.set(d.id, Math.min(bestFinish.get(d.id) ?? Infinity, d.finish));
    if (d.finish && d.finish <= 3) for (const id of ["d:" + d.id, "t:" + d.teamId]) podiums.set(id, (podiums.get(id) || 0) + 1);
  }
  const tables = {};
  for (const [k, o] of Object.entries(METRICS)) tables[k] = computeTable(data, { metric: o.metric || k, split: o.split ?? true });
  const wins = new Map(tables.real.map((x) => [x.id, x.wins]));

  // Tie-break: value, then race wins, then best single finish; still equal → tied
  const champion = (table) => {
    if (!table.length) return null;
    const key = (x) => [x.value, wins.get(x.id) || 0, -(bestFinish.get(x.id) ?? Infinity)];
    const same = (a, b) => key(a).every((v, i) => v === key(b)[i]);
    const top = table.reduce((best, x) => {
      const [a, b] = [key(x), key(best)];
      const i = a.findIndex((v, j) => v !== b[j]);
      return i >= 0 && a[i] > b[i] ? x : best;
    });
    const others = table.filter((x) => x !== top && same(x, top)).map((x) => x.name);
    return { id: top.id, code: top.code, name: top.name, teamId: top.teamId, value: top.value, tied: others.length > 0, others };
  };
  const champions = Object.fromEntries(Object.keys(METRICS).map((k) => [k, champion(tables[k])]));

  const drivers = tables.real.map((x) => {
    const ranks = {}, points = {};
    for (const k of Object.keys(METRICS)) {
      const i = tables[k].findIndex((y) => y.id === x.id);
      ranks[k] = i >= 0 ? i + 1 : null;
      points[k] = i >= 0 ? tables[k][i].value : null;
    }
    return { id: x.id, code: x.code, name: x.name, nat: x.nat, team: x.team, teamId: x.teamId, ranks, points, wins: x.wins, podiums: podiums.get("d:" + x.id) || 0, starts: starts.get(x.id) || 0,
      mates: headToHead(data, x.id).map((h) => [h.mate.id, h.races, ...h.quali, ...h.race]) };
  });

  // Teams: the real championship plus their place in our own ones
  const teamTables = Object.fromEntries(["real", "pgc", "reverse"].map((k) => [k, computeTable(data, { who: "teams", metric: k })]));
  const teams = teamTables.real.map((x) => ({
    id: x.id, name: x.name, points: x.value, wins: x.wins, podiums: podiums.get("t:" + x.id) || 0,
    ranks: Object.fromEntries(Object.entries(teamTables).map(([k, t]) => [k, t.findIndex((y) => y.id === x.id) + 1])),
  }));

  const season = String(data.season);
  const holder = (d) => ({ id: d.id, name: d.name });
  const records = [];
  const best = (key, label, cands) => {
    const top = cands.reduce((a, b) => (b && (!a || b.value > a.value) ? b : a), null);
    if (top) records.push({ key, label, season, ...top });
  };
  best("biggestGain", "Biggest single-race gain", gps.flatMap((ev) => ev.drivers.filter((d) => d.gain !== null)
    .map((d) => ({ holder: holder(d), value: d.gain, race: ev.name, round: ev.key, grid: d.grid, finish: d.finish }))));
  best("winFromBack", "Win from furthest back", gps.filter((ev) => ev.winner).map((ev) => {
    const w = ev.drivers.find((d) => d.finish === 1);
    return w && { holder: holder(w), value: w.grid, race: ev.name, round: ev.key };
  }));
  best("mostWinsSeason", "Most wins in a season", tables.real.map((x) => ({ holder: holder(x), value: x.wins })));
  best("bestPgSeason", "Most positions gained in a season", tables.pg.map((x) => ({ holder: holder(x), value: x.value })));
  return { season, champions, drivers, teams, records };
}

// Best of each per-season record (earlier season wins a tie) + title counts under PGC and Reverse.
export function allTimeRecords(seasons) {
  const years = Object.keys(seasons).sort();
  const out = new Map();
  for (const y of years) for (const r of seasons[y].records || []) {
    if (!out.has(r.key) || r.value > out.get(r.key).value) out.set(r.key, r);
  }
  const titles = (key, metric, label) => {
    const count = new Map();
    for (const y of years) {
      const c = seasons[y].champions?.[metric];
      if (!c) continue;
      const e = count.get(c.id) || { holder: { id: c.id, name: c.name }, value: 0, years: [] };
      e.value++; e.years.push(y);
      count.set(c.id, e);
    }
    const top = [...count.values()].reduce((a, b) => (!a || b.value > a.value ? b : a), null);
    if (!top) return;
    const others = [...count.values()].filter((e) => e !== top && e.value === top.value).map((e) => e.holder.name);
    out.set(key, { key, label, holder: top.holder, value: top.value, season: top.years.join(", "), others });
  };
  titles("mostPgcTitles", "pgc", "Most PGC titles");
  titles("mostReverseTitles", "reverse", "Most Reverse titles");
  return [...out.values()];
}
