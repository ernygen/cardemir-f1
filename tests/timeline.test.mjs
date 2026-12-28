import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { TEAMS, realTimeline, setYears, removeBar, moveOut, moveTo, moveRow, setName, nameOf, addTeam, missing, teamsIn, findBar, readTimeline, writeTimeline } from "../timelineRules.js";
import { NAMED_LOGOS } from "../data/teams.js";
import { teamLogo } from "../assets.js";

const real = realTimeline();
const row = (rows, id) => rows.find((r) => r.bars.some((b) => b.id === id)).bars.map((b) => `${b.id} ${b.from}-${b.to}`);

test("real history has the teams of the saved results, every season", () => {
  for (let y = 1996; y <= 2026; y++) {
    const ids = [...readFileSync(new URL(`../data/${y}.json`, import.meta.url), "utf8").matchAll(/"constructorId":"(\w+)"/g)].map((m) => m[1]);
    const saved = [...new Set(ids)].filter((id) => id !== "spyker_mf1").sort(); // Midland's last races of 2006
    assert.deepEqual(teamsIn(real, y).map((b) => TEAMS.get(b.id).team).sort(), saved, String(y));
  }
});

test("every real team has a logo file", () => {
  for (const t of TEAMS.values()) if (t.team) assert.ok(existsSync(new URL("../" + teamLogo(t.to, t.team), import.meta.url)), t.id);
});

test("logos of teams that never raced and of new names: every file is used and has a credit", () => {
  const logos = [...[...TEAMS.values()].map((t) => t.logo).filter(Boolean), ...NAMED_LOGOS.values()];
  for (const l of logos) assert.ok(existsSync(new URL(`../images/${l}`, import.meta.url)), l);
  const files = ["teams-never", "teams-named"].flatMap((d) => readdirSync(new URL(`../images/${d}/`, import.meta.url)).map((f) => `${d}/${f}`));
  assert.deepEqual(files.filter((f) => !logos.includes(f)), []);
  const credits = readFileSync(new URL("../images/drivers/credits.html", import.meta.url), "utf8");
  for (const f of files) assert.ok(credits.includes(f), f);
});

test("longer: takes the next team's seasons, swallowed teams go to the list", () => {
  const rows = setYears(real, "jordan", 1996, 2010);
  assert.deepEqual(row(rows, "jordan").slice(0, 2), ["jordan 1996-2010", "force_india 2011-2018"]);
  assert.deepEqual(missing(rows).filter((t) => t.team).map((t) => t.id), ["mf1", "spyker"]);
  assert.deepEqual(row(real, "jordan")[0], "jordan 1996-2005"); // the old timeline is untouched, for undo
});

test("shorter leaves a gap, years stay inside the timeline", () => {
  assert.deepEqual(row(setYears(real, "jordan", 1996, 2003), "jordan").slice(0, 2), ["jordan 1996-2003", "mf1 2006-2006"]);
  assert.deepEqual(row(setYears(real, "toyota", 1900, 2100), "toyota"), ["toyota 1996-2026"]);
  assert.equal(setYears(real, "toyota", 2010, 2005), real);
});

test("own row, removing and bringing back", () => {
  const both = setYears(moveOut(real, "force_india"), "jordan", 1996, 2018);
  assert.ok(findBar(both, "force_india") && findBar(both, "jordan").to === 2018);
  assert.equal(removeBar(real, "toyota").length, real.length - 1);
  assert.deepEqual(row(addTeam(removeBar(real, "spyker"), "spyker"), "spyker"), row(real, "spyker")); // years free: old place
  assert.deepEqual(row(addTeam(setYears(real, "jordan", 1996, 2010), "mf1"), "mf1"), ["mf1 2006-2006"]); // taken: own row
  // the first team of a row moves out and another comes back: row ids stay different
  const again = addTeam(moveOut(real, "jordan"), "x-prodrive");
  assert.equal(new Set(again.map((r) => r.id)).size, again.length);
  assert.ok(readTimeline(writeTimeline(again)));
});

test("another row: only where the years are free; new place for a team or a whole row", () => {
  const ids = (rows) => rows.map((r) => r.id);
  assert.deepEqual(row(moveTo(real, "toyota", "ligier"), "toyota"), ["ligier 1996-1996", "prost 1997-2001", "toyota 2002-2009"]);
  assert.equal(moveTo(real, "toyota", "ligier").length, real.length - 1); // its own row is gone
  assert.equal(moveTo(real, "toyota", "ferrari"), real);
  assert.equal(moveTo(real, "toyota", "toyota"), real);
  assert.deepEqual(ids(moveOut(real, "haas", "mclaren")).slice(0, 3), ["ferrari", "haas", "mclaren"]);
  assert.deepEqual(ids(moveOut(real, "jordan", "ferrari")).slice(0, 2), ["jordan+", "ferrari"]); // the others stay in the old row
  assert.equal(moveOut(real, "haas", "haas"), real);
  assert.equal(moveOut(real, "haas", "cadillac"), real);
  assert.deepEqual(ids(moveRow(real, "mercedes", -1)).slice(1, 4), ["mclaren", "tyrrell", "williams"]);
  assert.equal(moveRow(real, "ferrari", -1), real);
  assert.equal(moveRow(real, "cadillac", 1), real);
  for (const rows of [moveTo(real, "toyota", "ligier"), moveOut(real, "jordan", "ferrari")]) assert.deepEqual(readTimeline(writeTimeline(rows)), rows);
});

test("a new name stays with the team, empty gives the real one back", () => {
  const rows = setName(real, "honda", "  Honda Racing ");
  assert.equal(nameOf(findBar(rows, "honda")), "Honda Racing");
  assert.equal(nameOf(findBar(real, "honda")), "Honda");
  for (const next of [setYears(rows, "honda", 2006, 2026), moveOut(rows, "honda"), readTimeline(writeTimeline(rows))]) assert.equal(nameOf(findBar(next, "honda")), "Honda Racing");
  assert.deepEqual(setName(rows, "honda", " "), real);
  assert.deepEqual(setName(rows, "honda", "Honda"), real);
  assert.equal(findBar(setName(real, "honda", "x".repeat(99)), "honda").name.length, 40);
});

test("files: a saved one opens the same, a wrong one is refused", () => {
  assert.deepEqual(readTimeline(writeTimeline(real)), real);
  const bars = (...b) => JSON.stringify({ rows: [{ id: "a", bars: b }] });
  const ok = { id: "jordan", from: 1996, to: 2000 };
  assert.ok(readTimeline(bars(ok)));
  for (const bad of ["", "null", "{}", '{"rows":[null]}', bars(), bars(null), bars(ok, ok), bars({ ...ok, id: "<img>" }), bars({ ...ok, to: 2099 }), bars({ ...ok, from: "1996" }), bars({ ...ok, name: 5 }), bars({ ...ok, name: " " }), bars({ ...ok, name: "x".repeat(41) }), bars(ok, { id: "mf1", from: 1999, to: 2001 })]) assert.equal(readTimeline(bad), null, bad);
});
