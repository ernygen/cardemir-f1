import test from "node:test";
import assert from "node:assert/strict";
import { TEAMS, realTimeline, removeBar, addTeam, moveOut, setName, setYears } from "../timelineRules.js";
import { allLineups } from "../lineupRules.js";
import { allSeasons, allTime, carOrders, checkResults, carsOf, driverSkill, engineRating, power, realEngine, swap } from "../resultRules.js";

const rows = realTimeline(), lineups = allLineups(rows, {}), seasons = allSeasons(rows, lineups, {});

test("every season: all drivers in every race once, points add up, the best first", () => {
  for (const [y, s] of Object.entries(seasons)) {
    const grid = Object.values(lineups[y]).flat().filter(Boolean).sort();
    for (const r of s.races) assert.deepEqual([...r.order, ...r.out].sort(), grid, `${y} ${r.name}`);
    assert.equal(s.drivers.reduce((n, d) => n + d.wins, 0), s.races.length);
    assert.equal(s.drivers.reduce((n, d) => n + d.points, 0), s.teams.reduce((n, t) => n + t.points, 0));
    s.drivers.slice(1).forEach((d, i) => assert.ok(d.points <= s.drivers[i].points));
  }
  const s = seasons[1996], first = s.races[0].order;
  assert.equal(s.races.reduce((n, r) => n + [10, 6, 4, 3, 2, 1].slice(0, r.order.length).reduce((a, b) => a + b, 0), 0), s.drivers.reduce((n, d) => n + d.points, 0));
  assert.equal(s.drivers.find((d) => d.id === first[0]).results[0], 1);
});

test("with the real teams and line-ups the results look like the real ones", () => {
  const real = { 1998: "hakkinen", 2000: "michael_schumacher", 2004: "michael_schumacher", 2006: "alonso", 2015: "hamilton", 2022: "max_verstappen", 2023: "max_verstappen" };
  const same = Object.entries(real).filter(([y, d]) => seasons[y].drivers[0].id === d).length;
  assert.ok(same >= 5, `${same} of 7`);
  assert.ok(driverSkill("michael_schumacher", 1996) > driverSkill("rosset", 1996));
});

test("the same input gives the same season, another seed another one, an order of his own moves the teams", () => {
  assert.deepEqual(allSeasons(rows, lineups, {})[2010], seasons[2010]);
  assert.notDeepEqual(allSeasons(rows, lineups, { 2010: { seed: 1 } })[2010].drivers, seasons[2010].drivers);
  const order = carOrders(rows, lineups, {})[2010].map((c) => c.id).reverse(), last = order[0];
  const own = allSeasons(rows, lineups, { 2010: { order } })[2010];
  assert.ok(own.teams.findIndex((t) => t.id === last) < seasons[2010].teams.findIndex((t) => t.id === last));
  assert.deepEqual(allSeasons(rows, lineups, { 2010: { order: order.slice(1) } })[2010], seasons[2010]); // not this grid any more
});

test("a car follows its two real drivers only when its own team is not here", () => {
  const moved = allLineups(rows, {});
  for (const y of [2013, 2014]) [moved[y].mclaren, moved[y].mercedes] = [moved[y].mercedes, moved[y].mclaren];
  const car = (cars, y, id) => cars[y].find((c) => c.id === id).cars.join("+");
  assert.equal(car(carOrders(rows, moved, {}), 2013, "mercedes"), "mercedes");
  const gone = removeBar(rows, "mercedes");
  for (const y in moved) delete moved[y].mercedes;
  const cars = carOrders(gone, moved, {});
  assert.equal(car(cars, 2013, "mclaren"), "mercedes"); // better than its own that year
  assert.equal(car(cars, 2025, "mclaren"), "mclaren"); // and its own is better here
  const honda = addTeam(gone, "x-hitech"), other = allLineups(honda, {});
  other[2026]["x-hitech"] = ["russell", "antonelli"];
  assert.equal(car(carOrders(honda, other, {}), 2026, "x-hitech"), "mercedes");
});

test("a race changed by hand counts, also a retired driver; one of another grid does not", () => {
  const r = seasons[2000].races[0], own = swap(r, r.order[0], r.out[0]);
  const s = allSeasons(rows, lineups, { 2000: { races: { 1: own } } })[2000];
  assert.equal(s.races[0].order[0], r.out[0]);
  assert.ok(s.races[0].mine && s.races[0].out.includes(r.order[0]));
  assert.deepEqual(allSeasons(rows, lineups, { 2000: { races: { 1: { order: r.order, out: [] } } } })[2000], seasons[2000]);
});

test("all-time totals", () => {
  const all = allTime(seasons);
  assert.equal(all.drivers.reduce((n, d) => n + d.titles, 0), 31);
  assert.equal(all.teams.reduce((n, t) => n + t.titles, 0), 31);
  assert.ok(all.drivers[0].titles >= all.drivers[1].titles);
});

test("saved results: a right one passes, wrong ones are refused", () => {
  const good = { 2000: { seed: 2, order: ["ferrari"], cars: { jordan: ["ferrari", "minardi"] }, engines: { jordan: "bmw" }, races: { 1: { order: ["hakkinen"], out: [] } } } };
  assert.deepEqual(checkResults(good), good);
  for (const bad of [null, [], { 1950: {} }, { 2000: 1 }, { 2000: { seed: "1" } }, { 2000: { order: ["<b>"] } }, { 2000: { cars: { ferrari: ["mercedes"] } } }, { 2000: { cars: { x: [] } } }, { 2000: { engines: { ferrari: "steam" } } }, { 2000: { engines: { ferrari: "toString" } } }, { 2000: { cars: { ferrari: "ferrari" } } }, { 2000: { races: { 99: { order: [], out: [] } } } }, { 2000: { races: { 1: { order: ["x"], out: [] } } } }]) assert.equal(checkResults(bad), null, JSON.stringify(bad));
});

test("Lotus F1 has the Lotus Racing car, Brawn the Mercedes one", () => {
  const here = setYears(setYears(moveOut(removeBar(removeBar(rows, "lotus_racing"), "mercedes"), "lotus_f1"), "lotus_f1", 2010, 2014), "brawn", 2009, 2012);
  const cars = carOrders(here, allLineups(here, {}), {}), car = (y, id) => cars[y].find((c) => c.id === id).cars.join("+");
  for (const y of [2010, 2011]) assert.equal(car(y, "lotus_f1"), "lotus_racing", `${y}`);
  for (const y of [2010, 2011, 2012]) assert.equal(car(y, "brawn"), "mercedes", `${y}`);
  assert.equal(car(2009, "brawn"), "brawn");
});

test("two teams can have the same car, and a team the average of two", () => {
  const cars = { minardi: ["ferrari"], jordan: ["ferrari", "minardi"] };
  const list = carOrders(rows, lineups, { 2000: { cars } })[2000], of = (id) => list.find((c) => c.id === id);
  assert.equal(of("minardi").power, of("ferrari").power);
  assert.equal(power(2000, cars.jordan), (power(2000, ["ferrari"]) + power(2000, ["minardi"])) / 2);
  assert.equal(of("jordan").engine, "ferrari"); // one engine: that of the first car
  assert.deepEqual(of("mclaren").cars, ["mclaren"]);
  list.slice(1).forEach((c, i) => assert.ok(c.power <= list[i].power));
});

test("BMW has the Mercedes car, Jaguar the Red Bull one, Aston Martin Red Bull the average; the real years stay real", () => {
  for (const y in lineups) for (const c of carOrders(rows, lineups, {})[y]) assert.deepEqual(c.cars, [TEAMS.get(c.id).team], `${y} ${c.id}`);
  let here = setYears(moveOut(rows, "bmw_sauber"), "bmw_sauber", 2006, 2026);
  here = setYears(moveOut(removeBar(here, "red_bull"), "jaguar"), "jaguar", 2000, 2026);
  const list = carOrders(here, allLineups(here, {}), {}), of = (y, id) => list[y].find((c) => c.id === id).cars;
  assert.deepEqual(of(2014, "bmw_sauber"), ["mercedes"]);
  assert.deepEqual(of(2014, "mercedes"), ["mercedes"]);
  assert.deepEqual(of(2008, "bmw_sauber"), ["bmw_sauber"]);
  assert.deepEqual(of(2010, "jaguar"), ["red_bull"]);
  assert.deepEqual(of(2023, "aston_martin"), ["red_bull", "aston_martin"]);
});

test("Red Bull Sauber has the average of Red Bull and the real Sauber of that year", () => {
  const named = setName(rows, "red_bull", "Red Bull Sauber"), list = carOrders(named, lineups, {});
  for (const [y, sauber] of [[2005, "sauber"], [2008, "bmw_sauber"], [2014, "sauber"], [2020, "alfa"]]) assert.deepEqual(list[y].find((c) => c.id === "red_bull").cars, ["red_bull", sauber], `${y}`);
});

test("every real car has an engine with a rating, and with it the power does not change", () => {
  for (const y in lineups) for (const team of carsOf(y)) {
    const engine = realEngine(team, +y);
    assert.ok(engineRating(engine, y) > 0, `${y} ${team} ${engine}`);
    assert.equal(power(y, [team], engine), power(y, [team]), `${y} ${team}`);
  }
  for (const y in lineups) for (const c of carOrders(rows, lineups, {})[y]) assert.equal(c.engine, realEngine(c.cars[0], +y), `${y} ${c.id}`);
});

test("a better engine helps by the gap, one that did not race that year changes nothing", () => {
  assert.ok(power(2015, ["mclaren"], "mercedes") > power(2015, ["mclaren"]));
  assert.ok(power(2015, ["mercedes"], "honda") < power(2015, ["mercedes"]));
  assert.equal(power(2015, ["mclaren"], "bmw"), power(2015, ["mclaren"]));
  const of = (engines) => carOrders(rows, lineups, { 2015: { engines } })[2015].find((c) => c.id === "mclaren");
  assert.equal(of({}).engine, "honda");
  assert.equal(of({ mclaren: "mercedes" }).power, power(2015, ["mclaren"], "mercedes"));
});

test("a team without its own real car has the engine of its history", () => {
  const here = setYears(moveOut(rows, "bmw_sauber"), "bmw_sauber", 2006, 2026), list = carOrders(here, allLineups(here, {}), {});
  assert.equal(list[2020].find((c) => c.id === "bmw_sauber").engine, "bmw");
  assert.equal(list[2008].find((c) => c.id === "bmw_sauber").engine, "bmw");
});
