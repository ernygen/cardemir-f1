// The what-if results page: the order of the cars, the races and tables of a season, and the champions. Rules in resultRules.js
import { FIRST } from "./data/teams.js?v=19";
import { SUMMARY } from "./data/summary.js?v=14";
import { ENGINES } from "./data/engines.js?v=1";
import { TEAMS, realTimeline, findBar, nameOf, readTimeline, writeTimeline } from "./timelineRules.js?v=19";
import { DRIVERS, allLineups, checkLineups, readAll } from "./lineupRules.js?v=22";
import { allSeasons, allTime, carOrders, carsOf, checkResults, engineRating, swap } from "./resultRules.js?v=8";
import { esc, teamLook } from "./teamLook.js?v=20";
import { flagImg } from "./assets.js?v=14";

const TIMELINE = "cardemir-f1-timeline", LINEUPS = "cardemir-f1-lineups", KEY = "cardemir-f1-results";
const $ = (id) => document.getElementById(id);
const say = (text) => { $("status").textContent = text; };
const parsed = (text) => { try { return JSON.parse(text); } catch { return null; } };
const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const code = new Map(Object.values(SUMMARY.seasons).flatMap((s) => s.drivers.map((d) => [d.id, d.code])));

let rows, lineups, saved = {}, year = FIRST, round = null, picked = null, later = false;
const past = [];
function load() {
  rows = readTimeline(stored(TIMELINE)) || realTimeline();
  lineups = checkLineups(parsed(stored(LINEUPS))) || {};
}
load();
const old = stored(KEY);
if (old) {
  const read = checkResults(parsed(old));
  if (read) saved = read;
  else { // keep it: the next change writes over the saved ones
    localStorage.setItem(KEY + "-unread", old);
    say("The saved results could not be read, so these are drafts.");
  }
}
// The timeline or the line-ups are open next to this page: follow them
addEventListener("storage", (e) => { if (e.key !== KEY) { load(); draw(); } });

function keep(all) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
    if (all) { localStorage.setItem(TIMELINE, writeTimeline(rows)); localStorage.setItem(LINEUPS, JSON.stringify(lineups)); }
  } catch { say("This browser does not keep your results. Use Save file."); }
}
function change(next, text, file) {
  past.push({ rows, lineups, saved, year, all: Boolean(file) });
  saved = next;
  if (file) ({ rows, lineups } = file);
  picked = null;
  say(text);
  keep(Boolean(file));
  draw();
}
const setSeason = (part, text) => change({ ...saved, [year]: { ...saved[year], ...part } }, text);

let seasons, orders;
const bar = (id) => findBar(rows, id);
const team = (id) => esc(nameOf(bar(id)));
const driver = (id) => `${flagImg(DRIVERS.get(id).nat)}${esc(DRIVERS.get(id).name)}`;
const badge = (id, y = year) => {
  const { name, box, ink, logo } = teamLook(bar(id), y);
  return `<span class="rs-badge${logo ? "" : " text"}" style="background:${box};color:${ink}" title="${name}">${logo || name}</span>`;
};
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const carName = (car) => {
  const all = [...TEAMS.values()].filter((t) => t.team === car);
  return esc((all.find((t) => t.from <= year && year <= t.to) || all[0]).name);
};
// The next car up (by -1) or down that is not equally fast
const nextCar = (i, by) => { let k = i + by; while (orders[year][k]?.power === orders[year][i].power) k += by; return orders[year][k]; };

function carsHtml() {
  const list = orders[year], real = carsOf(year);
  const pick = (id, cars, n) => `<select data-take="${id} ${n}" aria-label="${team(id)}, ${n ? "second car" : "car"}">${n || !cars.length ? `<option value="">${n ? "+ no second car" : "Slowest car"}</option>` : ""}${real.filter((c) => c !== cars[1 - n]).map((c) => `<option value="${c}"${cars[n] === c ? " selected" : ""}>${n ? "+ " : ""}${carName(c)}</option>`).join("")}</select>`;
  const engines = Object.keys(ENGINES).map((e) => [e, engineRating(e, year)]).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  const motor = (id, engine) => `<select data-engine="${id}" aria-label="${team(id)}, engine">${engines.map(([e, n]) => `<option value="${e}"${e === engine ? " selected" : ""}>${ENGINES[e]} engine ${n ?? "–"}</option>`).join("")}</select>`;
  return `<ol class="rs-cars">${list.map(({ id, cars, engine, power }, i) => `<li data-car="${id}"><b class="num" title="Power, out of 100">${Math.round(power * 100)}</b>${badge(id)}<span class="rs-name">${team(id)}<span class="rs-picks">${pick(id, cars, 0)}${cars.length ? pick(id, cars, 1) : ""}${motor(id, engine)}</span></span>
      <button type="button" data-move="${id} -1" aria-label="${team(id)} faster"${nextCar(i, -1) ? "" : " disabled"}>↑</button><button type="button" data-move="${id} 1" aria-label="${team(id)} slower"${nextCar(i, 1) ? "" : " disabled"}>↓</button></li>`).join("")}</ol>
    <label class="rs-later"><input type="checkbox" id="later"${later ? " checked" : ""} /> A car or engine I choose also counts for the seasons after ${year}</label>
    <p class="mut">The number of an engine is its rating, 100 is the best of ${year}. Only the gap to the engine the car really had counts. An engine with – did not race in ${year} and changes nothing.</p>`;
}
const place = (d, i) => (d.results[i] ? `<td class="num p${d.results[i] <= 3 ? d.results[i] : ""}">${d.results[i]}</td>` : `<td class="mut">Ret</td>`);

function raceHtml(s) {
  const r = s.races[round - 1];
  if (!r) return "";
  const li = (id, p) => `<li><button type="button" data-pick="${id}" aria-pressed="${picked === id}"><b class="num">${p}</b>${badge(s.drivers.find((d) => d.id === id).team)}<span>${driver(id)}</span></button></li>`;
  return `<section class="rs-race" aria-label="${esc(r.name)} Grand Prix"><h3 class="tl-group">${flagImg(r.country)} ${esc(r.name)} Grand Prix${r.mine ? " (changed by you)" : ""}</h3>
    <p class="mut">Click two drivers to change their places.${r.fastest ? ` Fastest lap: ${esc(DRIVERS.get(r.fastest).name)}.` : ""}${r.sprint ? ` Sprint: ${esc(DRIVERS.get(r.sprint[0]).name)}.` : ""}</p>
    <ol class="rs-order">${r.order.map((id, i) => li(id, i + 1)).join("")}${r.out.map((id) => li(id, "Ret")).join("")}</ol>
    ${r.mine ? `<button type="button" class="button" id="unfix">Undo my changes in this race</button>` : ""}</section>`;
}

function allHtml() {
  const total = allTime(seasons), titles = total.drivers.filter((d) => d.wins);
  return `<div class="rs-two"><div class="tscroll"><table><thead><tr><th>Season</th><th>Champion</th><th>Team</th><th class="right">Wins</th><th>Best team</th></tr></thead><tbody>${Object.values(seasons).map((s) => {
    const c = s.drivers[0];
    return `<tr><td class="num"><button type="button" class="rs-year" data-go="${s.year}">${s.year}</button></td><td>${driver(c.id)}</td><td>${badge(c.team, s.year)}</td><td class="num right">${c.wins}</td><td>${badge(s.teams[0].id, s.year)}</td></tr>`;
  }).join("")}</tbody></table></div>
  <div><div class="tscroll"><table><thead><tr><th>Drivers with a win</th><th class="right">Titles</th><th class="right">Wins</th><th class="right">Podiums</th><th class="right">Seasons</th></tr></thead><tbody>${titles.map((d) => `<tr><td>${driver(d.id)}</td>${["titles", "wins", "podiums", "seasons"].map((k) => `<td class="num right">${d[k]}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
  <div class="tscroll"><table><thead><tr><th>Teams with a win</th><th class="right">Titles</th><th class="right">Wins</th><th class="right">Podiums</th><th class="right">Seasons</th></tr></thead><tbody>${total.teams.filter((t) => t.wins).map((t) => `<tr><td>${team(t.id)}</td>${["titles", "wins", "podiums", "seasons"].map((k) => `<td class="num right">${t[k]}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div></div>`;
}

function draw() {
  const focus = document.activeElement?.dataset, key = focus && ["year", "move", "take", "engine", "race", "pick"].find((k) => focus[k]), selector = key && `[data-${key}="${focus[key]}"]`;
  const all = allLineups(rows, lineups);
  orders = carOrders(rows, all, saved);
  seasons = allSeasons(rows, all, saved);
  const s = seasons[year], champion = s.drivers[0];
  $("years").innerHTML = Object.values(seasons).map((x) => `<button type="button" data-year="${x.year}"${x.year === year ? ' aria-current="true"' : ""} class="${saved[x.year] ? "mine" : ""}" title="${esc(DRIVERS.get(x.drivers[0].id).name)}, champion">${x.year}<small>${esc(code.get(x.drivers[0].id) || "")}</small></button>`).join("");
  $("season").innerHTML = `<h2 class="title sech">${year}</h2>
    <p class="rs-champion">${badge(champion.team)}<b>${driver(champion.id)}</b><span>Champion with ${count(champion.points, "point")} and ${count(champion.wins, "win")}, ${count(champion.points - s.drivers[1].points, "point")} ahead of ${esc(DRIVERS.get(s.drivers[1].id).name)}</span></p>
    <div class="rs-two"><div><h3 class="tl-group">Cars, fastest first</h3>${carsHtml()}</div>
    <div><h3 class="tl-group">Teams</h3><div class="tscroll"><table><thead><tr><th></th><th>Team</th><th class="right">Wins</th><th class="right">Podiums</th><th class="right">Points</th></tr></thead><tbody>${s.teams.map((t, i) => `<tr><td class="num">${i + 1}</td><td><span class="rs-team">${badge(t.id)}${team(t.id)}</span></td><td class="num right">${t.wins}</td><td class="num right">${t.podiums}</td><td class="num right">${t.points}</td></tr>`).join("")}</tbody></table></div></div></div>
    <h3 class="tl-group">Drivers and races</h3>
    <div class="tscroll" tabindex="0" role="region" aria-label="Races of ${year}"><table class="rs-table"><thead><tr><th></th><th class="rs-who">Driver</th><th>Team</th><th class="right">Points</th>${s.races.map((r) => `<th><button type="button" data-race="${r.round}" aria-pressed="${round === r.round}" class="${r.mine ? "mine" : ""}" title="${esc(r.name)} Grand Prix" aria-label="${esc(r.name)} Grand Prix">${flagImg(r.country)}<span>${r.round}</span></button></th>`).join("")}</tr></thead>
    <tbody>${s.drivers.map((d, i) => `<tr><td class="num">${i + 1}</td><td class="rs-who">${driver(d.id)}</td><td>${badge(d.team)}</td><td class="num right">${d.points}</td>${s.races.map((_, k) => place(d, k)).join("")}</tr>`).join("")}</tbody></table></div>
    <div id="race">${raceHtml(s)}</div>`;
  $("all").innerHTML = allHtml();
  $("undo").disabled = !past.length;
  $("draft").disabled = !saved[year];
  if (selector) document.querySelector(selector)?.focus({ preventScroll: true });
}

function goTo(y) {
  year = y; round = null; picked = null;
  say("");
  draw();
  document.querySelector("#years [aria-current]").scrollIntoView({ block: "nearest", inline: "center" });
}
// Teams take the car and the engine of another one of this season: [[team, its new { cars, engine }]]
const giveCars = (list, text) => setSeason({
  cars: { ...saved[year]?.cars, ...Object.fromEntries(list.map(([id, c]) => [id, c.cars])) },
  engines: { ...saved[year]?.engines, ...Object.fromEntries(list.map(([id, c]) => [id, c.engine])) },
}, text);
const carText = (cars) => cars.map((c) => carName(c)).join(" + ") || "Slowest";

addEventListener("click", (e) => {
  if (dropped) return;
  const hit = (k) => e.target.closest(`[data-${k}]`)?.dataset[k];
  if (hit("year")) return goTo(+hit("year"));
  if (hit("go")) { goTo(+hit("go")); $("years").scrollIntoView({ block: "center" }); return; }
  if (hit("move")) {
    const [id, by] = hit("move").split(" "), i = orders[year].findIndex((c) => c.id === id), other = nextCar(i, +by);
    return giveCars([[id, other], [other.id, orders[year][i]]], `${nameOf(bar(id))} and ${nameOf(bar(other.id))} changed cars and engines.`);
  }
  if (hit("race")) {
    round = round === +hit("race") ? null : +hit("race");
    picked = null;
    draw();
    return $("race").scrollIntoView({ block: "nearest" });
  }
  if (hit("pick")) {
    const id = hit("pick"), r = seasons[year].races[round - 1];
    if (picked && picked !== id) {
      const names = `${DRIVERS.get(picked).name} and ${DRIVERS.get(id).name}`;
      return setSeason({ races: { ...saved[year]?.races, [round]: swap(r, picked, id) } }, `${names} changed places in the ${r.name} Grand Prix.`);
    }
    picked = picked === id ? null : id;
    return draw();
  }
  if (e.target.id === "unfix") {
    const { [round]: gone, ...races } = saved[year].races;
    setSeason({ races }, "The race is back as it was run.");
  }
});

addEventListener("change", (e) => {
  if (e.target.id === "later") later = e.target.checked;
  const { take, engine } = e.target.dataset;
  if (!take && !engine) return;
  const [id, n] = (take || engine).split(" "), cars = [...orders[year].find((c) => c.id === id).cars], next = { ...saved };
  if (take) cars[n] = e.target.value;
  const now = cars.filter(Boolean), kind = take ? "cars" : "engines", value = take ? now : e.target.value;
  const there = (y) => (take ? now.every((c) => carsOf(y).includes(c)) : engineRating(value, y) !== undefined || engineRating(value, year) === undefined);
  let y = year;
  // Later seasons: as long as the team and the real cars or the engine are there
  do next[y] = { ...next[y], [kind]: { ...next[y]?.[kind], [id]: value } };
  while (later && orders[++y]?.some((c) => c.id === id) && there(y));
  const to = Math.max(year, y - 1);
  change(next, `${nameOf(bar(id))}: ${take ? `${carText(now)} car` : `${ENGINES[value]} engine`}, ${later && to > year ? `${year} to ${to}` : year}.`);
});

// Dragging a car up or down (mouse; the arrows do the same)
let held = null, dropped = false; // dropped: the click that comes after a drop is not a choice
addEventListener("pointerdown", (e) => {
  const el = e.target.closest("[data-car]");
  if (el && !e.button && e.pointerType !== "touch" && !e.target.closest("button, select")) held = { el, y: e.clientY, pointer: e.pointerId, on: false };
});
addEventListener("pointermove", (e) => {
  if (!held || e.pointerId !== held.pointer || (!held.on && Math.abs(e.clientY - held.y) < 6)) return;
  held.on = true;
  held.el.classList.add("lift");
  const over = [...held.el.parentNode.children].find((li) => { const b = li.getBoundingClientRect(); return e.clientY >= b.top && e.clientY < b.bottom; });
  if (over && over !== held.el) over.compareDocumentPosition(held.el) & Node.DOCUMENT_POSITION_FOLLOWING ? over.before(held.el) : over.after(held.el);
});
addEventListener("pointerup", (e) => {
  if (!held || e.pointerId !== held.pointer) return;
  const { el, on } = held;
  held = null;
  if (!on) return;
  dropped = true;
  setTimeout(() => { dropped = false; });
  const list = [...el.parentNode.children].map((li) => li.dataset.car);
  if (list.join() === orders[year].map((c) => c.id).join()) return draw();
  giveCars(list.map((id, i) => [id, orders[year][i]]), `${nameOf(bar(el.dataset.car))} has car number ${list.indexOf(el.dataset.car) + 1}.`);
});
addEventListener("pointercancel", () => { if (held) { held = null; draw(); } });

$("again").addEventListener("click", () => {
  const { races, ...own } = saved[year] || {};
  change({ ...saved, [year]: { ...own, seed: (own.seed || 0) + 1 } }, `${year} was run again.${races ? " Your changed races were run again too." : ""}`);
});
$("draft").addEventListener("click", () => {
  const { [year]: gone, ...rest } = saved;
  change(rest, `${year} is a draft again.`);
});
$("undo").addEventListener("click", () => {
  const last = past.pop();
  ({ saved, year } = last);
  if (last.all) ({ rows, lineups } = last);
  picked = null;
  say("Undone.");
  keep(last.all);
  draw();
});
$("save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...JSON.parse(writeTimeline(rows)), lineups, results: saved }, null, 1)], { type: "application/json" }));
  a.download = "f1-results.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("open").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const text = await file.text(), read = readAll(text), results = read && checkResults(parsed(text).results ?? {});
  e.target.value = ""; // the same file can be opened again
  if (!results) return say(`${file.name} is not a file from these pages. Nothing changed.`);
  change(parsed(text).results ? results : saved, `${file.name} opened.`, { rows: read.rows, lineups: read.saved ?? lineups });
});

draw();
