// The what-if line-ups page: two seats for every team of the timeline, season by season. Rules in lineupRules.js
import { FIRST, LAST } from "./data/teams.js?v=19";
import { IMAGES } from "./data/images.js?v=14";
import { realTimeline, teamsIn, findBar, nameOf, readTimeline, writeTimeline } from "./timelineRules.js?v=19";
import { RACED, DRIVERS, allLineups, place, release, seats, checkLineups, readAll } from "./lineupRules.js?v=22";
import { esc, teamLook } from "./teamLook.js?v=20";
import { driverPhoto, driverPhotoYear, eraPhoto, f1Headshot, imgTag, flagImg } from "./assets.js?v=14";

const TIMELINE = "cardemir-f1-timeline", KEY = "cardemir-f1-lineups";
const $ = (id) => document.getElementById(id);
const say = (text) => { $("status").textContent = text; };
const stored = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const parsed = (text) => { try { return JSON.parse(text); } catch { return null; } };

let rows = readTimeline(stored(TIMELINE)) || realTimeline();
let saved = {}, year = RACED[location.hash.slice(1)] ? +location.hash.slice(1) : FIRST, picked = null, find = "";
const past = [];
const old = stored(KEY);
if (old) {
  const read = checkLineups(parsed(old));
  if (read) saved = read;
  else { // keep it: the next change writes over the saved ones
    localStorage.setItem(KEY + "-unread", old);
    say("The saved line-ups could not be read, so these are drafts.");
  }
}
// The timeline page is open next to this one: follow it
addEventListener("storage", (e) => {
  if (e.key !== TIMELINE) return;
  rows = readTimeline(e.newValue) || rows;
  draw();
});

let all;
function keep(timelineToo) {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
    if (timelineToo) localStorage.setItem(TIMELINE, writeTimeline(rows));
  } catch { say("This browser does not keep your line-ups. Use Save file."); }
}
function change(next, text, newRows = rows) {
  past.push({ rows, saved, year });
  const other = newRows !== rows;
  rows = newRows; saved = next; picked = null;
  say(text);
  keep(other);
  draw();
}
const setSeason = (lineup, text) => change({ ...saved, [year]: lineup }, text);

function photo(d) {
  const y = d.years.reduce((a, b) => (Math.abs(b - year) < Math.abs(a - year) ? b : a)); // the nearest season they raced
  const [given, ...rest] = d.name.split(" "), family = rest.join(" ");
  const src = (y === 2026 && driverPhoto(d.id)) || driverPhotoYear(y, RACED[y].get(d.id).teamId, given, family) || eraPhoto(y, d.id) || IMAGES.drivers[d.id] || f1Headshot(given, family, d.id);
  return imgTag(src, "", "dphoto sm", 44);
}
// Where the driver really was this season
const reality = (id) => {
  const r = RACED[year].get(id);
  return r ? `Really: ${esc(r.team)}` : "Did not race";
};
const driverHtml = (id) => {
  const d = DRIVERS.get(id);
  return `<button type="button" class="lu-driver" data-driver="${id}" aria-pressed="${picked === id}">${photo(d)}<span><b>${flagImg(d.nat)}${esc(d.name)}</b><small>${reality(id)}</small></span></button>`;
};

function teamHtml(bar) {
  const { name, box, ink, logo } = teamLook(bar, year);
  return `<section class="lu-team" aria-label="${name}"><h3 style="background:${box};color:${ink}">${logo || ""}<span>${name}</span></h3>${all[year][bar.id].map((id, i) => `<div class="lu-seat" data-team="${bar.id}" data-seat="${i}">${id
    ? `${driverHtml(id)}<button type="button" class="lu-out" data-out="${id}" aria-label="${esc(DRIVERS.get(id).name)} out of ${name}" title="Out of the team">×</button>`
    : `<button type="button" class="lu-empty" data-empty="${bar.id}-${i}">Empty seat</button>`}</div>`).join("")}</section>`;
}

function drawYears() {
  $("years").innerHTML = Object.entries(all).map(([y, lineup]) => {
    const empty = Object.values(lineup).flat().filter((d) => !d).length;
    return `<button type="button" data-year="${y}"${+y === year ? ' aria-current="true"' : ""} class="${saved[y] ? "mine" : ""}" title="${saved[y] ? "Your line-ups" : "Draft"}, ${empty} empty seats">${y}<small>${empty ? `${empty} empty` : "full"}</small></button>`;
  }).join("");
}

const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); // hakkinen finds Häkkinen
function drawOthers() {
  const seated = new Set(seats(all[year])), text = plain(find.trim());
  const near = (d) => Math.min(...d.years.map((y) => Math.abs(y - year)));
  const list = [...DRIVERS.values()].filter((d) => !seated.has(d.id) && !RACED[year].has(d.id) && (text ? plain(d.name).includes(text) : near(d) === 1)).sort((a, b) => near(a) - near(b) || a.name.localeCompare(b.name));
  $("others").innerHTML = list.slice(0, 24).map((d) => driverHtml(d.id)).join("") || `<p class="mut">No driver found.</p>`;
}

function draw() {
  const focus = document.activeElement?.dataset, key = focus && ["year", "driver", "empty"].find((k) => focus[k]);
  const selector = key && `[data-${key}="${focus[key]}"]`;
  all = allLineups(rows, saved);
  drawYears();
  const seated = new Set(seats(all[year]));
  const free = [...RACED[year].values()].filter((d) => !seated.has(d.id)).sort((a, b) => a.rank - b.rank);
  $("season").innerHTML = `<h2 class="title sech">${year}</h2>
    <div class="lu-grid">${teamsIn(rows, year).map(teamHtml).join("")}</div>
    <h3 class="tl-group">Raced in ${year}, no seat here</h3>
    <div class="lu-free">${free.map((d) => driverHtml(d.id)).join("") || `<p class="mut">Everyone has a seat.</p>`}</div>
    <h3 class="tl-group">Did not race in ${year}</h3>
    <input id="find" type="search" placeholder="Search any driver, ${FIRST} to ${LAST}" aria-label="Search any driver" value="${esc(find)}" />
    <div class="lu-free" id="others"></div>
    ${year < LAST ? `<p class="lu-next"><button type="button" class="button primary" data-go="${year + 1}">Next season: ${year + 1}</button></p>` : ""}`;
  drawOthers();
  $("undo").disabled = !past.length;
  $("draft").disabled = !saved[year];
  if (selector) document.querySelector(selector)?.focus({ preventScroll: true });
}

function goTo(y) {
  year = y; picked = null; find = "";
  say("");
  draw();
  document.querySelector("#years [aria-current]").scrollIntoView({ block: "nearest", inline: "center" });
}
function seat(team, i, id) {
  if (all[year][team][i] === id) return;
  setSeason(place(all[year], team, i, id), `${DRIVERS.get(id).name} drives for ${nameOf(findBar(rows, team))}.`);
}
const out = (id) => setSeason(release(all[year], id), `${DRIVERS.get(id).name} has no seat.`);

addEventListener("click", (e) => {
  if (dropped) return;
  const hit = (k) => e.target.closest(`[data-${k}]`)?.dataset[k];
  if (hit("year")) return goTo(+hit("year"));
  if (hit("go")) { goTo(+hit("go")); $("years").scrollIntoView({ block: "center" }); return; }
  if (hit("out")) return out(hit("out"));
  const box = e.target.closest(".lu-seat"), id = hit("driver");
  if (!id && !box) return;
  if (picked && box && picked !== id) return seat(box.dataset.team, +box.dataset.seat, picked);
  if (!id) return say("Choose a driver first, then this seat.");
  picked = picked === id ? null : id;
  say(picked ? `${DRIVERS.get(id).name}: now click a seat.` : "");
  document.querySelectorAll("[data-driver]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.driver === picked));
});
$("season").addEventListener("input", (e) => {
  if (e.target.id === "find") { find = e.target.value; drawOthers(); }
});

// Dragging does the same as two clicks (mouse; on a touch screen it would block scrolling)
let held = null;
const mark = (box) => {
  document.querySelectorAll(".lu-seat.over").forEach((s) => s.classList.remove("over"));
  box?.classList.add("over");
};
addEventListener("pointerdown", (e) => {
  const el = e.target.closest("[data-driver]");
  if (el && !e.button && e.pointerType !== "touch") held = { el, id: el.dataset.driver, x: e.pageX, y: e.pageY, pointer: e.pointerId, on: false };
});
addEventListener("pointermove", (e) => {
  if (!held || e.pointerId !== held.pointer) return;
  const x = e.pageX - held.x, y = e.pageY - held.y;
  if (!held.on && Math.hypot(x, y) < 8) return;
  held.on = true;
  if (e.clientY < 100) scrollBy(0, -14);
  else if (e.clientY > innerHeight - 40) scrollBy(0, 14);
  held.el.classList.add("lift");
  held.el.style.transform = `translate(${x}px, ${y}px)`;
  mark(document.elementFromPoint(e.clientX, e.clientY)?.closest(".lu-seat"));
});
let dropped = false; // the click that comes after a drop is not a choice
function land(e) {
  if (!held || e.pointerId !== held.pointer) return;
  const { el, id, on } = held;
  held = null;
  if (!on) return;
  dropped = true;
  setTimeout(() => { dropped = false; });
  const under = e.type === "pointerup" ? document.elementFromPoint(e.clientX, e.clientY) : null, box = under?.closest(".lu-seat");
  mark(null);
  el.classList.remove("lift");
  el.style.transform = "";
  if (box) seat(box.dataset.team, +box.dataset.seat, id);
  else if (under?.closest(".lu-free") && seats(all[year]).includes(id)) out(id);
}
addEventListener("pointerup", land);
addEventListener("pointercancel", land);

$("undo").addEventListener("click", () => {
  const last = past.pop(), other = last.rows !== rows;
  ({ rows, saved, year } = last);
  picked = null;
  say("Undone.");
  keep(other);
  draw();
});
$("draft").addEventListener("click", () => {
  const { [year]: gone, ...rest } = saved;
  change(rest, `${year} is a draft again.`);
});
$("save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...JSON.parse(writeTimeline(rows)), lineups: saved, results: parsed(stored("cardemir-f1-results")) ?? undefined }, null, 1)], { type: "application/json" }));
  a.download = "f1-lineups.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("open").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const read = readAll(await file.text());
  e.target.value = ""; // the same file can be opened again
  if (read) change(read.saved ?? saved, `${file.name} opened.${read.saved ? "" : " It has teams only, your line-ups stay."}`, read.rows);
  else say(`${file.name} is not a timeline or line-up file from here. Nothing changed.`);
});

draw();
if (year !== FIRST) goTo(year); // from the drivers page: also scrolls the seasons
