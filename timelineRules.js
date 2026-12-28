// Rules of the what-if timeline, without the page. A timeline is a list of rows { id, bars: [{ id, from, to, name? }] }; every edit returns a new one.
import { FIRST, LAST, REAL_ROWS, NEVER_RACED } from "./data/teams.js?v=19";

export const TEAMS = new Map(); // id -> { id, name, from, to, row, team (constructorId) | color, story, source, logo }
for (const row of REAL_ROWS) for (const line of row) {
  const [, id, name, from, to] = line.match(/^(\S+) (.+) (\d+)-(\d+)$/);
  TEAMS.set(id, { id, name, from: +from, to: +to, row: row[0].split(" ")[0], team: id.replace(/-\d$/, "") });
}
for (const [id, name, from, color, story, source, logo] of NEVER_RACED) TEAMS.set(id, { id, name, from, to: from, row: id, color, story, source, logo });

export const realTimeline = () => REAL_ROWS.map((row) => {
  const bars = row.map((line) => TEAMS.get(line.split(" ")[0])).map(({ id, from, to }) => ({ id, from, to }));
  return { id: bars[0].id, bars };
});

const tidy = (rows) => rows.filter((r) => r.bars.length);
export const findBar = (rows, id) => rows.flatMap((r) => r.bars).find((b) => b.id === id);
export const missing = (rows) => [...TEAMS.values()].filter((t) => !findBar(rows, t.id));
export const teamsIn = (rows, year) => rows.flatMap((r) => r.bars).filter((b) => b.from <= year && year <= b.to);

// New years for a team. It takes seasons from the others in its row; one with nothing left is gone from the timeline
export function setYears(rows, id, from, to) {
  const clamp = (y) => Math.min(LAST, Math.max(FIRST, y));
  from = clamp(from); to = clamp(to);
  if (from > to) return rows;
  return rows.map((row) => {
    const at = row.bars.findIndex((b) => b.id === id);
    if (at < 0) return row;
    const bars = row.bars.map((b, i) => (i === at ? { ...b, from, to } : i < at ? { ...b, to: Math.min(b.to, from - 1) } : { ...b, from: Math.max(b.from, to + 1) }));
    return { ...row, bars: bars.filter((b) => b.from <= b.to) };
  });
}

export const NAME_MAX = 40;
export const nameOf = (bar) => bar.name || TEAMS.get(bar.id).name;
// Its own name for a team; empty, or the real name, takes it away again
export function setName(rows, id, text) {
  const name = text.trim().slice(0, NAME_MAX).trim();
  return rows.map((r) => ({ ...r, bars: r.bars.map((b) => {
    if (b.id !== id) return b;
    const { name: old, ...bar } = b;
    return name && name !== TEAMS.get(id).name ? { ...bar, name } : bar;
  }) }));
}

export const removeBar = (rows, id) => tidy(rows.map((r) => ({ ...r, bars: r.bars.filter((b) => b.id !== id) })));

export const isFree = (row, bar) => row.bars.every((b) => b.id === bar.id || b.from > bar.to || b.to < bar.from);
const join = (rows, rowId, bar) => rows.map((r) => (r.id === rowId ? { ...r, bars: [...r.bars, bar].sort((a, b) => a.from - b.from) } : r));
// A row for this team alone, above the row "before" (without one: at the bottom)
const newRow = (rows, bar, before) => {
  let id = bar.id;
  while (rows.some((r) => r.id === id)) id += "+";
  const at = rows.findIndex((r) => r.id === before);
  return rows.toSpliced(at < 0 ? rows.length : at, 0, { id, bars: [bar] });
};
export function moveOut(rows, id, before) {
  const bar = findBar(rows, id), own = rows.find((r) => r.bars.includes(bar));
  if (own.bars.length === 1 && (before === own.id || (rows[rows.indexOf(own) + 1]?.id === before))) return rows; // already there
  return newRow(removeBar(rows, id), bar, before);
}
// Into another row, only where its years are free
export function moveTo(rows, id, rowId) {
  const bar = findBar(rows, id), row = rows.find((r) => r.id === rowId);
  return !row || row.bars.includes(bar) || !isFree(row, bar) ? rows : join(removeBar(rows, id), rowId, bar);
}
export function moveRow(rows, id, by) {
  const at = rows.findIndex((r) => r.bars.some((b) => b.id === id)), to = at + by;
  return to < 0 || to >= rows.length ? rows : rows.toSpliced(at, 1).toSpliced(to, 0, rows[at]);
}

// Into the row it came from if those years are free there, else a row of its own
export function addTeam(rows, id) {
  const { from, to, row } = TEAMS.get(id);
  const bar = { id, from, to };
  const home = rows.find((r) => r.id === row);
  return home && isFree(home, bar) ? join(rows, row, bar) : newRow(rows, bar);
}

// Rows from a file or the browser: null unless every part of it is right
export function readTimeline(text) {
  let rows;
  try { rows = JSON.parse(text).rows; } catch { return null; }
  if (!Array.isArray(rows)) return null;
  const seen = new Set(), rowIds = new Set();
  for (const row of rows) {
    if (typeof row?.id !== "string" || rowIds.has(row.id) || !Array.isArray(row.bars) || !row.bars.length) return null;
    rowIds.add(row.id);
    let last = FIRST - 1;
    for (const b of row.bars) {
      if (!TEAMS.has(b?.id) || seen.has(b.id) || !Number.isInteger(b.from) || !Number.isInteger(b.to) || b.from <= last || b.to < b.from || b.to > LAST) return null;
      if (b.name !== undefined && (typeof b.name !== "string" || !b.name.trim() || b.name.length > NAME_MAX)) return null;
      seen.add(b.id);
      last = b.to;
    }
  }
  return rows.map((r) => ({ id: r.id, bars: r.bars.map(({ id, from, to, name }) => ({ id, from, to, ...(name && { name }) })) }));
}
export const writeTimeline = (rows) => JSON.stringify({ type: "cardemir-f1-timeline", first: FIRST, last: LAST, rows }, null, 1);
