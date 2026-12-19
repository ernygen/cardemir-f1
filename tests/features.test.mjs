import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHash, formatHash } from "../urlState.js";

const RANGE = { min: 1950, max: 2026 };

test("url: round trip", () => {
  const st = { season: "2008", tab: "pg", mode: "pgc", round: "18", driver: "", scoring: "official" };
  assert.deepEqual(parseHash(formatHash(st), RANGE), st);
});

test("url: default view formats to empty hash", () => {
  assert.equal(formatHash(parseHash("", RANGE)), "");
});

test("url: bad values fall back", () => {
  const st = parseHash("#s=1890&t=foo&m=zzz&sc=nope", RANGE);
  assert.equal(st.season, "2026");
  assert.equal(st.tab, "drivers");
  assert.equal(st.mode, "pg");
  assert.equal(st.scoring, "official");
});

test("url: #admin parses as defaults", () => {
  assert.equal(parseHash("#admin", RANGE).tab, "drivers");
});

// --- season summary ---
import { computeRound } from "../providers/f1ApiProvider.js";
import { seasonSummary, allTimeRecords } from "../summary.js";

const row = (id, grid, pos, points = 0, team = "t_" + id) => ({
  grid: String(grid), position: String(pos), status: "Finished", points: String(points),
  Driver: { driverId: id, code: id.toUpperCase(), givenName: id, familyName: id },
  Constructor: { constructorId: team, name: "T" + team },
});
const mkSeason = (season, rounds) => {
  const events = rounds.map((rows, i) => {
    const ev = computeRound(i + 1, "R" + (i + 1), "", rows);
    ev.key = String(i + 1); ev.sprint = false; ev.seq = (i + 1) * 2;
    return ev;
  });
  return { season, events, rounds: events, sprints: [], schedule: [], teamWiki: {} };
};
// a wins both; b gains +1 each race (PGC champion); c finishes last (Reverse champion)
const race = () => [row("a", 1, 1, 25), row("b", 3, 2, 18), row("c", 2, 3, 15)];

test("summary: champions per metric", () => {
  const s = seasonSummary(mkSeason("2001", [race(), race()]));
  assert.equal(s.champions.real.id, "a");
  assert.equal(s.champions.pgc.id, "b");
  assert.equal(s.champions.ters.id, "c");
  assert.equal(s.champions.real.tied, false);
  const b = s.drivers.find((d) => d.id === "b");
  assert.equal(b.ranks.pgc, 1);
  assert.equal(b.points.real, 36);
  assert.equal(b.starts, 2);
});

test("summary: tie on points, wins and best finish → tied flag and others", () => {
  const s = seasonSummary(mkSeason("2001", [
    [row("a", 1, 1, 25), row("b", 2, 2, 18)],
    [row("b", 1, 1, 25), row("a", 2, 2, 18)],
  ]));
  assert.equal(s.champions.real.tied, true);
  assert.equal(s.champions.real.others.length, 1);
});

test("records: best per key, earlier season on equal value, title counts", () => {
  const rec = (season, value) => ({ key: "biggestGain", label: "x", holder: { id: "a", name: "a" }, value, season });
  const champ = (id) => ({ id, name: id });
  const seasons = {
    "2000": { records: [rec("2000", 5)], champions: { pgc: champ("b"), ters: champ("c") } },
    "2001": { records: [rec("2001", 5)], champions: { pgc: champ("b"), ters: champ("a") } },
  };
  const all = allTimeRecords(seasons);
  assert.equal(all.find((r) => r.key === "biggestGain").season, "2000");
  const pgc = all.find((r) => r.key === "mostPgcTitles");
  assert.equal(pgc.holder.id, "b");
  assert.equal(pgc.value, 2);
  seasons["2002"] = { records: [rec("2002", 7)], champions: { pgc: champ("a"), ters: champ("a") } };
  assert.equal(allTimeRecords(seasons).find((r) => r.key === "biggestGain").value, 7);
});

test("records: tied title counts list the others", () => {
  const champ = (id) => ({ id, name: id });
  const all = allTimeRecords({
    "2000": { records: [], champions: { pgc: champ("a") } },
    "2001": { records: [], champions: { pgc: champ("b") } },
  });
  const pgc = all.find((r) => r.key === "mostPgcTitles");
  assert.equal(pgc.holder.id, "a");
  assert.deepEqual(pgc.others, ["b"]);
});
