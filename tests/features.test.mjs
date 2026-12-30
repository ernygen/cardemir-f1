import { readFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseHash, formatHash, SCORING_KEYS } from "../urlState.js";

const RANGE = { min: 1950, max: 2026 };

test("url: round trip", () => {
  const st = { season: "2008", tab: "pg", mode: "pgc", round: "18", driver: "", team: "", track: "", scoring: "official" };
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
  assert.equal(parseHash("#s=2008&t=ters", RANGE).tab, "reverse"); // the old name in shared links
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
  assert.equal(s.champions.reverse.id, "c");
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
    "2000": { records: [rec("2000", 5)], champions: { pgc: champ("b"), reverse: champ("c") } },
    "2001": { records: [rec("2001", 5)], champions: { pgc: champ("b"), reverse: champ("a") } },
  };
  const all = allTimeRecords(seasons);
  assert.equal(all.find((r) => r.key === "biggestGain").season, "2000");
  const pgc = all.find((r) => r.key === "mostPgcTitles");
  assert.equal(pgc.holder.id, "b");
  assert.equal(pgc.value, 2);
  seasons["2002"] = { records: [rec("2002", 7)], champions: { pgc: champ("a"), reverse: champ("a") } };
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

// --- alternative scoring ---
import { rescore, SCALES, SCORING_LABELS, pointsFor } from "../scoring.js";
import { computeTable, buildSeason } from "../providers/f1ApiProvider.js";

const withSprint = () => {
  const d = mkSeason("2023", [race()]);
  const sp = computeRound(1, "R1 Sprint", "", [row("c", 1, 1, 8), row("a", 2, 2, 7)], true);
  sp.key = "1S"; sp.sprint = true; sp.seq = 1;
  d.events = [sp, ...d.events]; d.sprints = [sp];
  d.official = { drivers: new Map([["c", { pos: 1, points: 99, wins: 0 }]]), teams: null };
  return d;
};
const pts = (d) => Object.fromEntries(computeTable(d, { metric: "real" }).map((x) => [x.id, x.value]));

test("scoring: official is identity", () => {
  const d = withSprint();
  assert.equal(rescore(d, "official"), d);
});

test("scoring: s2003 scale on GP finish, sprints dropped, official override gone", () => {
  assert.deepEqual(SCALES.s2003, [10, 8, 6, 5, 4, 3, 2, 1]);
  assert.deepEqual(pts(rescore(withSprint(), "s2003")), { a: 10, b: 8, c: 6 });
});

test("scoring: every points system in the menu works and can be shared as a link", () => {
  for (const [k] of SCORING_LABELS.slice(1)) {
    assert.equal(pts(rescore(withSprint(), k)).a, SCALES[k][0]);
    assert.ok(SCORING_KEYS.includes(k), k);
  }
  assert.deepEqual(pts(rescore(withSprint(), "s1950")), { a: 8, b: 6, c: 4 });
});

test("scoring: nosprint keeps official GP points", () => {
  assert.deepEqual(pts(rescore(withSprint(), "nosprint")), { a: 25, b: 18, c: 15 });
});

test("scoring: quali uses qualiPos, wins are poles", () => {
  const d = withSprint();
  d.events.find((e) => !e.sprint).qualiPos = new Map([["b", 1], ["a", 2], ["c", 3]]);
  const t = computeTable(rescore(d, "quali"), { metric: "real" });
  assert.equal(t[0].id, "b");
  assert.equal(t[0].value, 25);
  assert.equal(t[0].wins, 1);
});

test("scoring: quali with no qualiPos → all zero, no NaN", () => {
  const t = computeTable(rescore(withSprint(), "quali"), { metric: "real" });
  assert.ok(t.every((x) => x.value === 0));
});

test("buildSeason stores qualifying positions on GP events", () => {
  const drv = (id) => ({ driverId: id, code: id.toUpperCase(), givenName: id, familyName: id });
  const res = (id, grid, pos) => ({ round: 1, row: { grid: String(grid), position: String(pos), status: "Finished", points: "0", Driver: drv(id), Constructor: { constructorId: "t", name: "T" } } });
  const d = buildSeason("2023", {
    schedJson: { MRData: { RaceTable: { Races: [{ round: "1", raceName: "X GP", date: "2023-01-01", Circuit: { circuitName: "c", circuitId: "c" } }] } } },
    resRows: [res("a", 2, 1), res("b", 1, 2)], sprintRows: [],
    qualiRows: [{ round: 1, row: { position: "1", Driver: drv("b") } }, { round: 1, row: { position: "2", Driver: drv("a") } }],
    driverStd: null, teamStd: null,
  });
  assert.equal(d.events[0].qualiPos.get("b"), 1);
});

// --- chart + profile ---
import { pointsSeries, chartSvg } from "../chart.js";
import { gainStats, driverProfile, careerMates, yearRanges } from "../profile.js";

test("chart: cumulative series, top N by final total", () => {
  const s = pointsSeries(mkSeason("2001", [race(), race()]), { top: 2 });
  assert.equal(s.length, 2);
  assert.deepEqual(s[0], { id: "a", label: "a", teamId: "t_a", points: [25, 50] });
  assert.equal(s[1].id, "b");
  const twins = mkSeason("2001", [race(), race()]);
  for (const e of twins.events) for (const x of e.drivers) if (x.id < "c") x.family = "Schu";
  assert.deepEqual(pointsSeries(twins, { top: 3 }).map((x) => x.label), ["a. Schu", "b. Schu", "c"]);
  const svg = chartSvg(s, ["R1", "R2"], () => "#fff");
  assert.equal((svg.match(/<polyline /g) || []).length, 2);
  assert.match(svg, /data-id="a"/);
});

test("profile: h2h only counts events where both drove for the same team", () => {
  // x and y are teammates in R1; in R2 x moved to team z's car
  const d = mkSeason("2001", [
    [row("x", 2, 1, 25, "t1"), row("y", 1, 2, 18, "t1"), row("z", 3, 3, 15, "t2")],
    [row("z", 1, 1, 25, "t2"), row("x", 2, 2, 18, "t2"), row("y", 3, 3, 15, "t1")],
  ]);
  d.events[0].qualiPos = new Map([["y", 1], ["x", 2], ["z", 3]]);
  d.events[1].qualiPos = new Map([["z", 1], ["x", 2], ["y", 3]]);
  const p = driverProfile(d, "x");
  const vsY = p.h2h.find((h) => h.mate.id === "y");
  const vsZ = p.h2h.find((h) => h.mate.id === "z");
  assert.deepEqual([vsY.races, vsY.race, vsY.quali], [1, [1, 0], [0, 1]]);
  assert.deepEqual([vsZ.races, vsZ.race, vsZ.quali], [1, [0, 1], [0, 1]]);
  assert.equal(p.races.length, 2);
  assert.equal(p.ranks.real, 1);
});

test("profile: the car number of the driver's last event, null when unknown", () => {
  const d = mkSeason("2001", [[{ ...row("x", 1, 1, 25), number: "32" }], [{ ...row("x", 1, 1, 25), number: "19" }]]);
  assert.equal(driverProfile(d, "x").number, "19"); // Schumacher in 1991: 32 at Jordan, then 19 at Benetton
  assert.equal(driverProfile(mkSeason("2001", [race()]), "a").number, null);
});

test("profile: ranks in the qualifying and no-sprint championships, null when the season has none", () => {
  const d = withSprint();
  d.events.find((e) => !e.sprint).qualiPos = new Map([["b", 1], ["a", 2], ["c", 3]]);
  const { ranks } = driverProfile(d, "b");
  assert.deepEqual([ranks.quali, ranks.nosprint], [1, 2]);
  const plain = driverProfile(mkSeason("2001", [race()]), "a").ranks;
  assert.deepEqual([plain.quali, plain.nosprint], [null, null]);
});

test("profile: power rank null without rankings", () => {
  assert.equal(driverProfile(mkSeason("2001", [race()]), "a").ranks.power, null);
});

// --- next race ---
import { nextRace } from "../providers/f1ApiProvider.js";
const sched = [
  { round: 1, name: "A GP", date: "2027-03-07", time: "04:00:00Z" },
  { round: 2, name: "B GP", date: "2027-03-21" },
];

test("nextRace: first future race", () => {
  const n = nextRace(sched, new Date("2027-03-07T05:00:00Z"));
  assert.equal(n.name, "B GP");
  assert.equal(n.date.toISOString(), "2027-03-21T12:00:00.000Z"); // no time → 12:00Z
  assert.equal(nextRace(sched, new Date("2027-03-07T03:00:00Z")).name, "A GP");
});

test("nextRace: finished season → null", () => {
  assert.equal(nextRace(sched, new Date("2027-12-01T00:00:00Z")), null);
});

// --- review fixes ---
test("scoring: historic scale keeps a retired-but-classified scorer", () => {
  const d = mkSeason("2008", [race()]);
  const c = d.events[0].drivers.find((x) => x.id === "c");
  c.classified = false; c.status = "Engine"; // retired near the end, still classified P3 with points
  assert.equal(pts(rescore(d, "s1991")).c, 4);
});

test("scoring: quali — driver without a qualifying entry is not 'classified'", () => {
  const d = mkSeason("2023", [race()]);
  d.events[0].qualiPos = new Map([["a", 1], ["b", 2]]);
  const c = rescore(d, "quali").events[0].drivers.find((x) => x.id === "c");
  assert.equal(c.classified, false);
  assert.equal(c.finish, null);
});

test("chart: ids and codes are escaped", () => {
  const svg = chartSvg([{ id: 'x"y', label: "<b>", teamId: "t", points: [1] }], ["R1"], () => "#fff");
  assert.ok(!svg.includes("<b>") && !svg.includes('x"y'));
});

test("nextRace: a time without Z is still UTC", () => {
  const n = nextRace([{ name: "A", date: "2027-03-07", time: "04:00:00" }], new Date("2027-01-01T00:00:00Z"));
  assert.equal(n.date.toISOString(), "2027-03-07T04:00:00.000Z");
});

test("teamColor: every team since 1991 has its own colour", async () => {
  const { teamColor } = await import("../assets.js");
  const { readdirSync, readFileSync } = await import("node:fs");
  const dir = new URL("../data/", import.meta.url);
  const ids = new Set(readdirSync(dir).filter((f) => /^(199[1-9]|2\d{3})\.json$/.test(f))
    .flatMap((f) => [...readFileSync(new URL(f, dir), "utf8").matchAll(/"constructorId":\s*"(\w+)"/g)].map((m) => m[1])));
  assert.ok(ids.size > 20);
  assert.deepEqual([...ids].filter((id) => teamColor(id) === teamColor("unknown")), []);
});

test("profile: all teammates of a career are added up, latest first", () => {
  const h = (id, races, quali, race) => ({ mate: { id }, races, quali, race });
  const m = careerMates([
    { year: "2005", h2h: [h("a", 10, [6, 4], [3, 2])] },
    { year: "2006", h2h: [h("b", 5, [1, 4], [0, 1]), h("a", 8, [2, 6], [1, 1])] },
    { year: "2003", h2h: [h("a", 1, [1, 0], [0, 0])] },
    { year: "2007", h2h: [h("c", 1, [0, 1], [0, 0])] },
  ]);
  assert.deepEqual(m.map((x) => x.mate.id), ["c", "a", "b"]);
  assert.deepEqual([m[1].races, m[1].quali, m[1].race, yearRanges(m[1].years)], [19, [9, 10], [4, 3], "2003, 2005–2006"]);
});

test("our championships use the points of their year", () => {
  assert.deepEqual([1955, 1960, 1985, 2002, 2003, 2009, 2010, 2026].map((y) => pointsFor(y).slice(0, 2).join()),
    ["8,6", "8,6", "9,6", "10,6", "10,8", "10,8", "25,18", "25,18"]);
  assert.deepEqual([pointsFor(1959).length, pointsFor(1960).length], [5, 6]);
  assert.deepEqual([pointsFor("2021", true), pointsFor("2022", true)[0]], [[3, 2, 1], 8]);
});
test("a 2003 season built from raw data scores PGC, PGNS and Reverse on the 10 point scale", async () => {
  const { buildSeason } = await import("../providers/f1ApiProvider.js");
  const { readFile } = await import("node:fs/promises");
  const d = buildSeason("2003", JSON.parse(await readFile(new URL("../data/2003.json", import.meta.url), "utf8")));
  const ev = d.events[0];
  assert.equal(Math.max(...ev.reverse.values()), 10);
  assert.equal(Math.max(...ev.pgns.values()), 10);
  assert.ok(Math.abs([...ev.pgcSplit.values()].reduce((a, b) => a + b, 0) - 39) < 1e-9);
  assert.equal(Math.max(...rescore(d, "quali").events[0].drivers.map((x) => x.realPoints)), 10);
});

test("gainStats: counts gained and lost events, skips retirements, first best event wins", () => {
  const ev = (key, gain, classified = true) => ({ key, drivers: [{ id: "a", gain, classified }] });
  const s = gainStats({ events: [ev("1", -2), ev("2", 5), ev("3", 0), ev("4", 5), ev("5", null, false)] }, "a");
  assert.deepEqual([s.up, s.down, s.best.ev.key, s.best.value], [2, 1, "2", 5]);
  assert.equal(gainStats({ events: [ev("1", null, false)] }, "a").best, null);
});

test("teamColor: the livery of that year, visible on the dark page", async () => {
  const { teamColor } = await import("../assets.js");
  assert.notEqual(teamColor("mclaren", 1999), teamColor("mclaren", 2026));
  assert.equal(teamColor("mclaren", "2017"), teamColor("mclaren"));
  assert.notEqual(teamColor("sauber", 2014), teamColor("sauber", 2015)); // the last year still has the old colour
  const lum = (h) => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 2.2).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
  for (let y = 1991; y <= 2026; y++) {
    const ids = new Set([...readFileSync(new URL(`../data/${y}.json`, import.meta.url), "utf8").matchAll(/"constructorId":\s*"(\w+)"/g)].map((m) => m[1]));
    for (const id of ids) assert.ok((lum(teamColor(id, y)) + 0.05) / 0.054 > 2.5, `${id} ${y}`);
  }
});

test("2027: the saved calendar shows until the API has one, then the API wins", async () => {
  const { loadSeason } = await import("../providers/f1ApiProvider.js");
  const saved = readFileSync(new URL("../data/calendar-2027.json", import.meta.url), "utf8");
  const api = { MRData: { total: "0", RaceTable: { Races: [] } } };
  const real = globalThis.fetch;
  const ok = (body) => ({ ok: true, status: 200, json: async () => body });
  globalThis.fetch = async (url) => String(url).includes("api.jolpi.ca") ? ok(api)
    : String(url).endsWith("calendar-2027.json") ? ok(JSON.parse(saved)) : { ok: false, status: 404 };
  try {
    const d = await loadSeason("2027");
    assert.equal(d.schedule.length, 24);
    assert.equal(d.schedule.filter((s) => s.sprint).length, 10);
    assert.deepEqual(d.schedule.map((s) => s.round), [...Array(24).keys()].map((i) => i + 1));
    assert.deepEqual(d.schedule.map((s) => s.date), d.schedule.map((s) => s.date).sort());
    assert.equal(d.events.length, 0);
    api.MRData.RaceTable.Races = JSON.parse(saved).MRData.RaceTable.Races.slice(0, 3);
    assert.equal((await loadSeason("2027")).schedule.length, 3);
  } finally { globalThis.fetch = real; }
});

test("trackStats: a shared win counts for both drivers but is one race", async () => {
  const { trackStats } = await import("../trackStats.js");
  const s = trackStats([[1951, 1, "a", "x", 1, "A"], [1951, 1, "b", "x", 7, "A"], [1990, 3, "a", "y", 1, "A"], [1991, 3, "c", "y", 12, "A"]]);
  assert.deepEqual([s.races, s.first, s.last, s.fromFirst, s.back[2]], [3, 1951, 1991, 2, "c"]);
  assert.deepEqual(s.drivers.map((x) => [x.id, x.wins, x.teamId]), [["a", 2, "y"], ["c", 1, "y"], ["b", 1, "x"]]);
  assert.deepEqual(s.teams.map((x) => [x.id, x.wins]), [["y", 2], ["x", 1]]);
});

test("url: a circuit has its own page, only under Tracks", () => {
  assert.equal(parseHash("#t=tracks&k=red_bull_ring", RANGE).track, "red_bull_ring");
  assert.equal(parseHash("#t=drivers&k=monza", RANGE).track, "");
  assert.equal(formatHash({ tab: "tracks", track: "monza" }), "#t=tracks&k=monza");
});

test("circuits: every circuit of the saved seasons has facts and winners, as the saved results have them", async () => {
  const { CIRCUITS } = await import("../data/circuits.js");
  const { TRACKS } = await import("../data/trackWinners.js");
  for (let y = 1991; y <= 2026; y++) {
    const raw = JSON.parse(readFileSync(new URL(`../data/${y}.json`, import.meta.url), "utf8"));
    const won = new Map(raw.resRows.filter((r) => r.row.position === "1").map((r) => [r.round, r.row.Driver.driverId]));
    for (const r of raw.schedJson.MRData.RaceTable.Races) {
      const id = r.Circuit.circuitId;
      assert.ok(CIRCUITS[id], id);
      if (won.has(Number(r.round))) assert.ok(TRACKS.wins[id].some((w) => w[0] === y && w[1] === Number(r.round) && w[2] === won.get(Number(r.round))), `${id} ${y}`);
    }
  }
  for (const w of Object.values(TRACKS.wins).flat()) assert.ok(TRACKS.drivers[w[2]] && TRACKS.teams[w[3]], w.join());
});

test("topWins: names the driver with most wins, both when two share it, and counts them when more do", async () => {
  const { topWins } = await import("../trackStats.js");
  const name = (id) => id.toUpperCase(), d = (...w) => w.map((wins, i) => ({ id: "abcd"[i], wins }));
  assert.equal(topWins(d(5, 3), name), "A, 5 wins");
  assert.equal(topWins(d(5, 5, 1), name), "A and B, 5 wins each");
  assert.equal(topWins(d(2, 2, 2, 1), name), "3 drivers, 2 wins each");
  assert.equal(topWins(d(1), name), "A, 1 win");
  assert.equal(topWins(d(1, 1, 1), name), "3 different winners");
  assert.equal(topWins([], name), "");
});

test("circuits: every circuit has a drawing", async () => {
  const { CIRCUITS } = await import("../data/circuits.js");
  for (const id of Object.keys(CIRCUITS)) assert.match(readFileSync(new URL(`../images/tracks/${id}.svg`, import.meta.url), "utf8"), /viewBox="0 0 400 300"/, id);
});

test("layouts: the drawing of the year, and the years of each layout", async () => {
  const { layoutIn, layouts } = await import("../trackStats.js");
  const { CIRCUITS, OLD_LAYOUTS } = await import("../data/circuits.js");
  const at = (id, y) => layoutIn(id, OLD_LAYOUTS[id], y);
  assert.deepEqual([at("bahrain", 2010), at("bahrain", 2012), at("spa", 1970), at("spa", 2027), at("suzuka", 1991), at("kyalami", 1980), at("kyalami", 1992)],
    ["bahrain_2010", "bahrain", "spa_1950", "spa", "suzuka", "", "kyalami"]);
  assert.deepEqual(layouts("bahrain", OLD_LAYOUTS.bahrain, [2004, 2009, 2010, 2012, 2019, 2020, 2020, 2021]).map((x) => [x.file, x.years]),
    [["bahrain", "2004 to 2009, 2012 to 2019, 2021"], ["bahrain_2020", "2020"], ["bahrain_2010", "2010"]]);
  for (const [id, old] of Object.entries(OLD_LAYOUTS)) {
    assert.ok(CIRCUITS[id], id);
    for (const [file, km] of old) if (file) assert.ok(km > 0 && readFileSync(new URL(`../images/tracks/${file}.svg`, import.meta.url), "utf8").includes('viewBox="0 0 400 300"'), file);
  }
});

test("circuits: every circuit has a photo, saved here except the two without a free one", async () => {
  const { CIRCUITS } = await import("../data/circuits.js");
  const { trackPhoto } = await import("../assets.js");
  const away = Object.keys(CIRCUITS).filter((id) => trackPhoto(id).startsWith("https:"));
  assert.deepEqual(away, ["jeddah", "madring"]);
  for (const id of Object.keys(CIRCUITS)) if (!away.includes(id)) assert.ok(readFileSync(new URL(`../${trackPhoto(id)}`, import.meta.url)).length > 5000, id);
});
