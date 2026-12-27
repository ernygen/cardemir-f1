import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildSeason, computeTable } from "../providers/f1ApiProvider.js?v=14";
import { sized, teamLogo, flagCode } from "../assets.js";
import { pointsSeries, chartSvg } from "../chart.js";
import { teamProfile } from "../profile.js";
import { example, EXPLAIN } from "../explain.js";
import { parseHash, formatHash } from "../urlState.js";
import { seasonSummary } from "../summary.js";

const raw = (y) => JSON.parse(readFileSync(new URL(`../data/${y}.json`, import.meta.url), "utf8"));
const d26 = buildSeason("2026", raw(2026));

test("sized: every image source is asked for the size it is shown at", () => {
  assert.equal(sized("https://x/c_scale,w_440/q_auto/v1/a.webp", 56), "https://x/c_scale,w_56/q_auto/v1/a.webp");
  assert.equal(sized("https://x/a.png.transform/1col/image.png", 112), "https://x/a.png.transform/2col/image.png");
  assert.equal(sized("https://thumb.wikimedia.org/w/thumb/e/ed/J.jpg/500px-J.jpg?u=1", 112), "https://thumb.wikimedia.org/w/thumb/e/ed/J.jpg/120px-J.jpg?u=1");
  assert.equal(sized("https://thumb.wikimedia.org/w/thumb/e/ed/J.png/330px-J.png", 800), "https://thumb.wikimedia.org/w/thumb/e/ed/J.png/330px-J.png"); // never larger than saved
  assert.equal(sized("https://upload.wikimedia.org/wikipedia/commons/0/04/A_%28b%29.JPG?u=1", 56), "https://thumb.wikimedia.org/wikipedia/commons/thumb/0/04/A_%28b%29.JPG/120px-A_%28b%29.JPG");
  assert.equal(sized("https://upload.wikimedia.org/wikipedia/commons/0/04/A.svg", 56), "https://upload.wikimedia.org/wikipedia/commons/0/04/A.svg");
  assert.equal(sized("./hirakawa.png", 56), "./hirakawa.png");
});

test("teamLogo: white F1 SVG for current teams, our own symbol for every older team in the saved seasons", () => {
  assert.match(teamLogo(2026, "audi").src, /2026audilogowhite\.svg$/);
  assert.match(teamLogo(2025, "sauber").src, /2025kicksauberlogowhite\.svg$/);
  assert.match(teamLogo(2008, "ferrari").src, /2024ferrarilogowhite\.svg$/);
  assert.equal(teamLogo(2008, "ferrari").white, true);
  assert.match(teamLogo(2006, "spyker_mf1").src, /teams\/mf1\.svg$/);
  assert.match(teamLogo(1995, "minardi").src, /minardi_1997\.svg$/);
  assert.match(teamLogo(2004, "minardi").src, /minardi\.svg$/);
  assert.deepEqual(teamLogo(2003, "jaguar"), { src: "./images/teams/jaguar.svg", white: true, own: true });
  assert.equal(teamLogo(1985, "osella"), null);
  for (const f of readdirSync(new URL("../data/", import.meta.url)).filter((f) => /^\d{4}\.json$/.test(f))) {
    for (const { row } of raw(f.slice(0, 4)).resRows) assert.ok(teamLogo(f.slice(0, 4), row.Constructor.constructorId), row.Constructor.constructorId);
  }
  for (const f of readdirSync(new URL("../images/teams/", import.meta.url))) assert.ok(teamLogo(2005, f.replace(/(_\d{4})?\.svg$/, "")).own, f);
});

test("flags: every nationality and race country in the saved seasons has one", () => {
  const dir = new URL("../data/", import.meta.url);
  const all = new Set();
  for (const f of readdirSync(dir).filter((f) => /^\d{4}\.json$/.test(f))) {
    const r = raw(f.slice(0, 4));
    for (const { row } of [...r.resRows, ...r.sprintRows]) { all.add(row.Driver.nationality); all.add(row.Constructor.nationality); }
    for (const x of r.schedJson.MRData.RaceTable.Races) all.add(x.Circuit.Location.country);
  }
  assert.deepEqual([...all].filter((x) => !flagCode(x)), []);
});

test("season data carries nationality and country", () => {
  assert.equal(computeTable(d26)[0].nat, "Italian");
  assert.equal(d26.schedule[0].country, "Australia");
  assert.equal(d26.teamNat.ferrari, "Italian");
});

test("chart: any championship; the last point equals the table, negatives stay inside the drawing", () => {
  for (const o of [{ metric: "pg" }, { metric: "pgc" }, { metric: "pgc", split: false }, { metric: "ters" }, { metric: "power" }, { metric: "pg", who: "teams" }]) {
    const t = computeTable(d26, o);
    for (const s of pointsSeries(d26, o)) assert.ok(Math.abs(s.points.at(-1) - t.find((x) => x.id === s.id).value) < 1e-6, JSON.stringify(o));
  }
  const svg = chartSvg([{ id: "a", label: "A", teamId: "t", points: [-5, 3] }], ["R1", "R2"], () => "#fff", 800);
  const ys = svg.match(/points="([^"]+)"/)[1].split(" ").map((p) => Number(p.split(",")[1]));
  assert.ok(ys.every((y) => y >= 0 && y <= 380));
});

test("url: team page", () => {
  const r = { min: 1950, max: 2026 };
  assert.equal(parseHash(formatHash({ season: "2008", tab: "teams", team: "bmw_sauber" }), r).team, "bmw_sauber");
  assert.equal(parseHash("#c=<b>", r).team, "");
});

test("teamProfile: both cars per race, points add up to the table", () => {
  const p = teamProfile(d26, "mercedes");
  assert.equal(p.ranks.real, 1);
  assert.deepEqual(p.drivers.map((x) => x.id), ["antonelli", "russell"]);
  assert.equal(p.races.length, d26.events.length);
  assert.equal(p.races.reduce((a, r) => a + r.points, 0), computeTable(d26, { who: "teams" })[0].value);
  // a driver who changed teams counts only the races for this one
  assert.equal(teamProfile(d26, "nope").races.length, 0);
});

test("summary: team rows for the team page history", () => {
  const s = seasonSummary(d26);
  assert.equal(s.teams[0].id, "mercedes");
  assert.equal(s.teams[0].ranks.real, 1);
  assert.equal(s.drivers[0].nat, "Italian");
});

test("explain: every championship has text, and an example from a real race", () => {
  const ev = d26.rounds.at(-1);
  for (const k of ["pg", "pgnn", "pgc", "pgns", "ters", "power"]) {
    assert.ok(EXPLAIN[k].idea && EXPLAIN[k].points, k);
    assert.ok(example(k, ev).length > 20, k);
  }
  const mk = (id, grid, finish) => ({ id, name: id, grid, finish, gain: grid - finish, classified: true });
  const a = mk("A", 8, 3), b = mk("B", 9, 4), c = mk("C", 1, 6);
  const tie = { name: "X", drivers: [a, b, c], byGain: [a, b, c], pgcSplit: new Map([["A", 21.5], ["B", 21.5], ["C", 15]]), pgns: new Map([["A", 25], ["B", 18], ["C", 15]]) };
  assert.match(example("pgc", tie), /A and B both gained 5.*21\.5 points each/);
  assert.match(example("pgns", tie), /A.*25.*B.*18/);
  assert.match(example("pgnn", tie), /C.*−5.*0/);
  assert.equal(example("power", { name: "X", powerList: [], drivers: [], byGain: [] }), "");
});
