// Circuit page numbers from the winners' list. rows: [season, round, driver, team, starting place, Grand Prix], oldest first.
// Two rows with the same season and round: a shared win (1950s). It counts for both drivers, but it is one race.
export function trackStats(rows) {
  const races = new Set(), drivers = new Map(), teams = new Map(), fromFirst = new Set();
  let back = null;
  const add = (map, id, key, row) => {
    const x = map.get(id) || map.set(id, { id, races: new Set() }).get(id);
    x.races.add(key); x.last = row[0]; x.teamId = row[3]; // the team of the latest win
  };
  for (const row of rows) {
    const key = `${row[0]}-${row[1]}`;
    races.add(key);
    add(drivers, row[2], key, row);
    add(teams, row[3], key, row);
    if (row[4] === 1) fromFirst.add(key);
    if (row[4] > (back?.[4] ?? 0)) back = row;
  }
  // Equal wins: the latest winner first
  const top = (map) => [...map.values()].map(({ races: r, ...x }) => ({ ...x, wins: r.size })).sort((a, b) => b.wins - a.wins || b.last - a.last);
  return { races: races.size, first: rows[0]?.[0], last: rows.at(-1)?.[0], drivers: top(drivers), teams: top(teams), fromFirst: fromFirst.size, back };
}
// "Lewis Hamilton, 9 wins". Shared by two: both names, by more: how many
export function topWins(drivers, name) {
  const best = drivers.filter((x) => x.wins === drivers[0].wins), n = drivers[0]?.wins;
  if (!best.length) return "";
  if (best.length > 2) return n === 1 ? `${best.length} different winners` : `${best.length} drivers, ${n} wins each`;
  return `${best.map((x) => name(x.id)).join(" and ")}, ${n} win${n === 1 ? "" : "s"}${best.length > 1 ? " each" : ""}`;
}
// Drawing of the circuit in a year: its own name for the last layout, "" where there is no drawing
export function layoutIn(id, old, year) {
  const hit = (old || []).find(([, , ...spans]) => spans.some(([a, b]) => year >= a && year <= b));
  return hit ? hit[0] : id;
}
// Every layout with the years it was raced on, newest first. years: the years with a race
export function layouts(id, old, years) {
  const found = new Map();
  let before;
  for (const y of [...new Set(years)].sort((a, b) => a - b)) {
    const file = layoutIn(id, old, y);
    const spans = found.get(file) || found.set(file, []).get(file);
    if (file === before) spans.at(-1)[1] = y; else spans.push([y, y]);
    before = file;
  }
  found.delete("");
  return [...found].map(([file, spans]) => ({ file, km: (old || []).find((o) => o[0] === file)?.[1], years: spans.map(([a, b]) => a === b ? `${a}` : `${a} to ${b}`).join(", "), last: spans.at(-1)[1] })).sort((a, b) => b.last - a.last);
}
