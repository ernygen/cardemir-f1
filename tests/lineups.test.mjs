import test from "node:test";
import assert from "node:assert/strict";
import { TEAMS, realTimeline, setYears, removeBar, addTeam, writeTimeline } from "../timelineRules.js";
import { RACED, allLineups, careers, seasons, place, release, seats, checkLineups, readAll } from "../lineupRules.js";

const real = realTimeline();
const none = allLineups(real, {});

test("real timeline: nearly everyone drives for their real team, nobody twice, no seat empty", () => {
  let other = 0;
  for (const [y, lineup] of Object.entries(none)) {
    assert.equal(new Set(seats(lineup)).size, seats(lineup).length, y);
    for (const [team, pair] of Object.entries(lineup)) for (const d of pair) {
      assert.ok(d, `${y} ${team}`);
      if (RACED[y].get(d).teamId !== TEAMS.get(team).team) other++;
    }
  }
  assert.ok(other < 12, `${other} elsewhere`); // teams whose second driver ended the season somewhere else
  assert.deepEqual(none[2008].ferrari.sort(), ["massa", "raikkonen"]);
});

test("a team that is gone: its drivers have no seat; a longer team has the drivers of the one it replaced", () => {
  const rows = setYears(removeBar(real, "jordan"), "ligier", 1996, 2001);
  const all = allLineups(rows, {});
  assert.ok(!seats(all[1996]).includes("barrichello"));
  assert.ok(all[1997]["stewart"].includes("barrichello")); // his real next team exists
  assert.ok(all[1997].ligier.includes("panis"));
});

test("a driver Eren placed stays there while he stayed in reality too, and later seasons follow", () => {
  const saved = { 2007: place(none[2007], "ferrari", 0, "hamilton") };
  const all = allLineups(real, saved);
  assert.ok(all[2008].ferrari.includes("hamilton"));
  assert.ok(!all[2013].ferrari.includes("hamilton") && all[2013].mercedes.includes("hamilton"));
});

test("a row that goes on under another name keeps its driver", () => {
  const rows = setYears(real, "red_bull", 2005, 2020).map((r) => (r.id === "jordan" ? { ...r, bars: r.bars.filter((b) => b.id !== "aston_martin") } : r.id === "stewart" ? { ...r, bars: [...r.bars, { id: "aston_martin", from: 2021, to: 2026 }] } : r));
  assert.ok(allLineups(rows, {})[2021].aston_martin.includes("max_verstappen"));
});

test("place swaps two seated drivers, release empties a seat, a team that is new in a saved season is empty", () => {
  const l = { a: ["x", "y"], b: ["z", null] };
  assert.deepEqual(place(l, "a", 0, "z"), { a: ["z", "y"], b: ["x", null] });
  assert.deepEqual(place(l, "b", 1, "new"), { a: ["x", "y"], b: ["z", "new"] });
  assert.deepEqual(release(l, "y"), { a: ["x", null], b: ["z", null] });
  assert.deepEqual(allLineups(addTeam(real, "x-usf1"), { 2010: none[2010] })[2010]["x-usf1"], [null, null]);
});

test("files: with and without line-ups; a wrong one is refused", () => {
  const file = (lineups) => JSON.stringify({ ...JSON.parse(writeTimeline(real)), lineups });
  assert.deepEqual(readAll(writeTimeline(real)), { rows: real });
  assert.deepEqual(readAll(file({ 2008: none[2008] })).saved[2008], none[2008]);
  for (const bad of [null, [], { 1950: {} }, { 2008: null }, { 2008: { nobody: [null, null] } }, { 2008: { ferrari: ["massa"] } }, { 2008: { ferrari: ["massa", "massa"] } }, { 2008: { ferrari: ["<b>", null] } }]) assert.equal(checkLineups(bad), null, JSON.stringify(bad));
  assert.equal(readAll("nope"), null);
  assert.equal(readAll(file({ 1950: {} })), null);
});

test("a team that never raced gets the best drivers without a seat, and keeps them", () => {
  const rows = setYears(addTeam(removeBar(real, "toro_rosso"), "x-usf1"), "x-usf1", 2008, 2010);
  const all = allLineups(rows, {});
  assert.ok(all[2008]["x-usf1"].includes("vettel"));
  assert.ok(all[2009]["x-usf1"].includes(all[2008]["x-usf1"].find((d) => d !== "vettel")));
  assert.ok(all[2009].red_bull.includes("vettel")); // his real move
});

test("careers: a new bar for another team or after a year out, sorted by debut, then by length", () => {
  const c = careers({ 1996: { a: ["short", "x"] }, 1997: { a: ["x", null], b: ["late", null] }, 1998: { a: [null, null], b: ["x", null] }, 1999: { b: [null, null] }, 2000: { b: ["x", null] } });
  assert.deepEqual([...c.keys()], ["x", "short", "late"]);
  assert.deepEqual(c.get("x"), [{ team: "a", from: 1996, to: 1997 }, { team: "b", from: 1998, to: 1998 }, { team: "b", from: 2000, to: 2000 }]);
  assert.equal(seasons(c.get("x")), 4);
});
