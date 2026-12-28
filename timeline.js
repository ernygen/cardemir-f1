// The what-if timeline page: draws the rows, and turns drags and clicks into the edits of timelineRules.js
import { FIRST, LAST } from "./data/teams.js?v=17";
import { TEAMS, realTimeline, setYears, removeBar, moveOut, moveTo, moveRow, isFree, setName, nameOf, NAME_MAX, addTeam, missing, teamsIn, findBar, readTimeline, writeTimeline } from "./timelineRules.js?v=17";
import { teamLogo, logoColor, boxColor, colorLogo, isLight } from "./assets.js?v=14";

const KEY = "cardemir-f1-timeline";
const MOST = 13; // the rules allow 26 cars
const $ = (id) => document.getElementById(id);
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);

let rows = realTimeline(), selected = null, drag = null, lift = null;
const past = [];

const say = (text) => { $("status").textContent = text; };
const stored = (() => { try { return localStorage.getItem(KEY); } catch { return null; } })();
if (stored) {
  const read = readTimeline(stored);
  if (read) rows = read;
  else { // keep it: the next change writes over the saved one
    localStorage.setItem(KEY + "-unread", stored);
    say("The saved timeline could not be read, so this is real history.");
  }
}

function keep() {
  try { localStorage.setItem(KEY, writeTimeline(rows)); }
  catch { say("This browser does not keep your timeline. Use Save file."); }
}
function change(next, text = "") {
  if (next === rows) return;
  past.push(rows);
  rows = next;
  say(text);
  keep();
  draw();
}

const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); // names are typed in or come from a file
const called = (id) => nameOf(findBar(rows, id));
// A drawing in one colour is the stencil for that colour, other pictures keep their own
const logoHtml = (src, ink) => `<span class="logo" style="${/svg$/.test(src) && ink ? `background-color:${ink};--logo:url(${src})` : `background-image:url(${src})`}"></span>`;
const span = (b) => (b.from === b.to ? `${b.from}` : `${b.from} to ${b.to}`);

function barHtml(bar, alone) {
  const t = TEAMS.get(bar.id), name = esc(nameOf(bar));
  let box = t.color, ink, inside = name, side = "", small = "";
  if (t.team) {
    box = boxColor(t.team, bar.to);
    ink = logoColor(t.team, bar.to);
    const own = colorLogo(t.team, bar.to);
    if (!bar.name) inside = own ? logoHtml(own) : logoHtml(teamLogo(bar.to, t.team), ink);
  } else {
    ink = isLight(box) ? "#0A0C0B" : "#FFFFFF";
    if (!bar.name && t.logo) inside = logoHtml(`./images/${t.logo}`, ink);
  }
  const tight = (bar.to - bar.from + 1) * 4 < nameOf(bar).length;
  if (inside === name ? tight : t.logo && alone && (tight || bar.from === bar.to)) { // no room for the name: beside the bar, or small when others are there
    if (alone) {
      if (inside === name) inside = "";
      side = `<span class="tl-side${bar.to > LAST - 6 ? " left" : ""}">${name}</span>`;
    } else small = " small";
  }
  return `<div class="tl-bar${bar.id === selected ? " on" : ""}" style="grid-column:${bar.from - FIRST + 1} / ${bar.to - FIRST + 2};--box:${box};--ink-on:${ink}">
    <button type="button" class="tl-pick${small}" data-id="${bar.id}" aria-pressed="${bar.id === selected}" aria-label="${name}, ${span(bar)}" title="${name}, ${span(bar)}">${inside}</button>
    <span class="tl-end from" data-drag="${bar.id}"></span><span class="tl-end to" data-drag="${bar.id}"></span>${side}</div>`;
}

function drawTimeline() {
  const counts = YEARS.map((y) => teamsIn(rows, y).length);
  $("timeline").innerHTML = `<div class="tl-label">Teams per season${counts.some((n) => n > MOST) ? `, red: more than ${MOST}, the rules allow 26 cars` : ""}</div>
    <div class="tl-head">${YEARS.map((y) => `<span>${y}</span>`).join("")}${counts.map((n, i) => `<span class="n${n > MOST ? " full" : ""}" title="${n} teams in ${YEARS[i]}">${n}</span>`).join("")}</div>
    ${rows.map((r) => `<div class="tl-row" data-row="${r.id}">${r.bars.map((b) => barHtml(b, r.bars.length === 1)).join("")}</div>`).join("")}`;
}

function drawEditor() {
  const bar = selected && findBar(rows, selected);
  $("editor").hidden = !bar;
  if (!bar) { selected = null; return; }
  const options = (on, ok) => YEARS.filter(ok).map((y) => `<option${y === on ? " selected" : ""}>${y}</option>`).join("");
  const own = rows.find((r) => r.bars.includes(bar)), at = rows.indexOf(own);
  const rowName = (r) => [...new Set([r.bars[0], r.bars.at(-1)].map(nameOf))].join(" to ");
  const places = rows.filter((r) => r === own || isFree(r, bar)).map((r) => `<option value="${r.id}"${r === own ? " selected" : ""}>${esc(rowName(r))}</option>`).join("");
  $("editor").innerHTML = `<label>Name<input id="name" value="${esc(nameOf(bar))}" placeholder="${TEAMS.get(bar.id).name}" maxlength="${NAME_MAX}" autocomplete="off" /></label>
    <label>From<select id="from">${options(bar.from, (y) => y <= bar.to)}</select></label>
    <label>To<select id="to">${options(bar.to, (y) => y >= bar.from)}</select></label>
    <label>Row<select id="row">${places}${own.bars.length > 1 ? `<option value="">Own row</option>` : ""}</select></label>
    <button class="button" type="button" id="up"${at ? "" : " disabled"}>Row up</button>
    <button class="button" type="button" id="down"${at < rows.length - 1 ? "" : " disabled"}>Row down</button>
    <button class="button" type="button" id="remove">Remove</button>
    <button class="button" type="button" id="close">Close</button>`;
}

function drawBench() {
  const list = missing(rows);
  const group = (title, teams, button) => teams.length ? `<h3 class="tl-group">${title}</h3><ul class="tl-bench">${teams.map((t) => `<li>
    <div><h3>${t.name}</h3><p>${t.team ? `Real years: ${span(t)}` : `Aimed for ${t.from}. ${t.story} <a href="${t.source}">Source</a>`}</p></div>
    <button class="button" type="button" data-add="${t.id}" aria-label="${button}: ${t.name}">${button}</button></li>`).join("")}</ul>` : "";
  $("bench").innerHTML = group("Gone from your timeline", list.filter((t) => t.team), "Bring back") + group("Never raced", list.filter((t) => !t.team), "Let them race")
    || `<p class="empty">Every team is on the grid.</p>`;
}

function draw() {
  const active = document.activeElement; // drawing again replaces the buttons: put the focus back
  const focus = active?.id && $("editor").contains(active) ? `#${active.id}` : active?.dataset?.id ? `[data-id="${active.dataset.id}"]` : null;
  drawTimeline();
  drawEditor();
  drawBench();
  $("undo").disabled = !past.length;
  if (focus) document.querySelector(focus)?.focus({ preventScroll: true });
}

function select(id) { selected = id; draw(); }

$("timeline").addEventListener("click", (e) => {
  const id = e.target.closest("[data-id]")?.dataset.id;
  if (id) select(id === selected ? null : id);
});
// Every move starts again from the timeline before the drag, so going back gives the neighbours their seasons back
$("timeline").addEventListener("pointerdown", (e) => {
  const id = e.target.dataset.drag;
  if (!id || e.button) return;
  e.preventDefault();
  drag = { id, end: e.target.classList.contains("to") ? "to" : "from", before: rows, x: e.clientX, bar: findBar(rows, id), pointer: e.pointerId, column: $("timeline").clientWidth / YEARS.length, scroll: $("timeline").parentElement.scrollLeft };
  selected = id;
  draw();
});
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.pointer) return;
  const by = Math.round((e.clientX - drag.x + $("timeline").parentElement.scrollLeft - drag.scroll) / drag.column);
  let { from, to } = drag.bar;
  if (drag.end === "to") to = Math.max(from, to + by); else from = Math.min(to, from + by);
  const next = setYears(drag.before, drag.id, from, to), now = findBar(rows, drag.id), then = findBar(next, drag.id);
  if (now.from === then.from && now.to === then.to) return;
  rows = next;
  say(`${called(drag.id)}: ${span(then)}`);
  drawTimeline();
});
function drop(e) {
  if (!drag || e.pointerId !== drag.pointer) return;
  const next = rows, was = drag.bar, now = findBar(rows, drag.id);
  rows = drag.before;
  drag = null;
  if (e.type === "pointercancel" || (was.from === now.from && was.to === now.to)) draw();
  else change(next, $("status").textContent);
}
addEventListener("pointerup", drop);
addEventListener("pointercancel", drop);

// A team held by its middle goes to another row (mouse; on a touch screen that would block scrolling, the Row menu does the same)
$("timeline").addEventListener("pointerdown", (e) => {
  const pick = e.target.closest(".tl-pick");
  if (!pick || e.button || e.pointerType === "touch") return;
  lift = { id: pick.dataset.id, y: e.pageY, pointer: e.pointerId, bar: pick.parentElement, on: false, next: null };
});
const unmark = () => document.querySelectorAll(".tl-row.into, .tl-row.above, .tl-row.below").forEach((r) => r.classList.remove("into", "above", "below"));
addEventListener("pointermove", (e) => {
  if (!lift || e.pointerId !== lift.pointer) return;
  if (!lift.on && Math.abs(e.pageY - lift.y) < 10) return;
  lift.on = true;
  if (e.clientY < 100) scrollBy(0, -14);
  else if (e.clientY > innerHeight - 40) scrollBy(0, 14);
  lift.bar.classList.add("lift");
  lift.bar.style.transform = `translateY(${e.clientY + scrollY - lift.y}px)`;
  unmark();
  const els = [...document.querySelectorAll(".tl-row")];
  const i = Math.max(0, els.findIndex((r, n) => e.clientY < r.getBoundingClientRect().bottom || n === els.length - 1));
  const box = els[i].getBoundingClientRect(), part = (e.clientY - box.top) / box.height, row = rows[i];
  // The middle of a row with those years free: into it. Its edges, or a row that is taken: a row of its own there
  if (part > 0.25 && part < 0.75 && isFree(row, findBar(rows, lift.id))) {
    els[i].classList.add("into");
    lift.next = () => moveTo(rows, lift.id, row.id);
  } else {
    els[i].classList.add(part < 0.5 ? "above" : "below");
    lift.next = () => moveOut(rows, lift.id, (part < 0.5 ? row : rows[i + 1])?.id);
  }
});
function land(e) {
  if (!lift || e.pointerId !== lift.pointer) return;
  const next = lift.on && e.type === "pointerup" ? lift.next() : rows, { id, on } = lift;
  lift = null;
  if (!on) return; // a click
  selected = id;
  if (next === rows) draw();
  else change(next, `${called(id)} moved.`);
}
addEventListener("pointerup", land);
addEventListener("pointercancel", land);

// The name changes on the timeline while it is typed; one Undo for all of it
let naming = false;
$("editor").addEventListener("focusin", () => { naming = false; });
$("editor").addEventListener("input", (e) => {
  if (e.target.id !== "name") return;
  if (!naming) past.push(rows);
  naming = true;
  rows = setName(rows, selected, e.target.value);
  keep();
  drawTimeline();
  $("undo").disabled = false;
});
$("editor").addEventListener("change", (e) => {
  if (e.target.id === "name") return;
  if (e.target.id === "row") {
    const to = e.target.value;
    change(to ? moveTo(rows, selected, to) : moveOut(rows, selected), to ? `${called(selected)} moved.` : `${called(selected)} has its own row, at the bottom.`);
    return;
  }
  const from = +$("from").value, to = +$("to").value;
  change(setYears(rows, selected, from, to), `${called(selected)}: ${span({ from, to })}`);
});
$("editor").addEventListener("click", (e) => {
  const id = selected, name = id && called(id);
  if (e.target.id === "up") change(moveRow(rows, id, -1), "Row moved up.");
  if (e.target.id === "down") change(moveRow(rows, id, 1), "Row moved down.");
  if (e.target.id === "remove") change(removeBar(rows, id), `${name} removed. It waits below the timeline.`);
  if (e.target.id === "close") select(null);
});
$("bench").addEventListener("click", (e) => {
  const id = e.target.dataset.add;
  if (!id) return;
  selected = id;
  change(addTeam(rows, id), `${TEAMS.get(id).name} is on the timeline. Now choose its years.`);
  document.querySelector(`[data-id="${id}"]`).focus({ preventScroll: true });
  document.querySelector(".tl-bar.on").scrollIntoView({ block: "center", inline: "center" });
});

$("undo").addEventListener("click", () => { rows = past.pop(); say("Undone."); keep(); draw(); });
$("reset").addEventListener("click", () => change(realTimeline(), "Back to real history. Undo brings your timeline back."));
$("save").addEventListener("click", () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([writeTimeline(rows)], { type: "application/json" }));
  a.download = "f1-timeline.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
$("open").addEventListener("click", () => $("file").click());
$("file").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const read = readTimeline(await file.text());
  e.target.value = ""; // the same file can be opened again
  if (read) change(read, `${file.name} opened.`);
  else say(`${file.name} is not a timeline saved here. Nothing changed.`);
});

draw();
