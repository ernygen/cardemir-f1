// F1 API provider — Jolpica (Ergast successor).
// No data from Excel; Excel is only the concept.
// This module fetches calendar + race results from the API
// and computes the Cardemir custom championships (PG/PGNN/PGC/PGNS/Reverse/QR) itself.

import { getPowerRankings, calculatePowerPoints } from "../powerRankings.js?v=14";

const BASE = "https://api.jolpi.ca/ergast/f1";
const PAGE = 100;

import { pointsFor } from "../scoring.js?v=14";
import { NOT_RACED } from "../data/notRaced.js?v=14";
const CLASSIFIED = new Set(["Finished", "Lapped"]);
// Lapped cars are "+1 Lap" in old seasons, "Lapped" in new ones
const isClassified = (status) =>
  CLASSIFIED.has(status) || /^\+\d+\s+laps?$/i.test(status || "");

// Jolpica allows about 4 requests a second: start them one after another, 300 ms apart
let slot = 0;
async function waitTurn() {
  const now = Date.now();
  slot = Math.max(now, slot + 300);
  if (slot > now) await new Promise((r) => setTimeout(r, slot - now));
}

async function fetchJson(path, timeoutMs = 25000, retries = 3) {
  for (let attempt = 0; ; attempt++) {
    await waitTurn();
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch(BASE + path, { headers: { Accept: "application/json" }, signal: ctrl.signal });
      if (res.status === 429 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
      return res.json();
    } catch (e) {
      if (e.name === "AbortError") throw new Error(`API timeout (25s): ${path}`);
      if (e instanceof TypeError && attempt < retries) { // a "too many requests" answer can reach the browser as a network error
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
        continue;
      }
      throw e;
    } finally {
      clearTimeout(t);
    }
  }
}

// Jolpica paginates by row (limit max 100), rounds may split.
// So we collect all rows and group by round ourselves.
async function fetchAllRows(path) {
  const key = path.includes("sprint") ? "SprintResults" : path.includes("qualifying") ? "QualifyingResults" : "Results";
  const rows = [];
  let offset = 0;
  for (let page = 0; page < 50; page++) {
    const json = await fetchJson(`${path}?limit=${PAGE}&offset=${offset}`);
    const table = json.MRData.RaceTable;
    for (const race of table.Races) {
      for (const row of race[key] || []) rows.push({ round: Number(race.round), row });
    }
    const total = Number(json.MRData.total);
    offset += PAGE;
    if (offset >= total || table.Races.length === 0) break;
  }
  return rows;
}

const num = (v) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
};
const pts = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

function fullName(d) {
  return `${d.Driver.givenName} ${d.Driver.familyName}`;
}
function code(d) {
  return d.Driver.code || d.Driver.familyName.slice(0, 3).toUpperCase();
}

// Custom championship math for one event. PTS: the points of that year (see pointsFor)
export function computeRound(roundNo, name, date, rows, sprint = false, qualiRows = [], PTS = pointsFor(2026, sprint)) {
  const qualiMap = new Map();
  for (const q of (qualiRows || [])) {
    const drvId = q.Driver?.driverId;
    const p = num(q.position);
    if (drvId && p !== null) qualiMap.set(drvId, p);
  }

  const classified = [];
  let maxGrid = 0;
  for (const r of rows) {
    let g = num(r.grid);
    if (g === null && qualiMap.has(r.Driver?.driverId)) {
      g = qualiMap.get(r.Driver?.driverId);
    }
    if (g !== null && g > maxGrid) maxGrid = g;
  }
  const plGrid = maxGrid + 1; // "0"/PL starters count from the back
  let winner = null;
  for (const r of rows) {
    const pos = num(r.position);
    let grid = num(r.grid);
    let rawGrid = r.grid;
    if (grid === null && qualiMap.has(r.Driver?.driverId)) {
      grid = qualiMap.get(r.Driver?.driverId);
      rawGrid = String(grid);
    }
    const ok = isClassified(r.status) && pos !== null;
    // Retired, but far enough to get an official place. Only shown and compared: Position Gain and Reverse count cars that finished
    const placed = ok || (pos !== null && /^\d+$/.test(r.positionText) && r.status !== "Disqualified");
    const effGrid = grid !== null && grid > 0 ? grid : plGrid;
    if (pos === 1) winner = { id: r.Driver.driverId, code: code(r), name: fullName(r), team: r.Constructor.name, teamId: r.Constructor.constructorId, nat: r.Driver.nationality || "" };
    classified.push({
      id: r.Driver.driverId, code: code(r), name: fullName(r),
      given: r.Driver.givenName, family: r.Driver.familyName,
      team: r.Constructor.name, teamId: r.Constructor.constructorId,
      wiki: r.Driver.url || null, nat: r.Driver.nationality || "", number: r.number || null,
      grid: effGrid, gridRaw: String(rawGrid ?? ""), finish: pos, status: r.status,
      realPoints: pts(r.points), classified: ok, placed,
      gain: ok ? effGrid - pos : null,
    });
  }
  const cls = classified.filter((d) => d.classified);
  // PG order: gain desc, ties broken by real finish
  const byGain = [...cls].sort((a, b) => b.gain - a.gain || a.finish - b.finish);

  // PGC: split — tied gains share slot points
  const pgcSplit = new Map();
  let i = 0;
  while (i < byGain.length && i < PTS.length) {
    let j = i;
    while (j < byGain.length && byGain[j].gain === byGain[i].gain) j++;
    const end = Math.min(j, PTS.length);
    const pool = PTS.slice(i, end).reduce((a, b) => a + b, 0);
    const each = pool / (end - i);
    for (let k = i; k < end; k++) pgcSplit.set(byGain[k].id, each);
    i = j;
  }
  // PGNS: no split — takes positional points directly
  const pgns = new Map();
  byGain.slice(0, PTS.length).forEach((d, k) => pgns.set(d.id, PTS[k]));

  // Reverse: score classified back-to-front (last gets the winner's points), no DNFs
  const byReverse = [...cls].sort((a, b) => b.finish - a.finish);
  const reverse = new Map();
  byReverse.slice(0, PTS.length).forEach((d, k) => reverse.set(d.id, PTS[k]));

  return { round: roundNo, name, date, winner, drivers: classified, byGain, pgcSplit, pgns, reverse, power: new Map(), powerList: [], powerWinner: null };
}

// Raw API answers for one season. scripts/snapshot-seasons.mjs saves this to data/<year>.json.
// strict: a failed part is an error. The site shows a season without it, a saved file must not miss it.
export async function fetchSeasonRaw(year, strict = false) {
  const or = (empty) => (e) => { if (strict) throw e; return empty; };
  const [schedJson, resRows, sprintRows, qualiRows, driverStd, teamStd] = await Promise.all([
    fetchJson(`/${year}.json`),
    fetchAllRows(`/${year}/results.json`),
    fetchAllRows(`/${year}/sprint.json`).catch(or([])),
    fetchAllRows(`/${year}/qualifying.json`).catch(or([])),
    fetchJson(`/${year}/driverStandings.json?limit=100`).catch(or(null)),
    fetchJson(`/${year}/constructorStandings.json?limit=100`).catch(or(null)),
  ]);
  return { schedJson, resRows, sprintRows, qualiRows, driverStd, teamStd };
}

// Finished seasons come from a saved file (data/<year>.json); the rest from the live API.
async function loadSeasonRaw(year) {
  try {
    const res = await fetch(new URL(`../data/${year}.json`, import.meta.url));
    if (res.ok) return await res.json();
  } catch { /* no snapshot: use the API */ }
  const raw = await fetchSeasonRaw(year);
  // The API gets a new calendar months after F1 announces it: until then use the saved one, if there is one (data/calendar-<year>.json)
  if (!raw.schedJson.MRData.RaceTable.Races?.length) {
    const res = await fetch(new URL(`../data/calendar-${year}.json`, import.meta.url)).catch(() => null);
    if (res?.ok) raw.schedJson = await res.json();
  }
  return raw;
}

export async function loadSeason(year) {
  return buildSeason(year, await loadSeasonRaw(year));
}

export function buildSeason(year, { schedJson, resRows, sprintRows, qualiRows, driverStd, teamStd }) {
  const schedule = (schedJson.MRData.RaceTable.Races || []).map((r) => ({
    round: Number(r.round), name: r.raceName, date: r.date, time: r.time || null,
    circuit: r.Circuit.circuitName, circuitId: r.Circuit.circuitId, wiki: r.Circuit.url || null, country: r.Circuit.Location?.country || "",
    sprint: Boolean(r.Sprint),
  }));
  const group = (rows) => {
    const m = new Map();
    for (const { round, row } of rows) {
      if (!m.has(round)) m.set(round, []);
      m.get(round).push(row);
    }
    return m;
  };
  const schedByRound = new Map(schedule.map((s) => [s.round, s]));
  const qualiByRound = group(qualiRows);
  // Team Wikipedia links (for old-season images)
  const teamWiki = {}, teamNat = {};
  for (const { row } of [...resRows, ...sprintRows]) {
    if (row.Constructor && row.Constructor.url) teamWiki[row.Constructor.constructorId] = row.Constructor.url;
    if (row.Constructor?.nationality) teamNat[row.Constructor.constructorId] = row.Constructor.nationality;
  }
  // The API has one nationality per team: Alfa Romeo ran as Swiss only from 2019, the ATS of 1977 was the German one
  if (year < 2019 && teamNat.alfa) teamNat.alfa = "Italian";
  if (teamNat.ats) teamNat.ats = "German";
  const rounds = [...group(resRows).entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, rows]) => {
      const s = schedByRound.get(round) || {};
      const qRows = qualiByRound.get(round) || [];
      const ev = computeRound(round, s.name || `Round ${round}`, s.date || "", rows, false, qRows, pointsFor(year));
      ev.key = String(round); ev.sprint = false; ev.seq = round * 2;
      ev.qualiPos = new Map(qRows.filter((q) => num(q.position) !== null).map((q) => [q.Driver.driverId, num(q.position)]));
      return ev;
    });
  const sprints = [...group(sprintRows).entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([round, rows]) => {
      const s = schedByRound.get(round) || {};
      const base = (s.name || `Round ${round}`).replace(" Grand Prix", "");
      const ev = computeRound(round, `${base} Sprint`, s.date || "", rows, true, [], pointsFor(year, true));
      ev.key = `${round}S`; ev.sprint = true; ev.seq = round * 2 - 1;
      return ev;
    });
  // All events (sprint before its round's GP): totals computed from here
  const events = [...rounds, ...sprints].sort((a, b) => a.seq - b.seq);

  // Season roster (latest team) — lookup list for the Power Rankings editor
  const drivers = new Map();
  for (const rd of rounds) {
    for (const d of rd.drivers) drivers.set(d.id, { id: d.id, code: d.code, name: d.name, team: d.team, teamId: d.teamId });
  }
  const res = {
    source: `f1:${year}`, season: year, schedule, rounds, sprints, events, teamWiki, teamNat,
    completed: rounds.length,
    drivers: [...drivers.values()],
  };
  applyNotRaced(res, NOT_RACED[year]);
  applyPowerRankings(res, year);
  applyOfficialStandings(res, driverStd, teamStd);
  return res;
}

// The API leaves out drivers who failed to qualify: ev.absent lists them, outside ev.drivers, so no championship counts them.
// A driver the API does list (as retired) only gets the right label.
export function applyNotRaced(data, byRound = {}) {
  const people = new Map(), teams = new Map();
  for (const ev of data.rounds) for (const x of ev.drivers) { people.set(x.id, x); teams.set(x.teamId, x.team); }
  for (const ev of data.rounds) {
    for (const entry of byRound[ev.round]?.split(" ") || []) {
      const [id, label, teamId] = entry.split(":");
      const row = ev.drivers.find((x) => x.id === id);
      if (row) { row.label = label; continue; }
      const x = people.get(id);
      if (!x) continue;
      (ev.absent ??= []).push({ ...x, teamId, team: teams.get(teamId) || x.team, label, status: NOT_RACED_TEXT[label], finish: null, grid: null, gridRaw: "", gain: null, realPoints: 0, classified: false, placed: false });
    }
  }
}
const NOT_RACED_TEXT = { DNQ: "Did not qualify", DNPQ: "Did not pre-qualify", DNP: "Did not practise", DNS: "Did not start", WD: "Withdrew", EX: "Excluded" };

// Official final standings (pre-1991 dropped scores, DSQs). A null json = fetch failed → raw sums stay;
// an empty list = no such championship (constructors before 1958).
export function applyOfficialStandings(data, driverJson, teamJson) {
  const read = (json, key, idOf) => json ? new Map(
    (json.MRData?.StandingsTable?.StandingsLists?.[0]?.[key] || []).map((s) => [idOf(s), {
      pos: s.position ? Number(s.position) : Infinity, points: pts(s.points), wins: Number(s.wins) || 0,
    }])) : null;
  data.official = {
    drivers: read(driverJson, "DriverStandings", (s) => s.Driver.driverId),
    teams: read(teamJson, "ConstructorStandings", (s) => s.Constructor.constructorId),
  };
}

function officialOrder(arr, map) {
  if (!map || !map.size) return arr;
  for (const a of arr) {
    const o = map.get(a.id);
    if (o) { a.value = o.points; a.wins = o.wins; }
  }
  const pos = (a) => map.get(a.id)?.pos ?? Infinity;
  return [...arr].sort((a, b) => (pos(a) === pos(b) ? 0 : pos(a) - pos(b)));
}

const sameDriver = (d, key) =>
  d.code?.toUpperCase() === String(key).toUpperCase() || d.id?.toLowerCase() === String(key).toLowerCase();

export function applyPowerRankings(data, year = "2026") {
  if (!data || !data.events) return;
  const allRankings = getPowerRankings(year);
  for (const ev of data.events) {
    if (ev.sprint) continue;
    const prList = allRankings[ev.round] || [];
    const power = new Map();
    const powerList = [];
    let powerWinner = null;
    if (prList.length) {
      const resolved = prList.map((item, idx) => {
        const codeOrId = typeof item === "string" ? item : (item.code || item.id || "");
        const score = typeof item === "object" && item.score !== undefined ? item.score : null;
        const found = ev.drivers.find((d) => sameDriver(d, codeOrId)) ||
          (data.drivers && data.drivers.find((d) => sameDriver(d, codeOrId)));
        return {
          id: found ? found.id : String(codeOrId).toLowerCase(),
          code: found ? found.code : String(codeOrId).toUpperCase(),
          name: found ? found.name : String(codeOrId),
          team: found ? found.team : "",
          teamId: found ? found.teamId : "",
          wiki: found ? found.wiki : null,
          nat: found?.nat || "",
          given: found ? found.given : "",
          family: found ? found.family : "",
          score,
          idx,
        };
      });

      // Sort descending by score if scores are provided
      if (resolved.some((x) => x.score !== null && x.score !== undefined)) {
        resolved.sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
      }

      const rawPoints = calculatePowerPoints(resolved.length);
      let pi = 0;
      while (pi < resolved.length) {
        let pj = pi;
        if (resolved[pi].score !== null && resolved[pi].score !== undefined) {
          while (pj < resolved.length && resolved[pj].score === resolved[pi].score) pj++;
        } else {
          pj = pi + 1;
        }
        const pool = rawPoints.slice(pi, pj).reduce((a, b) => a + b, 0);
        const each = pool / (pj - pi);
        for (let pk = pi; pk < pj; pk++) {
          power.set(resolved[pk].id, each);
          powerList.push({ ...resolved[pk], rank: pi + 1, pts: each });
        }
        pi = pj;
      }
      if (powerList.length) powerWinner = powerList[0].id;
    }
    ev.power = power;
    ev.powerList = powerList;
    ev.powerWinner = powerWinner;
  }
}


// Most points one driver can still add this season (0 once the last round has run).
// shortcut: modern scale (25 per GP, 8 per sprint, +1 fastest lap 2019-2024); only in-progress seasons use it.
export function pointsLeft(data) {
  const last = Math.max(0, ...data.rounds.map((r) => r.round));
  const fl = Number(data.season) >= 2019 && Number(data.season) <= 2024 ? 1 : 0;
  return data.schedule.filter((s) => s.round > last).reduce((sum, s) => sum + 25 + fl + (s.sprint ? 8 : 0), 0);
}

// Best/worst finishing position each driver can still reach. table: sorted [{id, value}].
// shortcut: treats every driver as able to score maxLeft alone (two can't both win one race), so ranges run wide.
export function finishRange(table, maxLeft) {
  const out = new Map();
  table.forEach((x, i) => {
    if (maxLeft <= 0) return out.set(x.id, { best: i + 1, worst: i + 1 });
    const others = table.filter((y) => y !== x);
    out.set(x.id, {
      best: 1 + others.filter((y) => y.value > x.value + maxLeft).length,
      worst: 1 + others.filter((y) => y.value + maxLeft >= x.value).length,
    });
  });
  return out;
}

// Power table order: chosen key first, then the other two, then wins
function powerCmp(sort) {
  const avg = (a, b) => (b.avgScore ?? -1) - (a.avgScore ?? -1);
  const sum = (a, b) => (b.scoreSum ?? -1) - (a.scoreSum ?? -1);
  const pts = (a, b) => b.value - a.value;
  const keys = sort === "avg" ? [avg, pts, sum] : sort === "score" ? [sum, avg, pts] : [pts, avg, sum];
  return (a, b) => keys.reduce((r, k) => r || k(a, b), 0) || b.wins - a.wins;
}

// What one driver scores in one event under a championship
export function scoreIn(ev, d, metric, split = true) {
  if (metric === "real") return d.realPoints;
  if (metric === "pg") return d.gain ?? 0;
  if (metric === "pgnn") return Math.max(0, d.gain ?? 0);
  if (metric === "pgc") return (split ? ev.pgcSplit : ev.pgns).get(d.id) || 0;
  return ev[metric]?.get(d.id) || 0; // reverse, power
}

// Cumulative table up to an event. metric: real|pg|pgnn|pgc|reverse|power
// (pgns = metric pgc + split:false). upto: last included event seq (Infinity = all).
// GPs + sprints computed together (sprint is a separate event).
export function computeTable(data, { who = "drivers", metric = "real", upto = Infinity, split = true, powerSort = "pts" } = {}) {
  const agg = new Map();
  for (const rd of data.events) {
    if (rd.seq > upto) continue;
    if (metric === "power") {
      if (rd.powerList && rd.powerList.length) {
        for (const pr of rd.powerList) {
          if (!agg.has(pr.id)) {
            agg.set(pr.id, {
              id: pr.id, code: pr.code, name: pr.name, given: pr.given || "", family: pr.family || "",
              team: pr.team || "", teamId: pr.teamId || "", wiki: pr.wiki || null, nat: pr.nat || "",
              value: 0, wins: 0, swins: 0, scoreSum: 0, scoreCount: 0, avgScore: null,
            });
          }
          const a = agg.get(pr.id);
          if (pr.team) { a.team = pr.team; a.teamId = pr.teamId; }
          if (!a.wiki && pr.wiki) a.wiki = pr.wiki;
          const pts = (rd.power && rd.power.get(pr.id)) || 0;
          a.value += pts;
          if (rd.powerWinner === pr.id) a.wins++;
          if (pr.score !== null && pr.score !== undefined) {
            a.scoreSum = Math.round(((a.scoreSum || 0) + pr.score) * 100) / 100;
            a.scoreCount++;
          }
        }
      }
      continue;
    }
    for (const d of rd.drivers) {
      if (!agg.has(d.id)) {
        agg.set(d.id, { id: d.id, code: d.code, name: d.name, given: d.given, family: d.family, team: d.team, teamId: d.teamId, wiki: d.wiki || null, nat: d.nat || "", value: 0, wins: 0, swins: 0 });
      }
      const a = agg.get(d.id);
      a.team = d.team; a.teamId = d.teamId;
      if (!a.wiki && d.wiki) a.wiki = d.wiki;
      a.value += scoreIn(rd, d, metric, split);
      if (metric === "real" && d.finish === 1) { if (rd.sprint) a.swins++; else a.wins++; }
    }
  }

  if (metric === "power") {
    for (const a of agg.values()) {
      a.avgScore = a.scoreCount > 0 ? (a.scoreSum / a.scoreCount) : null;
    }
  }

  let arr = [...agg.values()];
  if (metric === "real") arr.sort((a, b) => b.value - a.value || b.wins - a.wins);
  else if (metric === "power") arr.sort(powerCmp(powerSort));
  else arr.sort((a, b) => b.value - a.value);
  const final = metric === "real" && upto === Infinity;
  if (final && who === "drivers") arr = officialOrder(arr, data.official?.drivers);

  if (who === "teams") {
    // Teams: credited to the round's team (a mid-season mover's old points
    // stay with the old team — e.g. Lawson's Red Bull points).
    const t = new Map();
    const add = (teamId, name, v, win) => {
      if (!t.has(teamId)) t.set(teamId, { id: teamId, name, value: 0, wins: 0, scoreSum: 0, scoreCount: 0, avgScore: null });
      const T = t.get(teamId);
      T.name = name; T.value += v; T.wins += win ? 1 : 0;
    };
    for (const rd of data.events) {
      if (rd.seq > upto) continue;
      if (metric === "power") {
        if (rd.powerList && rd.powerList.length) {
          for (const pr of rd.powerList) {
            if (pr.teamId) {
              add(pr.teamId, pr.team, (rd.power && rd.power.get(pr.id)) || 0, rd.powerWinner === pr.id);
              const T = t.get(pr.teamId);
              if (T && pr.score !== null && pr.score !== undefined) {
                T.scoreSum = Math.round(((T.scoreSum || 0) + pr.score) * 100) / 100;
                T.scoreCount++;
              }
            }
          }
        }
        continue;
      }
      for (const d of rd.drivers) {
        add(d.teamId, d.team, scoreIn(rd, d, metric, split), metric === "real" && d.finish === 1 && !rd.sprint);
      }
    }
    if (metric === "power") {
      for (const T of t.values()) {
        T.avgScore = T.scoreCount > 0 ? (T.scoreSum / T.scoreCount) : null;
      }
      arr = [...t.values()].sort(powerCmp(powerSort));
    } else {
      arr = [...t.values()].sort((a, b) => b.value - a.value || b.wins - a.wins);
      if (final) arr = officialOrder(arr, data.official?.teams);
    }
  }
  return arr;
}

// Season total + rank change vs previous event (for arrows).
// Returns: [{..., rank, prev (rank no / null=new), diff}]
export function tableWithChanges(data, opts) {
  const full = computeTable(data, opts);
  // Power: compare against the previous event that actually has rankings
  const evs = opts.metric === "power" ? data.events.filter((e) => e.powerList?.length) : data.events;
  if (evs.length < 2) return full.map((x, i) => ({ ...x, rank: i + 1, prev: null, diff: null }));
  const prevSeq = evs[evs.length - 2].seq;
  const before = computeTable(data, { ...opts, upto: prevSeq });
  const rb = new Map(before.map((x, i) => [x.id, i + 1]));
  return full.map((x, i) => {
    const p = rb.has(x.id) ? rb.get(x.id) : null;
    return { ...x, rank: i + 1, prev: p, diff: p === null ? null : p - (i + 1) };
  });
}

export const getDriverStandings = (d) => computeTable(d, { who: "drivers", metric: "real" });
export const getRound = (d, key) => d.events.find((r) => r.key === String(key));

export function getChampions(data) {
  const dw = computeTable(data, { who: "drivers", metric: "real" })[0];
  const cw = computeTable(data, { who: "teams", metric: "real" })[0];
  const wm = new Map();
  for (const r of data.rounds) {
    if (!r.winner) continue;
    if (!wm.has(r.winner.id)) {
      wm.set(r.winner.id, { ...r.winner, id: r.winner.id, code: r.winner.code, name: r.winner.name, team: r.winner.team, wins: 0, races: [] });
    }
    const w = wm.get(r.winner.id);
    w.team = r.winner.team; w.teamId = r.winner.teamId;
    w.wins++;
    w.races.push({ round: r.round, name: r.name });
  }
  const winners = [...wm.values()].sort((a, b) => b.wins - a.wins);
  const noTeamTitle = data.official?.teams && data.official.teams.size === 0;
  return { driver: dw, team: noTeamTitle ? null : cw, rounds: data.rounds.length, differentWinners: winners.length, winners };
}

// First race whose start (date + time, UTC; 12:00Z when the API has no time) is after now; null once the season is over
export function nextRace(schedule, now) {
  for (const s of schedule) {
    const t = s.time || "12:00:00Z";
    const date = new Date(`${s.date}T${t}${/Z|[+-]\d\d:?\d\d$/.test(t) ? "" : "Z"}`); // API times are UTC
    if (date > now) return { name: s.name, date };
  }
  return null;
}
