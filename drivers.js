// The what-if drivers page: the line-ups turned around, a row per driver. Nothing is edited here
import { FIRST, LAST } from "./data/teams.js?v=19";
import { realTimeline, findBar, readTimeline } from "./timelineRules.js?v=19";
import { DRIVERS, allLineups, careers, seasons, checkLineups } from "./lineupRules.js?v=22";
import { esc, teamLook } from "./teamLook.js?v=20";
import { flagImg } from "./assets.js?v=14";

const $ = (id) => document.getElementById(id);
const read = (key, check) => { try { return check(localStorage.getItem(key)); } catch { return null; } };
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); // hakkinen finds Häkkinen
const YEARS = Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i);
let rows, list;

function load() {
  rows = read("cardemir-f1-timeline", readTimeline) || realTimeline();
  list = careers(allLineups(rows, read("cardemir-f1-lineups", (t) => checkLineups(JSON.parse(t))) || {}));
}

function stintHtml({ team, from, to }, driver) {
  const { name, box, ink, logo } = teamLook(findBar(rows, team), to);
  const text = `${name}, ${from === to ? from : `${from} to ${to}`}`;
  return `<a class="tl-pick${logo ? "" : " small"}" href="./lineups.html#${from}" style="grid-column:${from - FIRST + 2} / ${to - FIRST + 3};--box:${box};--ink-on:${ink}" aria-label="${driver}: ${text}" title="${text}">${logo || name}</a>`;
}

function draw() {
  const text = plain($("find").value.trim());
  const found = [...list].filter(([id]) => plain(DRIVERS.get(id).name).includes(text));
  $("status").textContent = `${found.length} ${found.length === 1 ? "driver" : "drivers"}`;
  $("drivers").innerHTML = `<div class="dr-row tl-head"><span></span>${YEARS.map((y) => `<span>${y}</span>`).join("")}</div>${found.map(([id, stints]) => {
    const d = DRIVERS.get(id), n = seasons(stints), name = esc(d.name);
    return `<div class="dr-row"><div class="dr-name" title="${name}, ${n} ${n === 1 ? "season" : "seasons"}">${flagImg(d.nat)}<b>${name}</b><i>${n}</i></div>${stints.map((s) => stintHtml(s, name)).join("")}</div>`;
  }).join("")}`;
}

$("find").addEventListener("input", draw);
// The timeline or the line-ups are open next to this page: follow them
addEventListener("storage", () => { load(); draw(); });
load();
draw();
