import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { buildSeason, computeTable } from "../providers/f1ApiProvider.js?v=14";
import { sized, teamLogo, flagCode, driverPhotoYear, eraPhoto, oldCarPhoto, SAME_CAR, teamColor } from "../assets.js";
import { pointsSeries, chartSvg } from "../chart.js";
import { teamProfile, driverProfile } from "../profile.js";
import { NOT_RACED } from "../data/notRaced.js";
import { pathBox, frameBox } from "../scripts/logo-size.mjs";
import { example, EXPLAIN } from "../explain.js";
import { parseHash, formatHash } from "../urlState.js";
import { rescore } from "../scoring.js";
import { seasonSummary } from "../summary.js";
import { SUMMARY } from "../data/summary.js";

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

test("driverPhotoYear: 2019-2023 in that year's kit, null where F1 has no photo", () => {
  assert.match(driverPhotoYear(2023, "mercedes", "Lewis", "Hamilton"), /\/2023_hamilton\.webp$/);
  assert.match(driverPhotoYear("2020", "haas", "Kevin", "Hülkenberg"), /\/2020_hulkenberg\.webp$/);
  assert.match(driverPhotoYear(2023, "alphatauri", "Nyck", "de Vries"), /\/2023_devries\.webp$/);
  assert.equal(driverPhotoYear(2023, "alphatauri", "Liam", "Lawson"), null);
  assert.equal(driverPhotoYear(2018, "mercedes", "Lewis", "Hamilton"), null);
  const used = new Set();
  for (let y = 2019; y <= 2023; y++) for (const ev of buildSeason(y, raw(y)).events) for (const x of ev.drivers) used.add(driverPhotoYear(y, x.teamId, x.given, x.family)?.split("/").pop());
  used.delete(undefined);
  assert.deepEqual([...used].sort(), readdirSync(new URL("../images/studio", import.meta.url)).sort()); // every photo exists and is used
});

test("eraPhoto: the photo of that time at a team; every file exists, is used and has a credit", () => {
  assert.equal(eraPhoto("2008", "hamilton"), "./images/drivers/hamilton_2012.webp");
  assert.equal(eraPhoto(2013, "hamilton"), "./images/drivers/hamilton_2018.webp");
  assert.equal(eraPhoto(2019, "hamilton"), null);
  assert.equal(eraPhoto(2008, "massa"), null);
  const dir = new URL("../images/drivers/", import.meta.url);
  const files = readdirSync(dir).filter((f) => f.endsWith(".webp")).sort();
  const ids = [...new Set(files.map((f) => f.replace(/_\d{4}\.webp$/, "")))];
  const used = new Set(ids.flatMap((id) => Array.from({ length: 43 }, (_, i) => eraPhoto(1976 + i, id)?.split("/").pop())));
  used.delete(undefined);
  assert.deepEqual([...used].sort(), files);
  const credits = readFileSync(new URL("credits.html", dir), "utf8");
  assert.deepEqual(files.filter((f) => !credits.includes(f)), []);
});

test("oldCarPhoto: that year's car; every file is used and has a credit", () => {
  assert.equal(oldCarPhoto("2018", "ferrari"), "./images/cars/ferrari_2018.webp");
  assert.equal(oldCarPhoto(2019, "ferrari"), null);
  assert.equal(oldCarPhoto(2018, "bull"), null); // whole ids only
  const files = readdirSync(new URL("../images/cars", import.meta.url));
  const credits = readFileSync(new URL("../images/drivers/credits.html", import.meta.url), "utf8");
  const drawings = credits.split("<h2>Car drawings</h2>")[1].split("<!--/cars-->")[0];
  for (const f of files) {
    const [, id, y] = f.match(/^(.+)_(\d{4})\.webp$/);
    assert.equal(oldCarPhoto(y, id), `./images/cars/${f}`);
    if (y >= 1991) assert.ok(raw(y).resRows.some((r) => r.row.Constructor.constructorId === id), f); // raced that year
    assert.ok(credits.includes(`<b>${f}</b>: <a href="https://commons.wikimedia.org/`) || drawings.includes(`<b>${f}</b>`), f);
  }
});

test("oldCarPhoto: without a photo of that year, the same car of the year next to it", () => {
  assert.equal(oldCarPhoto(1986, "mclaren"), "./images/cars/mclaren_1985.webp");
  assert.equal(oldCarPhoto(1985, "mclaren"), "./images/cars/mclaren_1985.webp"); // its own photo first
  const files = readdirSync(new URL("../images/cars", import.meta.url));
  const credits = readFileSync(new URL("../images/drivers/credits.html", import.meta.url), "utf8");
  for (const [key, from] of Object.entries(SAME_CAR)) {
    const [, id, y] = key.match(/^(.+)_(\d{4})$/);
    assert.ok(files.includes(`${from}.webp`), key);
    assert.ok(!files.includes(`${key}.webp`), `${key} has its own photo now, take it out of SAME_CAR`);
    assert.equal(Math.abs(y - from.slice(-4)), 1, key);
    assert.ok(raw(y).resRows.some((r) => r.row.Constructor.constructorId === id), `${key} did not race`);
    assert.ok(credits.includes(`${key} (${from})`), `${key}: not on the credits page`);
  }
});

test("teamLogo: a white logo for every team since 1991, the older one for older years", () => {
  assert.equal(teamLogo(2008, "ferrari"), "./images/teams/ferrari.svg");
  assert.equal(teamLogo(2006, "spyker_mf1"), "./images/teams/mf1.svg");
  assert.equal(teamLogo(1997, "minardi"), "./images/teams/minardi_1997.svg");
  assert.deepEqual([1993, 1994, 1995, 1996].map((y) => teamLogo(y, "minardi").match(/_(\d+)/)[1]), ["1993", "1995", "1995", "1997"]);
  const williams = [1999, 2000, 2006, 2007, 2014, 2026].map((y) => teamLogo(y, "williams").match(/williams(_\d+)?/)[0]);
  assert.deepEqual(williams, ["williams_1999", "williams_2005", "williams_2006", "williams_2013", "williams_2025", "williams"]);
  assert.equal(teamLogo("1998", "minardi"), "./images/teams/minardi.svg");
  assert.equal(teamLogo(1985, "osella"), null);
  const files = new Set(readdirSync(new URL("../images/teams/", import.meta.url)).map((f) => "./images/teams/" + f));
  for (const f of readdirSync(new URL("../data/", import.meta.url)).filter((f) => /^(199[1-9]|2\d{3})\.json$/.test(f))) {
    for (const { row } of raw(f.slice(0, 4)).resRows) assert.ok(files.has(teamLogo(f.slice(0, 4), row.Constructor.constructorId)), f + row.Constructor.constructorId);
  }
});

test("logos: every file has the standard frame (else run node scripts/logo-size.mjs)", () => {
  assert.deepEqual(pathBox('<path d="M10 20H30V40C30 60 10 60 10 40Z"/>'), { x: 10, y: 20, w: 20, h: 35 });
  assert.equal(frameBox({ x: 10, y: 10, w: 28, h: 28 }), "-8 10 64 28");
  for (const dir of ["teams", "teams-never", "teams-named"].map((d) => new URL(`../images/${d}/`, import.meta.url))) for (const f of readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
    const svg = readFileSync(new URL(f, dir), "utf8");
    assert.equal(svg.match(/viewBox="([^"]*)"/)[1], frameBox(pathBox(svg)), f);
  }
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
  const files = new Set(readdirSync(new URL("../images/flags/", import.meta.url)));
  assert.deepEqual([...all].filter((x) => !files.has(flagCode(x) + ".svg")), []);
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

test("drivers who did not qualify: on the lists with their team, never in a championship", () => {
  const d = buildSeason(1991, raw(1991));
  const us = d.rounds[0];
  const comas = us.absent.find((x) => x.id === "comas");
  assert.deepEqual([comas.label, comas.teamId, comas.team, comas.status], ["DNQ", "ligier", "Ligier", "Did not qualify"]);
  assert.ok(!us.drivers.some((x) => x.id === "comas"));
  assert.deepEqual(teamProfile(d, "ligier").races[0].cars.map((x) => x.id), ["boutsen", "comas"]);
  assert.equal(driverProfile(d, "comas").races.length, 16);
  assert.equal(teamProfile(d, "ligier").drivers.find((x) => x.id === "comas").starts, us.absent ? d.rounds.filter((r) => r.drivers.some((x) => x.id === "comas")).length : 0);
  // retired on the way to the grid: the API says "Spun off"
  assert.equal(d.rounds[2].drivers.find((x) => x.id === "prost").label, "DNS");
  // every entry is a driver and a team of that season
  for (const [y, rounds] of Object.entries(NOT_RACED)) {
    const s = buildSeason(Number(y), raw(y)), n = Object.values(rounds).join(" ").split(" ").length;
    assert.equal(s.rounds.reduce((a, r) => a + (r.absent?.length || 0) + r.drivers.filter((x) => x.label).length, 0), n, y);
    for (const r of s.rounds) for (const x of r.absent || []) assert.ok(s.teamNat[x.teamId] && x.status, y + x.id);
  }
});

test("summary: podiums of drivers and teams, sprints not counted", () => {
  const y = SUMMARY.seasons;
  assert.equal(y[2004].drivers.find((x) => x.id === "michael_schumacher").podiums, 15);
  assert.equal(y[1999].drivers.find((x) => x.id === "frentzen").podiums, 6); // one of them out of fuel, still third
  assert.equal(y[2004].teams.find((x) => x.id === "ferrari").podiums, 29);
  assert.equal(y[2023].drivers.find((x) => x.id === "max_verstappen").podiums, 21);
  for (const s of Object.values(y)) for (const x of [...s.drivers, ...s.teams]) assert.ok(x.podiums >= x.wins, s.season + x.id);
});

test("team colours: every logo readable and every team apart, also for colour-blind eyes", async () => {
  const { boxColor, logoColor, colorLogo } = await import("../assets.js");
  assert.equal(logoColor("williams", 1999), "#FFFFFF"); // an old livery without a logo colour does not take today's
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const dot = (m, v) => m.map((row) => row.reduce((s, k, i) => s + k * v[i], 0));
  const lum = (c) => dot([[0.2126, 0.7152, 0.0722]], c)[0] + 0.05;
  const contrast = (a, b) => Math.max(lum(a), lum(b)) / Math.min(lum(a), lum(b)); // WCAG
  const oklab = (c) => dot([[0.21045, 0.79362, -0.00407], [1.978, -2.42859, 0.45059], [0.0259, 0.78277, -0.80868]],
    dot([[0.41222, 0.53633, 0.05145], [0.2119, 0.6807, 0.1074], [0.0883, 0.28172, 0.62998]], c).map(Math.cbrt));
  const far = (a, b) => 100 * Math.hypot(...oklab(a).map((v, i) => v - oklab(b)[i]));
  const EYES = { // Machado 2009, complete red and green blindness
    normal: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  };
  // One-colour logos are white or black, so cars that really had the same colour differ only by the shape of the logo
  const SAME_CAR_COLOUR = new Set(["benetton minardi", "ags leyton", "ags lola", "brabham footwork", "footwork tyrrell", "brabham moda", "pacific tyrrell", "stewart tyrrell", "jordan minardi",
    "force_india honda", "mercedes sauber", "force_india renault", "hrt mercedes", "hrt sauber", "force_india lotus_f1", "haas mclaren", "mercedes racing_point", "haas racing_point", "alpine rb"]);
  const bad = new Set();
  for (let y = 1991; y <= 2026; y++) {
    const ids = [...new Set([...readFileSync(new URL(`../data/${y}.json`, import.meta.url), "utf8").matchAll(/"constructorId":\s*"(\w+)"/g)].map((m) => m[1]))];
    for (const [eye, m] of Object.entries(EYES)) {
      const see = (h) => dot(m, rgb(h)).map((v) => Math.min(1, Math.max(0, v)));
      const teams = ids.map((id) => ({ id, box: see(boxColor(id, y)), logo: see(logoColor(id, y)), own: colorLogo(id, y) }));
      for (const { id, own } of teams) if (!own && !(id === "toro_rosso" && y <= 2016)) assert.match(logoColor(id, y), /^#(FFFFFF|0A0C0B)$/);
      teams.forEach((a, i) => {
        if (!a.own && contrast(a.box, a.logo) < 3) bad.add(`${y} ${eye} ${a.id}: logo ${contrast(a.box, a.logo).toFixed(2)}`);
        for (const b of teams.slice(i + 1)) if (!a.own && !b.own && far(a.box, b.box) < 6 && far(a.logo, b.logo) < 10 && !SAME_CAR_COLOUR.has([a.id, b.id].sort().join(" "))) bad.add(`${y} ${eye} ${a.id} = ${b.id}`);
      });
    }
  }
  assert.deepEqual([...bad], []);
});

test("colorLogo: own logos only where they fit, only in their years; every file is used", async () => {
  const { colorLogo } = await import("../assets.js");
  assert.equal(colorLogo("jordan", 1996), null); // from then on a word in one colour
  assert.equal(colorLogo("toro_rosso", 2008), null); // would look like Red Bull
  assert.equal(colorLogo("mclaren", 2026), null);
  const used = new Set();
  for (let y = 1991; y <= 2026; y++) for (const id of new Set([...readFileSync(new URL(`../data/${y}.json`, import.meta.url), "utf8").matchAll(/"constructorId":\s*"(\w+)"/g)].map((m) => m[1]))) {
    const f = colorLogo(id, y);
    if (f) used.add(f.split("/").pop());
  }
  assert.deepEqual([...used].sort(), readdirSync(new URL("../images/teams-color/", import.meta.url)).sort());
});

test("placed: officially classified though retired; Position Gain and Reverse still leave them out", () => {
  const d = buildSeason(1991, raw(1991));
  const martini = d.rounds[0].drivers.find((x) => x.id === "martini"); // engine, ninth
  assert.deepEqual([martini.finish, martini.placed, martini.classified, martini.gain], [9, true, false, null]);
  assert.ok(!d.rounds[0].ters.has("martini"));
  assert.ok(d.rounds[0].drivers.some((x) => !x.placed)); // retired early: no place
  assert.ok(driverProfile(d, "martini").races[0].placed);
  const us = buildSeason(2023, raw(2023)).rounds.find((r) => r.round === 18);
  assert.equal(us.drivers.find((x) => x.id === "hamilton").placed, false); // disqualified, whatever the position says
  const modern = rescore(d, "s2010").events[0].drivers.find((x) => x.id === "martini");
  assert.equal(modern.realPoints, 2);
});

test("1977: official points as corrected by hand (the API drops too many)", () => {
  const o = buildSeason(1977, raw(1977)).official;
  assert.deepEqual([o.drivers.get("lauda").points, o.drivers.get("reutemann").points, o.teams.get("ferrari").points, o.teams.get("mclaren").points], [72, 42, 95, 60]);
});

test("oldLogo: teams that were gone before 1991; every file is used and has a credit", async () => {
  const { oldLogo } = await import("../assets.js");
  assert.equal(oldLogo("fittipaldi", "1979").src, "./images/teams-old/fittipaldi_1979.webp");
  assert.equal(oldLogo("fittipaldi", "1980").src, "./images/teams-old/fittipaldi.webp");
  assert.equal(oldLogo("ferrari", 1980), null);
  assert.equal(teamLogo(1979, "brabham-alfa_romeo"), "./images/teams/brabham.svg");
  const used = new Set(), none = new Set();
  for (let y = 1976; y <= 1990; y++) for (const { row } of raw(y).resRows) {
    const id = row.Constructor.constructorId, o = oldLogo(id, y);
    if (o) used.add(o.src.split("/").pop()); else if (!teamLogo(y, id)) none.add(id);
  }
  assert.deepEqual([...used].sort(), readdirSync(new URL("../images/teams-old/", import.meta.url)).sort());
  assert.deepEqual([...none].sort(), ["boro", "brm", "kojima", "lec", "martini", "merzario", "parnelli", "rebaque"]); // no logo found
  const credits = readFileSync(new URL("../images/drivers/credits.html", import.meta.url), "utf8");
  for (const f of used) assert.ok(credits.includes(`<b>${f}</b>`), f);
});

test("grid: 11 teams with two known drivers and their own numbers", async () => {
  const { GRID } = await import("../data/grid.js");
  const { SUMMARY } = await import("../data/summary.js");
  for (const [year, teams] of Object.entries(GRID)) {
    const last = SUMMARY.seasons[year - 1];
    assert.deepEqual(teams.map((t) => t[0]), last.teams.map((t) => t.id)); // order of last year's standings
    const seats = teams.flatMap(([, , nat, , ...s]) => { assert.ok(flagCode(nat), nat); assert.equal(s.length, 2); return s.map((x) => x.split(" ")); });
    assert.equal(new Set(seats.map((s) => s[0])).size, 22);
    assert.equal(new Set(seats.map((s) => s[1])).size, 22);
    for (const [id] of seats) assert.ok(last.drivers.some((d) => d.id === id), id);
  }
});

test("team flags: Alfa Romeo Italian before 2019, ATS German", () => {
  assert.deepEqual([buildSeason(1984, raw(1984)).teamNat.alfa, buildSeason(1984, raw(1984)).teamNat.ats, buildSeason(2021, raw(2021)).teamNat.alfa], ["Italian", "German", "Swiss"]);
});

test("alpine: Gucci gold from 2027, blue before", () => {
  assert.deepEqual([teamColor("alpine", 2026), teamColor("alpine", 2027)], ["#00A1E8", "#CDA752"]);
});
