// The what-if timeline page: draws the rows, and turns drags and clicks into the edits of timelineRules.js
import { FIRST, LAST } from "./data/teams.js?v=14";
import { TEAMS, realTimeline, setYears, removeBar, moveOut, addTeam, missing, teamsIn, findBar, readTimeline, writeTimeline } from "./timelineRules.js?v=14";
import { teamLogo, logoColor, boxColor, colorLogo, isLight } from "./assets.js?v=14";

const KEY = "cardemir-f1-timeline";
const MOST = 13; // the rules allow 26 cars
const $ = (id) => document.getElementById(id);
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);

let rows = realTimeline(), selected = null, drag = null;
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

const span = (b) => (b.from === b.to ? `${b.from}` : `${b.from} to ${b.to}`);

function barHtml(bar, alone) {
  const t = TEAMS.get(bar.id);
  let box = t.color, ink, inside = t.name, side = "";
  if (t.team) {
    box = boxColor(t.team, bar.to);
    ink = logoColor(t.team, bar.to);
    const own = colorLogo(t.team, bar.to);
    inside = `<span class="logo" style="${own ? `background-image:url(${own})` : `background-color:${ink};--logo:url(${teamLogo(bar.to, t.team)})`}"></span>`;
  } else {
    ink = isLight(box) ? "#0A0C0B" : "#FFFFFF";
    if (alone && (bar.to - bar.from + 1) * 4 < t.name.length) { // no room for the name: beside the bar
      inside = "";
      side = `<span class="tl-side${bar.to > LAST - 6 ? " left" : ""}">${t.name}</span>`;
    }
  }
  return `<div class="tl-bar${bar.id === selected ? " on" : ""}" style="grid-column:${bar.from - FIRST + 1} / ${bar.to - FIRST + 2};--box:${box};--ink-on:${ink}">
    <button type="button" class="tl-pick" data-id="${bar.id}" aria-pressed="${bar.id === selected}" aria-label="${t.name}, ${span(bar)}" title="${t.name}, ${span(bar)}">${inside}</button>
    <span class="tl-end from" data-drag="${bar.id}"></span><span class="tl-end to" data-drag="${bar.id}"></span>${side}</div>`;
}

function drawTimeline() {
  const counts = YEARS.map((y) => teamsIn(rows, y).length);
  $("timeline").innerHTML = `<div class="tl-label">Teams per season${counts.some((n) => n > MOST) ? `, red: more than ${MOST}, the rules allow 26 cars` : ""}</div>
    <div class="tl-head">${YEARS.map((y) => `<span>${y}</span>`).join("")}${counts.map((n, i) => `<span class="n${n > MOST ? " full" : ""}" title="${n} teams in ${YEARS[i]}">${n}</span>`).join("")}</div>
    ${rows.map((r) => `<div class="tl-row">${r.bars.map((b) => barHtml(b, r.bars.length === 1)).join("")}</div>`).join("")}`;
}

function drawEditor() {
  const bar = selected && findBar(rows, selected);
  $("editor").hidden = !bar;
  if (!bar) { selected = null; return; }
  const options = (on, ok) => YEARS.filter(ok).map((y) => `<option${y === on ? " selected" : ""}>${y}</option>`).join("");
  const shared = rows.some((r) => r.bars.length > 1 && r.bars.includes(bar));
  $("editor").innerHTML = `<b>${TEAMS.get(bar.id).name}</b>
    <label>From<select id="from">${options(bar.from, (y) => y <= bar.to)}</select></label>
    <label>To<select id="to">${options(bar.to, (y) => y >= bar.from)}</select></label>
    ${shared ? `<button class="button" type="button" id="out">Own row</button>` : ""}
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
  say(`${TEAMS.get(drag.id).name}: ${span(then)}`);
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

$("editor").addEventListener("change", () => {
  const from = +$("from").value, to = +$("to").value;
  change(setYears(rows, selected, from, to), `${TEAMS.get(selected).name}: ${span({ from, to })}`);
});
$("editor").addEventListener("click", (e) => {
  const id = selected, name = TEAMS.get(id)?.name;
  if (e.target.id === "out") change(moveOut(rows, id), `${name} has its own row, at the bottom.`);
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
