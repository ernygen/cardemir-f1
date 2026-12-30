import { DEFAULT_SEASON, MIN_SEASON, MAX_SEASON } from "./config.js?v=14";
import * as api from "./providers/f1ApiProvider.js?v=14";
import { IMAGES } from "./data/images.js?v=14";
import { parseHash, formatHash } from "./urlState.js?v=14";
import { SUMMARY } from "./data/summary.js?v=14";
import { GRID } from "./data/grid.js?v=14";
import { rescore, hasChampionship, SCORING_LABELS } from "./scoring.js?v=14";
import { pointsSeries, chartSvg } from "./chart.js?v=14";
import { gainStats, driverProfile, teamProfile, careerMates, yearRanges } from "./profile.js?v=14";
import { driverPhoto, driverPhotoYear, eraPhoto, teamCarPhotoYear, oldCarPhoto, teamLogo, trackPhoto, teamColor as colorIn, logoColor, boxColor, colorLogo, oldLogo, imgTag, flagImg, wikiImg, wikiLogoImg, wikiGpImg, hydrateWiki, f1Headshot } from "./assets.js?v=14";
import { EXPLAIN, RECORD_NOTE, example } from "./explain.js?v=14";
import { CIRCUITS, OLD_LAYOUTS } from "./data/circuits.js?v=14";
import { TRACKS } from "./data/trackWinners.js?v=14";
import { layoutIn, layouts, topWins, trackStats } from "./trackStats.js?v=14";
import { getPowerRankings, saveRoundPowerRankings, clearRoundPowerRankings, resetAllPowerRankings, parsePowerInput, formatPowerItems, exportPowerLine } from "./powerRankings.js?v=14";

const $ = (id) => document.getElementById(id);
const TABS = [
  // key, menu label, page title (when longer)
  ["tracks", "Tracks"], ["drivers", "Drivers", "Drivers' Championship"], ["teams", "Constructors", "Constructors' Championship"],
  ["qr", "Results", "Race results"], ["pg", "Position Gain"], ["reverse", "Reverse", "Reverse Championship"],
  ["power", "Power Rankings"],
  ["history", "History"], ["records", "Records"],
];
const PG_MODES = [
  ["pg", "Position Gain", "Places won minus places lost"],
  ["pgnn", "PGNN", "Only places won count"],
  ["pgc", "PGC", "F1 points for the best gains, ties shared"],
  ["pgns", "PGNS", "F1 points for the best gains, ties not shared"],
];
const REAL_MODES = [
  ["official", "Championship", "The real points"],
  ["quali", "Qualifying", "Points for the grid, not the race"],
  ["nosprint", "No sprints", "Only Grands Prix count"],
];
const isOwn = (scoring) => scoring === "quali" || scoring === "nosprint"; // a championship of its own, not a points system
const ROUND_TABS = new Set(["qr", "pg", "reverse", "power"]);
const cache = new Map();
let S = { season: DEFAULT_SEASON, tab: "drivers", round: "", pgmode: "pg", driver: "", team: "", track: "", scoring: "official", powerSort: "pts", q: "", data: null, loading: false };
let TO_TOP = false; // a followed link starts at the top of the new page; Back keeps the place
let PR_SELECTED_ROUND = null;
let PR_EDITOR_OPEN = true;
// Power editor shows only in the owner's browser: open the site once with #admin (#noadmin turns it off).
// shortcut: a browser flag, not security. Editor saves only touch that browser; shared data changes go through the repo.
const IS_ADMIN = (() => {
  try {
    if (location.hash === "#admin") localStorage.setItem("cardemir_admin", "1");
    if (location.hash === "#noadmin") localStorage.removeItem("cardemir_admin");
    return localStorage.getItem("cardemir_admin") === "1";
  } catch { return false; }
})();

const fmtPts = (v) => Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

function matchQ(...parts) {
  return parts.join(" ").toLocaleLowerCase("en").includes(S.q);
}

async function loadSeason(season) {
  if (cache.has(season)) return cache.get(season);
  const data = await api.loadSeason(season);
  cache.set(season, data);
  return data;
}

// URL hash <-> view state (shareable links). Season/tab/driver changes add a history entry, the rest replace it.
const RANGE = { min: Number(MIN_SEASON), max: Number(MAX_SEASON) };
function readHash() {
  const h = parseHash(location.hash, RANGE);
  Object.assign(S, { season: h.season, tab: h.tab, pgmode: h.mode, round: h.round, driver: h.driver, team: h.team, track: CIRCUITS[h.track] ? h.track : "", scoring: h.scoring });
}
const viewHash = () => formatHash({
  season: S.season, tab: S.tab, driver: S.driver, team: S.team, track: S.driver || S.team ? "" : S.track, scoring: S.tab === "drivers" || S.tab === "teams" ? S.scoring : "",
  mode: S.tab === "pg" ? S.pgmode : "", round: ROUND_TABS.has(S.tab) ? S.round : "", // only where the tab uses them
});
function syncHash() {
  const h = viewHash();
  if (h === location.hash) return;
  const cur = parseHash(location.hash, RANGE);
  const push = cur.season !== S.season || cur.tab !== S.tab || cur.driver !== S.driver || cur.team !== S.team || cur.track !== S.track;
  history[push ? "pushState" : "replaceState"](null, "", h || location.pathname + location.search);
}
// Menu links carry the season, so they also work in a new tab
function markTab() {
  for (const a of $("tabs").children) {
    if (!a.dataset.t) continue; // the what-if link keeps its own address
    a.href = formatHash({ season: S.season, tab: a.dataset.t }) || "./";
    if (a.dataset.t === S.tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  const [, label, title] = TABS.find(([k]) => k === S.tab);
  $("title").textContent = S.driver ? "Driver profile" : S.team ? "Team profile" : S.track ? "Circuit" : title || label;
}
function setMenu(open) {
  document.querySelector(".header").classList.toggle("open", open);
  $("menuButton").setAttribute("aria-expanded", String(open));
}
function syncControls() {
  $("season").value = S.season;
  markTab();
  $("scoring").value = S.scoring;
}

async function boot() {
  readHash();
  // season list
  const years = [];
  for (let y = Number(MAX_SEASON); y >= Number(MIN_SEASON); y--) years.push(String(y));
  $("season").innerHTML = years.map((y) => `<option ${y === S.season ? "selected" : ""}>${y}</option>`).join("");
  // The what-if pages are separate pages, so their link is a plain one after the tabs
  $("tabs").innerHTML = TABS.map(([k, l]) => `<a data-t="${k}">${l}</a>`).join("") + `<a href="./timeline.html">What-if</a>`;
  $("tabs").onclick = (e) => {
    const a = e.target.closest("a");
    if (!a || !a.dataset.t || e.ctrlKey || e.metaKey || e.shiftKey) return; // let the browser open a new tab or another page
    e.preventDefault();
    S.tab = a.dataset.t;
    S.driver = S.team = S.track = S.round = "";
    setMenu(false);
    render();
    window.scrollTo(0, 0);
  };
  $("menuButton").onclick = () => setMenu($("menuButton").getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", (e) => { if (!e.target.closest(".header")) setMenu(false); });
  $("season").onchange = async () => { S.season = $("season").value; S.round = ""; PR_SELECTED_ROUND = null; await refresh(); };
  $("seasonNav").onclick = (e) => {
    const step = e.target.closest("button")?.dataset.step;
    if (!step) return;
    $("season").value = step === "first" ? MIN_SEASON : step === "last" ? MAX_SEASON : String(Number(S.season) + Number(step));
    $("season").onchange();
  };
  $("search").oninput = () => { S.q = $("search").value.toLocaleLowerCase("en"); render(); };
  $("roundFilter").onchange = () => {
    S.round = $("roundFilter").value;
    if (/^\d+$/.test(S.round)) PR_SELECTED_ROUND = Number(S.round); // GP picked: editor follows (sprints have no rankings)
    render();
  };
  $("scoring").innerHTML = SCORING_LABELS.map(([k, l]) => `<option value="${k}">Scoring: ${l}</option>`).join("");
  $("scoring").onchange = () => { S.scoring = $("scoring").value; render(); };
  const POWER_SORTS = [
    ["pts", "Sort: Total points (25-1)"],
    ["avg", "Sort: Average score"],
    ["score", "Sort: Total score"],
  ];
  const pSort = $("powerSort");
  if (pSort) {
    pSort.innerHTML = POWER_SORTS.map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
    pSort.onchange = () => { S.powerSort = pSort.value; render(); };
  }
  syncControls();
  setInterval(showNextRace, 60000);
  $("content").addEventListener("click", (e) => {
    const a = e.target.closest("a, button");
    if (a) { TO_TOP = a.matches('a[href^="#"]:not([data-stay])') && !(e.ctrlKey || e.metaKey || e.shiftKey); return; }
    const card = e.target.closest("[data-href]"); // the whole race card is clickable
    if (card) { TO_TOP = true; location.hash = card.dataset.href; }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("menuButton").getAttribute("aria-expanded") === "true") { setMenu(false); $("menuButton").focus(); }
    else if (S.driver || S.team || S.track) { S.driver = S.team = S.track = ""; render(); }
  });
  window.addEventListener("popstate", () => {
    const loaded = S.data && S.data.season;
    readHash();
    syncControls();
    if (loaded !== S.season) refresh(); else render();
  });
  await refresh();
}

async function refresh() {
  const want = S.season;
  S.loading = true;
  for (const b of $("seasonNav").querySelectorAll("button")) b.disabled = want === (["first", "-1"].includes(b.dataset.step) ? MIN_SEASON : MAX_SEASON);
  $("statLine").textContent = `loading ${S.season}...`;
  $("content").innerHTML = "";
  try {
    const data = await loadSeason(want);
    if (want !== S.season) return; // another year was picked meanwhile
    S.data = data;
    fillRounds();
    render();
  } catch (e) {
    if (want !== S.season) return;
    $("statLine").textContent = "Error: " + e.message;
    $("content").innerHTML = `<div class="card"><div class="cb">Couldn't load this season</div><div class="cm">Check your connection/API, then retry.</div><div class="actions"><button id="retry" class="button">Retry</button></div></div>`;
    const b = $("retry");
    if (b) b.onclick = () => { cache.delete(S.season); refresh(); };
  } finally { if (want === S.season) S.loading = false; }
}

function fillRounds() {
  const sel = $("roundFilter");
  const page = S.driver || S.team || S.track; // driver, team and circuit pages have nothing to filter
  const records = S.tab === "records" && !page;
  $("seasonNav").style.visibility = records ? "hidden" : "";
  $("search").style.display = records || page ? "none" : "";
  $("search").placeholder = S.tab === "tracks" ? "Search race, circuit or country" : "Search driver or team";
  $("search").setAttribute("aria-label", $("search").placeholder);
  $("scoring").style.display = !page && (S.tab === "drivers" || S.tab === "teams") && !isOwn(S.scoring) ? "" : "none";
  $("powerSort").style.display = !page && S.tab === "power" && !S.round ? "" : "none";
  $("powerSort").value = S.powerSort;
  const show = !page && ROUND_TABS.has(S.tab);
  sel.style.display = show ? "" : "none";
  if (!show) return;
  const evs = S.data.events;
  sel.innerHTML = `<option value="">Whole season (${evs.length} events)</option>` +
    evs.map((r) => `<option value="${r.key}" ${String(r.key) === S.round ? "selected" : ""}>${r.sprint ? `R${r.round}S` : `R${r.round}`} — ${esc(r.name)}</option>`).join("");
}

// Cardemir Symbols icon: u trophy, y lightning, s stopwatch (full list in styles.css)
// Cardy underlines the last word of a line when it ends in y. "Johnny Herbert" on two lines would get the line under Johnny: switch it off there.
const nameTitle = (name) => `<h2 class="name${/\p{L}{3}y\s/u.test(name) ? " noline" : ""}">${esc(name)}</h2>`;
const sym = (letter, label) => `<span class="symbol" role="img" aria-label="${label}" title="${label}">${letter}</span>`;

function table(head, rows) {
  return `<div class="tscroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="${head.length}" class="empty">No results</td></tr>`}</tbody></table></div>`;
}

// A header sits centred above its numbers; the numbers line up on the right among themselves. Phones: mark secondary columns (class hm, hidden ≤600px);
// Team only goes in tables that also list the driver.
const MOBILE_HIDE = ["Status", "Number 1s", "Gap", "Sprints", "Score sum", "Avg score", "Avg start", "Avg finish", "Gained", "Lost", "Best race", "Car", "Drivers", "PGC", "Podiums", "Reverse", "Power"];
const running = () => S.data && api.pointsLeft(S.data) > 0; // races still to come
const changeNote = (last) => running() ? ` • arrows compare with the previous ${last}` : "";
function dressTables(root) {
  for (const t of root.querySelectorAll("table")) {
    const change = [...t.tHead?.rows[0]?.cells || []].findIndex((th) => th.textContent === "Δ");
    if (change >= 0 && !running()) for (const r of t.rows) if (r.cells.length > 1) r.cells[change].remove(); // a finished season: nothing moves any more
    const ths = [...t.tHead?.rows[0]?.cells || []];
    const first = t.tBodies[0]?.rows[0];
    ths.forEach((th, i) => th.classList.toggle("right", Boolean(first?.cells[i]?.matches(".num, .pts"))));
    if (t.matches(".matrix, .keep")) continue;
    ths.forEach((th, i) => {
      const cells = [...t.tBodies[0].rows].map((r) => r.cells[i]).filter(Boolean);
      if (th.textContent === "Team" && cells[0]?.querySelector(".logo")) th.innerHTML = `<span class="teamh">Team</span>`; // centred over the logos
      if (th.textContent === "Δ") for (const c of [th, ...cells]) c.classList.add("mid");
      if (!th.matches(".right")) return;
      const longest = cells.map((c) => (c.textContent.trim().match(/^[+−±]?\d+(\.\d+)$/) || [])[1] || "").sort((x, y) => y.length - x.length)[0];
      const chars = Math.max(...cells.map((c) => c.textContent.trim().length)); // every digit is 1ch wide
      for (const c of cells) {
        const box = document.createElement("span");
        box.className = "nbox";
        box.style.minWidth = chars + "ch";
        const [, frac] = c.textContent.trim().match(/^[+−±]?\d+(\.\d+)?$/) || [, null];
        box.append(...c.childNodes);
        if (frac !== null && frac !== longest) { // invisible digits, so the decimal points line up
          const pad = document.createElement("span");
          pad.className = "npad";
          pad.setAttribute("aria-hidden", "true");
          pad.textContent = longest.slice((frac || "").length);
          box.append(pad);
        }
        c.append(box);
        c.classList.add("mid");
      }
    });
    const heads = ths.map((c) => c.textContent.replace(" ▼", ""));
    heads.forEach((h, i) => { if (h === "Gained" || h === "Lost") for (const r of t.rows) r.cells[i]?.classList.add("ht"); }); // too wide for a tablet
    const hide = heads.map((h, i) => (MOBILE_HIDE.includes(h) || (h === "Team" && heads.includes("Driver")) ? i : -1)).filter((i) => i >= 0);
    if (!hide.length) continue;
    for (const r of t.rows) if (r.cells.length === heads.length) hide.forEach((i) => r.cells[i].classList.add("hm"));
  }
}

// Race top 3 (by finish)
function medalClass(finish) {
  return finish === 1 ? "m1" : finish === 2 ? "m2" : finish === 3 ? "m3" : "";
}

// Driver season-average grid / finish (for PGC totals)
function avgQF(d, id, counts = "classified") {
  let gS = 0, gN = 0, fS = 0, fN = 0;
  for (const ev of d.events) {
    const row = ev.drivers.find((y) => y.id === id);
    if (!row) continue;
    const raw = String(row.gridRaw);
    if (/^\d+$/.test(raw) && Number(raw) > 0) { gS += Number(raw); gN++; }
    if (row[counts]) { fS += row.finish; fN++; }
  }
  const a = (s, n) => n ? (Math.round(s / n * 10) / 10) : "–";
  return [a(gS, gN), a(fS, fN)];
}

// Countdown to the next race of the loaded season (hidden once it's over)
function showNextRace() {
  const el = $("nextRace");
  const n = S.data && api.nextRace(S.data.schedule, new Date());
  el.hidden = !n;
  if (!n) return;
  const mins = Math.max(0, Math.floor((n.date - Date.now()) / 60000));
  const when = n.date.toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  el.innerHTML = `<span class="mut">Next</span> <b>${esc(n.name)}</b> · ${when} · in <b class="num">${Math.floor(mins / 1440)}d ${Math.floor((mins % 1440) / 60)}h</b>`;
}

// --- Championship battles (drivers, season still running) ---
const REACH_HINT = "Hover or tap a position number to see who can still finish there.";

// Cards for P1–P3: who can still finish there, and by how much they trail/lead the current holder
function battlesHtml(all, reach, ptsLeft) {
  const cards = [1, 2, 3].filter((n) => all[n - 1]).map((n) => {
    const holder = all[n - 1];
    const contenders = all.filter((x) => reach.get(x.id).best <= n && reach.get(x.id).worst >= n);
    const label = n === 1 ? "Title" : `Battle for P${n}`;
    if (contenders.length <= 1) {
      return `<div class="battle decided"><div class="bhead"><span>${label}</span><span class="tag champ">Decided</span></div>
        <div class="bname">${driverLink(holder.id, holder.name)}${n === 1 ? " is champion" : ` locked in P${n}`}</div>
        <div class="bmeta">Only ${ptsLeft} pts left to win.</div></div>`;
    }
    const rivals = contenders.filter((x) => x !== holder).map((x) => `${driverLink(x.id, x.family || x.name)} <span class="num">${signed(x.value - holder.value)}</span>`);
    return `<div class="battle"><div class="bhead"><span>${label}</span><span class="tag">Open · ${contenders.length} drivers</span></div>
      <div class="bname">${driverLink(holder.id, holder.name)} holds it</div>
      <div class="bmeta">${rivals.join(", ")} · ${ptsLeft} pts left</div></div>`;
  });
  return `<section class="battles" aria-label="Championship battles">${cards.join("")}</section>`;
}

// Hover/focus/tap a rank: highlight drivers whose reachable range includes it
// Chart: hovering/focusing a line or legend entry highlights that driver
function initChart() {
  const card = document.querySelector("#content .chartcard");
  if (!card) return;
  const hl = (id) => {
    card.classList.toggle("dim", Boolean(id));
    card.querySelectorAll("[data-id]").forEach((el) => el.classList.toggle("hl", el.dataset.id === id));
  };
  card.querySelectorAll("[data-id]").forEach((el) => {
    el.onmouseenter = el.onfocus = () => hl(el.dataset.id);
    el.onmouseleave = el.onblur = () => hl(null);
  });
}

function initReach() {
  const note = $("reachNote");
  const tbl = note && note.parentElement.querySelector("table");
  if (!tbl) return;
  let pinned = null;
  const show = (n) => {
    const hits = [];
    tbl.classList.toggle("reachmode", n !== null);
    for (const tr of tbl.querySelectorAll("tr[data-reach]")) {
      const [b, w] = tr.dataset.reach.split("-").map(Number);
      const hit = n !== null && n >= b && n <= w;
      tr.classList.toggle("reach", hit);
      if (hit) hits.push(tr.dataset.name);
    }
    for (const btn of tbl.querySelectorAll(".rankbtn")) btn.classList.toggle("on", Number(btn.dataset.rank) === n);
    note.innerHTML = n === null ? REACH_HINT : `<b>Can still finish P${n}:</b> ${hits.map(esc).join(", ") || "—"}`;
  };
  for (const btn of tbl.querySelectorAll(".rankbtn")) {
    const n = Number(btn.dataset.rank);
    btn.onmouseenter = btn.onfocus = () => show(n);
    btn.onmouseleave = btn.onblur = () => show(pinned);
    btn.onclick = () => { pinned = pinned === n ? null : n; show(pinned); };
  }
}

// Last event team points (left panel)
function lastRoundTeams(last) {
  const tm = new Map();
  for (const x of last.drivers) {
    if (!tm.has(x.teamId)) tm.set(x.teamId, { id: x.teamId, name: x.team, v: 0, w: 0 });
    const t = tm.get(x.teamId);
    t.v += x.realPoints;
    if (x.finish === 1) t.w++;
  }
  return [...tm.values()].sort((a, b) => b.v - a.v);
}

// --- Links: everything that has a page is a real link, so it also opens in a new tab ---
const link = (o) => formatHash({ season: S.season, tab: S.tab, ...o }) || "#";
const raceHref = (key, season = S.season) => link({ season, tab: "qr", round: key });
const seasonLink = (y, o = {}) => `<a class="plain" href="${link({ season: y, tab: "drivers", ...o })}">${y}</a>`;
const driverLink = (id, name, season = S.season) => `<a class="plain" href="${link({ season, driver: id })}">${esc(name)}</a>`;
const teamLink = (id, name, season = S.season) => `<a class="plain" href="${link({ season, team: id })}">${esc(name)}</a>`;
const raceFlag = (ev) => flagImg(S.data.schedule.find((s) => s.round === parseInt(ev.key ?? ev.round))?.country); // key "2S" = sprint of round 2
const raceLink = (ev) => `${raceFlag(ev)} <a class="plain" href="${raceHref(ev.key ?? ev.round)}">${esc(ev.name)}</a>`;

// --- Pictures ---
const PHOTO_W = { dphoto: 56, "dphoto sm": 44, cardphoto: 150 }; // CSS width of each photo box
// Driver photo, never from another year's kit: 2026 cutout (2026), photo of that year (2019-2025), photo of that time (eraPhoto),
// else saved Wikipedia portrait (data/images.js), else F1 headshot (~2014+), else live Wikipedia.
function photoFor(x, cls, season = S.season) {
  const y = Number(season);
  const f1 = (y === 2026 && (driverPhoto(x.code) || driverPhoto(x.id)))
    || driverPhotoYear(y, x.teamId, x.given, x.family) || eraPhoto(y, x.id)
    || IMAGES.drivers[x.id] || f1Headshot(x.given, x.family, x.id);
  return f1 ? imgTag(f1, x.name, cls, PHOTO_W[cls]) : wikiImg(x.wiki, cls, x.name);
}
// Saved-season rows (data/summary.js) have a full name only: the first word is the given name
function photoByName(x, cls, season) {
  const [given, ...family] = x.name.split(" ");
  return photoFor({ ...x, given, family: family.join(" ") }, cls, season);
}
const teamColor = (id, season = S.season) => colorIn(id, season); // the livery of that year
const lineColor = (id) => id === "mercedes" ? colorIn(id) : teamColor(id); // chart: two silver lines (McLaren too, until 2014) look the same
// Team logo: SVG (small ones on the team colour), else saved Wikipedia picture, else live Wikipedia
function logoFor(id, name, season = S.season, cls = "") {
  const l = teamLogo(season, id);
  if (l && cls) return imgTag(l, name, `logo ${cls}`);
  if (l) {
    const own = colorLogo(id, season);
    const logo = own ? `background-image:url(${own})` : `background-color:${logoColor(id, season)};--logo:url(${l})`;
    return `<span class="tlogo" role="img" aria-label="${esc(name)}" style="background:${boxColor(id, season)}"><span class="logo" style="${logo}"></span></span>`;
  }
  const old = oldLogo(id, season);
  if (old) return `<span class="tlogo ${cls}" role="img" aria-label="${esc(name)}" style="background:${old.box}"><span class="logo" style="background-image:url(${old.src})"></span></span>`;
  if (IMAGES.teams[id]) return imgTag(IMAGES.teams[id], name, `logo chip ${cls}`, cls ? 120 : 60);
  return wikiLogoImg(S.data?.teamWiki?.[id], `logo chip ${cls}`, name);
}
const bar = (teamId, season) => `<span class="tbar" style="background:${teamColor(teamId, season)}"></span>`;

// --- Table cells ---
const driverCell = (x, tag = "", cls = "dphoto") =>
  `<span class="who">${photoFor(x, cls)}<span>${bar(x.teamId)}${flagImg(x.nat)} ${driverLink(x.id, x.name)}${tag}</span></span>`;
const teamCell = (id, name, season) => id ? `<span class="who team">${logoFor(id, name, season)}${teamLink(id, name, season)}</span>` : esc(name);
const teamFlagCell = (id, name) => `<span class="who">${logoFor(id, name)}<span>${teamLogo(S.season, id) || oldLogo(id, S.season) ? "" : bar(id)}${flagImg(S.data.teamNat[id])} ${teamLink(id, name)}</span></span>`;
const teamLogoLink = (x) => `<a href="${link({ team: x.teamId })}" title="${esc(x.team)}">${logoFor(x.teamId, x.team)}</a>`;

function deltaCell(x) {
  if (x.diff === null || x.diff === undefined) return `<span class="tag">New</span>`;
  if (x.diff > 0) return `<span class="up">▲${x.diff}</span>`;
  if (x.diff < 0) return `<span class="down">▼${-x.diff}</span>`;
  return `<span class="mut">–</span>`;
}
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + fmtPts(Math.abs(v));
const gainStr = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmtPts(Math.abs(v));
// Table cell: places won blue, places lost red, no change grey. "–": did not finish
const gainHtml = (v) => v === null ? "–" : `<span class="${v > 0 ? "up" : v < 0 ? "down" : "same"}">${gainStr(v)}</span>`;
const finishStr = (x) => x.placed && !x.label ? "P" + x.finish : x.label ? x.label : x.status === "Did not start" ? "DNS" : x.status === "Disqualified" ? "DSQ" : "DNF";

// --- Building blocks shared by every championship page ---
// What this championship is: the idea, the points, and an example from a real race
function aboutHtml(key, ev) {
  const e = EXPLAIN[key];
  if (!e.points) return `<p class="intro">${e.idea}</p>`;
  const ex = ev ? example(key, ev) : "";
  return `<section class="about" aria-label="How it works">
    <div><h2>What is it?</h2><p>${e.idea}</p></div>
    <div><h2>How do you score?</h2><p>${typeof e.points === "function" ? e.points(Number(S.season)) : e.points}</p></div>
    ${ex ? `<div><h2>Example</h2><p>${esc(ex)}</p></div>` : ""}</section>`;
}
// Name in our own letters: given name small, family name in Cardy
function boardName(x) {
  return x.family && x.name.endsWith(x.family)
    ? `<span class="given">${esc(x.name.slice(0, -x.family.length).trim())}</span> <b class="family">${esc(x.family)}</b>` : `<b class="family">${esc(x.name)}</b>`;
}
// The top three with a big picture. show: how the score is written
// The top three on podium steps, as after a race: flag above, winner in the middle and highest, name on the front of the step
function podiumHtml(rows, isD, show) {
  return `<section class="stage" aria-label="Top three">${rows.slice(0, 3).map((x) => {
    const name = isD ? boardName(x) : `<b>${esc(x.name)}</b>`;
    return `<div class="step" style="--team:${teamColor(isD ? x.teamId : x.id)}">
      ${flagImg(isD ? x.nat : S.data.teamNat[x.id])}
      ${isD ? photoFor(x, "cardphoto") : logoFor(x.id, x.name, S.season, "xl")}
      <div class="block"><span class="num place">${x.rank}</span>
        <a class="plain board" href="${link(isD ? { driver: x.id } : { team: x.id })}">${name}</a>
        ${isD && x.teamId ? `<a class="stepteam" href="${link({ team: x.teamId })}" title="${esc(x.team)}">${logoFor(x.teamId, x.team)}</a>` : ""}
        <div class="num podval">${show(x)}</div></div></div>`;
  }).join("")}</section>`;
}
function chartHtml(d, opts, isD) {
  const series = pointsSeries(d, opts);
  if (!series.some((s) => s.points.some(Boolean))) return "";
  const href = (s) => link(isD ? { driver: s.id } : { team: s.id });
  return `<div class="chartcard">${chartSvg(series, d.events.map((e) => (e.sprint ? "" : "R" + e.round)), lineColor, $("content").clientWidth, href)}</div>`;
}
// Season table on the left, last race on the right (below each other on a small screen)
const twoCols = (main, sideTitle, side) => `<div class="cols"><div>${main}</div><aside><h2 class="title sech">${sideTitle}</h2>${side}</aside></div>`;
const lastTitle = (ev) => `Last race: ${raceLink(ev)}`;

// --- Our own championships: Position Gain family and Reverse share one page ---
const MODE = {
  pg: { metric: "pg", unit: "Places", show: gainStr, cell: gainHtml },
  pgnn: { metric: "pgnn", unit: "Places", show: gainStr, cell: gainHtml },
  pgc: { metric: "pgc", unit: "Pts", show: fmtPts },
  pgns: { metric: "pgc", split: false, unit: "Pts", show: fmtPts },
  reverse: { metric: "reverse", unit: "Pts", show: fmtPts },
};
const modeCard = (href, on, label, text, top, show) => `<a class="mode" href="${href}" data-stay ${on ? 'aria-current="true"' : ""}><b>${label}</b><span>${text}</span>
      ${top?.value ? `<span class="mut">Leader: ${esc(top.name)} <span class="num">${show(top.value)}</span></span>` : ""}</a>`;
// The championships on the Drivers and Constructors pages; none to choose from: no buttons
function realCards(d, who) {
  const modes = REAL_MODES.filter(([k]) => !isOwn(k) || k === S.scoring || hasChampionship(d, k));
  return modes.length < 2 ? "" : `<nav class="modes few" aria-label="Championships">${modes.map(([k, l, text]) =>
    modeCard(link({ scoring: k }), k === S.scoring || (k === "official" && !isOwn(S.scoring)), l, text, api.computeTable(rescore(d, k), { who, metric: "real" })[0], fmtPts)).join("")}</nav>`;
}
// The four ways to count Position Gain, each with its current leader
function modeCards(d) {
  return `<nav class="modes" aria-label="Ways to count Position Gain">${PG_MODES.map(([k, l, text]) => {
    const m = MODE[k], top = api.computeTable(d, { metric: m.metric, split: m.split ?? true })[0];
    return modeCard(link({ mode: k, round: S.round }), k === S.pgmode, l, text, top, m.show);
  }).join("")}</nav>`;
}
function eventRows(ev, key) {
  const m = MODE[key];
  const order = key === "reverse" ? [...ev.drivers].filter((x) => ev.reverse.has(x.id)).sort((a, b) => b.finish - a.finish)
    : m.metric === "pgc" ? ev.byGain.filter((x) => ev.pgcSplit.has(x.id))
      : [...ev.byGain, ...ev.drivers.filter((x) => !x.classified)]; // retired cars at the bottom
  return order.map((x, i) => ({ x, rank: i + 1, value: x.classified ? (m.cell || m.show)(api.scoreIn(ev, x, m.metric, m.split ?? true)) : "–" }));
}
const eventTable = (ev, key, full) => table(["#", "Driver", ...(full ? ["Team"] : []), "Start → finish", MODE[key].unit], eventRows(ev, key).filter(({ x }) => matchQ(x.name, x.code, x.team)).map(({ x, rank, value }) =>
  `<tr><td class="pos">${rank}</td><td>${driverCell(x, "", full ? "dphoto hm" : "dphoto sm hm")}</td>${full ? `<td>${teamCell(x.teamId, x.team)}</td>` : ""}<td class="num">${x.grid} → ${finishStr(x)}</td><td class="pts">${value}</td></tr>`));

function ownChampionship(d, key, R) {
  const m = MODE[key];
  const opts = { metric: m.metric, split: m.split ?? true };
  const ev = R || d.events.at(-1);
  const top = (key === "reverse" ? "" : modeCards(d)) + aboutHtml(key, d.events.at(-1));
  if (R) return [top + `<h2 class="title sech">${raceLink(R)}</h2>` + eventTable(R, key, true), R.name];
  const all = api.tableWithChanges(d, opts);
  const updown = key !== "reverse"; // Reverse does not count places
  const rows = all.filter((x) => matchQ(x.name, x.code, x.team)).map((x) => {
    const [q, r] = avgQF(d, x.id), { up, down, best } = gainStats(d, x.id, m.metric, opts.split);
    return `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td>${driverCell(x)}</td><td>${teamLogoLink(x)}</td><td class="num">${q}</td><td class="num">${r}</td>${updown ? `<td class="num">${up}</td><td class="num">${down}</td>` : ""}<td class="num">${best ? `<a class="plain" href="${raceHref(best.ev.key)}" title="${esc(best.ev.name)}">${raceFlag(best.ev)} ${m.show(best.value)}</a>` : "–"}</td><td class="pts">${(m.cell || m.show)(x.value)}</td></tr>`;
  });
  const main = `<h2 class="title sech">Season standings</h2>` + table(["#", "Δ", "Driver", "Team", "Avg start", "Avg finish", ...(updown ? ["Gained", "Lost"] : []), "Best race", m.unit], rows);
  return [top + podiumHtml(all, true, (x) => `${m.show(x.value)} ${m.unit.toLowerCase()}`) + chartHtml(d, opts, true) + twoCols(main, lastTitle(ev), eventTable(ev, key)),
    `${rows.length} drivers${changeNote("event")}`];
}

// --- Drivers' and Constructors' Championship ---
function realChampionship(d, isD) {
  const opts = { who: isD ? "drivers" : "teams", metric: "real" };
  const quali = S.scoring === "quali";
  const top = realCards(d, opts.who) + aboutHtml(isOwn(S.scoring) ? S.scoring : S.tab);
  const sd = rescore(d, S.scoring); // alternative scoring re-scores events; "official" returns d itself
  const all = api.tableWithChanges(sd, opts);
  if (quali && all.every((x) => !x.value)) return [top + `<div class="card"><div class="cm">No qualifying data for this season.</div></div>`, ""];
  const last = sd.events.at(-1);
  // Drivers: who can still finish where (only while the season is running, official scoring)
  const ptsLeft = isD && sd === d ? api.pointsLeft(d) : 0;
  const reach = api.finishRange(all, ptsLeft);
  const gap = new Map(all.map((x, i) => [x.id, !i ? "—" : all[i - 1].value === x.value ? "0" : "−" + fmtPts(all[i - 1].value - x.value)]));
  const p2 = all.filter((x) => reach.get(x.id).best <= 2 && reach.get(x.id).worst >= 2);
  const tagFor = (x) => reach.get(x.id).worst === 1 ? " " + sym("u", "Champion")
    : ptsLeft > 0 && p2.length > 1 && p2.includes(x) ? `<span class="tag">P2 fight</span>` : "";
  const rankCell = (x) => ptsLeft > 0
    ? `<td class="pos"><button type="button" class="rankbtn" data-rank="${x.rank}" aria-label="Who can still finish P${x.rank}">${x.rank}</button></td>`
    : `<td class="pos">${x.rank}</td>`;
  const rows = all.filter((x) => matchQ(x.name, x.code || "", x.team || ""));
  const sw = rows.some((x) => x.swins);
  const cars = !isD && rows.some((x) => carPhoto(x.id));
  const main = `<h2 class="title sech">Season standings</h2>` + (ptsLeft > 0 ? `<div id="reachNote" class="reachnote" aria-live="polite">${REACH_HINT}</div>` : "") + (isD
    ? table(["#", "Δ", "Driver", "Team", quali ? "Poles" : "Wins", ...(sw ? ["Sprints"] : []), "Gap", "Pts"], rows.map((x) => {
      const r = reach.get(x.id);
      return `<tr data-reach="${r.best}-${r.worst}" data-name="${esc(x.family || x.name)}">${rankCell(x)}<td>${deltaCell(x)}</td><td>${driverCell(x, tagFor(x))}</td><td>${teamCell(x.teamId, x.team)}</td><td class="num">${x.wins}</td>${sw ? `<td class="num">${x.swins || ""}</td>` : ""}<td class="mut num">${gap.get(x.id)}</td><td class="pts">${fmtPts(x.value)}</td></tr>`;
    }))
    : table(["#", "Δ", "Team", ...(cars ? ["Car"] : []), "Drivers", quali ? "Poles" : "Wins", "Gap", "Pts"], rows.map((x) =>
      `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td>${teamFlagCell(x.id, x.name)}</td>${cars ? `<td>${carFor(x.id, x.name)}</td>` : ""}<td>${teamDrivers(d, x.id)}</td><td class="num">${x.wins}</td><td class="mut num">${gap.get(x.id)}</td><td class="pts">${fmtPts(x.value)}</td></tr>`)));
  const side = isD
    ? table([quali ? "Quali" : "Finish", "Driver", "Team", "Pts"], [...last.drivers].filter((x) => x.classified).sort((a, b) => a.finish - b.finish).slice(0, 10).map((x) =>
      `<tr><td class="pos ${medalClass(x.finish)}">P${x.finish}</td><td>${driverCell(x, "", "dphoto sm")}</td><td>${teamLogoLink(x)}</td><td class="pts">${fmtPts(x.realPoints)}</td></tr>`))
    : table(["#", "Team", "Pts"], lastRoundTeams(last).map((t, i) =>
      `<tr><td class="pos ${medalClass(i + 1)}">${i + 1}</td><td>${teamFlagCell(t.id, t.name)}</td><td class="pts">${fmtPts(t.v)}</td></tr>`));
  return [top + podiumHtml(all, isD, (x) => `${fmtPts(x.value)} pts`) + chartHtml(sd, opts, isD) + (ptsLeft > 0 ? battlesHtml(all, reach, ptsLeft) : "") + twoCols(main, lastTitle(last), side),
    `${rows.length} ${isD ? "drivers" : "teams"}${changeNote("event")}`];
}
const carPhoto = (id) => teamCarPhotoYear(S.season, id) || oldCarPhoto(S.season, id);
const carFor = (id, name, cls = "carphoto", w = 130) => imgTag(carPhoto(id), name + " car", cls, w);
function teamDrivers(d, id) {
  const m = new Map();
  for (const ev of d.events) for (const x of ev.drivers) if (x.teamId === id) m.set(x.id, x);
  return [...m.values()].map((x) => driverLink(x.id, x.family || x.name)).join(", ");
}

// --- Race pages ---
// All results in one big table: a start and a finish column for every event (sprints before the Grand Prix)
function matrixHtml(d) {
  const drvs = api.getDriverStandings(d).filter((x) => matchQ(x.name, x.code, x.team));
  const start = (row) => (/^\d+$/.test(row.gridRaw) && Number(row.gridRaw) > 0 ? row.gridRaw : "PL");
  const body = drvs.map((x) => {
    const cells = d.events.map((ev) => {
      const row = ev.drivers.find((y) => y.id === x.id);
      const out = !row && ev.absent?.find((y) => y.id === x.id);
      if (out) return `<td class="num mut">–</td><td class="num mut" title="${out.status}">${out.label}</td>`;
      return row ? `<td class="num">${start(row)}</td><td class="${row.placed ? "pts" : "mut num"} ${medalClass(row.finish)}">${finishStr(row)}</td>` : `<td class="num mut">–</td><td class="num mut">–</td>`;
    });
    const [q, r] = avgQF(d, x.id, "placed");
    return `<tr><td class="drv">${bar(x.teamId)}<b class="drvcode">${esc(x.code)}</b> <span class="drvname">${driverLink(x.id, x.name)}</span></td><td class="pts avg">${q}</td><td class="pts avg">${r}</td>${cells.join("")}</tr>`;
  });
  return [aboutHtml("qr") + `<p class="mut note">Left number: starting place. Right number: finish. PL: started from the pit lane. DNF: did not finish, DNS: did not start, DNQ: did not qualify, DNPQ: did not pre-qualify, DSQ: disqualified, EX: excluded, WD: withdrew. A driver who retired near the end can still have a place. Pick a race for its full result.</p>
    <div class="tscroll"><table class="matrix"><thead><tr><th rowspan="2">Driver</th><th colspan="2">Average</th>${d.events.map((ev) => `<th colspan="2"><a class="plain" href="${raceHref(ev.key)}" title="${esc(ev.name)}">${raceFlag(ev)} R${ev.round}${ev.sprint ? " sprint" : ""}</a></th>`).join("")}</tr>
    <tr>${`<th>Start</th><th>Finish</th>`.repeat(d.events.length + 1)}</tr></thead><tbody>${body.join("")}</tbody></table></div>`,
  `${d.events.length} events × ${drvs.length} drivers`];
}
function racePage(d, R) {
  const s = d.schedule.find((x) => x.round === R.round) || {};
  const i = d.events.indexOf(R);
  const step = (ev, label) => ev ? `<a class="button" href="${raceHref(ev.key)}">${label}: ${esc(ev.name.replace(" Grand Prix", ""))}</a>` : "";
  const w = R.drivers.find((x) => x.finish === 1);
  const mover = R.byGain[0];
  const fact = (label, x, value) => x ? `<div class="pod" style="--team:${teamColor(x.teamId)}">${photoFor(x, "cardphoto")}<div><span class="mut">${label}</span><div class="podname">${flagImg(x.nat)} ${driverLink(x.id, x.name)}</div><div class="mut">${teamLink(x.teamId, x.team)}</div><div class="num podval">${value}</div></div></div>` : "";
  const last = [...R.drivers].filter((x) => x.classified).sort((a, b) => b.finish - a.finish)[0];
  const hasPower = R.powerList?.length > 0;
  const rows = [...R.drivers, ...(R.absent || [])].filter((x) => matchQ(x.name, x.code, x.team)).sort((a, b) => (a.finish ?? 99) - (b.finish ?? 99)).map((x) =>
    `<tr><td class="pos ${medalClass(x.finish)}">${finishStr(x)}</td><td>${driverCell(x)}</td><td>${teamCell(x.teamId, x.team)}</td><td class="num">${x.grid ?? "–"}</td><td class="num">${gainHtml(x.gain)}</td><td class="pts">${fmtPts(x.realPoints)}</td><td class="num">${fmtPts(R.pgcSplit.get(x.id) || 0)}</td><td class="num">${fmtPts(R.reverse.get(x.id) || 0)}</td>${hasPower ? `<td class="num">${fmtPts(R.power.get(x.id) || 0)}</td>` : ""}<td class="mut">${esc(x.status)}</td></tr>`);
  return [`<div class="racehead"><div>${flagImg(s.country)} <b>${esc(s.circuit || "")}</b> <span class="mut">Round ${R.round} · ${esc(R.date)}</span></div><div class="actions">${step(d.events[i - 1], "Previous")}${step(d.events[i + 1], "Next")}</div></div>
    <section class="podium">${fact("Winner", w, "P1")}${fact("Most places gained", mover, mover && gainStr(mover.gain))}${fact("Last to finish", last, last && "P" + last.finish)}</section>
    <p class="mut note">The last columns show what this result is worth in each championship.</p>`
    + table(["Finish", "Driver", "Team", "Start", "Gain", "F1 pts", "PGC", "Reverse", ...(hasPower ? ["Power"] : []), "Status"], rows), `${R.drivers.length} drivers`];
}
const trackHref = (id, season = S.season) => link({ season, tab: "tracks", track: id });
const raceDate = (iso) => new Date(iso + "T12:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
// Seasons before 1991 have circuits without a photo here: Wikipedia's picture of that race
const trackImg = (s) => CIRCUITS[s.circuitId] ? imgTag(trackPhoto(s.circuitId), s.circuit, "trackimg", 400) : wikiGpImg(S.season, s.name, s.wiki, "trackimg", s.circuit);
const trackMap = (file, name) => `<span class="trackmap" role="img" aria-label="Layout of ${esc(name)}" style="--map:url(images/tracks/${file}.svg)"></span>`;
const mostWins = (id) => topWins(trackStats(TRACKS.wins[id]).drivers, (x) => TRACKS.drivers[x][0]);
// The season in numbers, from its schedule and results
function tracksFacts(d) {
  const winners = {}, n = d.rounds.filter((r) => r.winner);
  for (const r of n) (winners[r.winner.id] ||= { name: r.winner.name, wins: 0 }).wins++;
  const best = Object.keys(winners).map((id) => ({ id, wins: winners[id].wins })).sort((a, b) => b.wins - a.wins);
  const fromFirst = n.filter((r) => r.drivers.find((x) => x.id === r.winner.id).grid === 1).length;
  const sprints = d.schedule.filter((s) => s.sprint || d.sprints.some((r) => r.round === s.round)).length;
  const fresh = d.schedule.filter((s) => (TRACKS.wins[s.circuitId]?.[0]?.[0] ?? S.season) >= Number(S.season)); // first race ever there
  const box = (label, value, note = "") => value ? `<div class="rkbox"><span class="mut">${label}</span><b class="num">${value}</b><span class="mut">${esc(note)}</span></div>` : "";
  return `<div class="rkgrid fit">${[
    box("Races", d.schedule.length, sprints ? `and ${sprints} sprint${sprints === 1 ? "" : "s"}` : "no sprints"),
    box("Countries", new Set(d.schedule.map((s) => s.country)).size),
    box("Different winners", best.length, best.length ? topWins(best, (id) => winners[id].name) : ""),
    box("Won from first", n.length && Math.round((fromFirst / n.length) * 100) + "%", `${fromFirst} of ${n.length} races`),
    box("New circuits", fresh.length, fresh.map((s) => CIRCUITS[s.circuitId]?.[0] || s.circuit).join(", ")),
  ].join("")}</div>`;
}
// Circuits the season does not visit
function otherTracks(d) {
  const here = new Set(d.schedule.map((s) => s.circuitId));
  const tiles = Object.keys(CIRCUITS).filter((id) => !here.has(id) && matchQ(...CIRCUITS[id].slice(0, 3)))
    .map((id) => ({ id, st: trackStats(TRACKS.wins[id]) })).sort((a, b) => b.st.races - a.st.races)
    .map(({ id, st }) => { const [name, city, country] = CIRCUITS[id];
      return `<a class="tcard tother" href="${trackHref(id)}"><span class="timg">${trackImg({ circuitId: id, circuit: name })}</span><span class="tbody"><span class="tname">${flagImg(country)} ${esc(name)}</span>
        ${trackMap(id, name)}<span class="tmeta">${esc(city)}<br>${st.races} race${st.races === 1 ? "" : "s"}, ${st.first === st.last ? st.first : `${st.first} to ${st.last}`}</span></span></a>`; });
  return tiles.length ? `<h2 class="title sech">Not in ${esc(S.season)}</h2><p class="mut note">Other circuits F1 has raced on since 1991, the most used first.</p><div class="trackgrid">${tiles.join("")}</div>` : "";
}
function tracksHtml(d) {
  const cards = d.schedule.filter((s) => matchQ(s.name, s.circuit, s.country, CIRCUITS[s.circuitId]?.[1])).map((s) => {
    const rd = d.rounds.find((r) => r.round === s.round);
    const sp = d.sprints.find((r) => r.round === s.round);
    const href = CIRCUITS[s.circuitId] ? trackHref(s.circuitId) : rd && raceHref(rd.key); // seasons before 1991 have circuits without a page
    const won = (ev, icon, label) => `<div class="twin">${sym(icon, label)} ${logoFor(ev.winner.teamId, ev.winner.team)} ${flagImg(ev.winner.nat)} ${driverLink(ev.winner.id, ev.drivers.find((x) => x.id === ev.winner.id).family)}<a class="tres" href="${raceHref(ev.key)}" aria-label="${esc(ev.name)}: full result">Result</a></div>`;
    return `<div class="tcard" ${href ? `data-href="${href}"` : ""}>
      <div class="timg">${trackImg(s)}<span class="tround">R${s.round}</span>${s.sprint || sp ? `<span class="tsprint">Sprint</span>` : ""}</div>
      <div class="tbody"><div class="tname">${flagImg(s.country)} ${href ? `<a class="plain" href="${href}">${esc(s.name)}</a>` : esc(s.name)}</div>
      ${CIRCUITS[s.circuitId] && layoutIn(s.circuitId, OLD_LAYOUTS[s.circuitId], Number(S.season)) ? trackMap(layoutIn(s.circuitId, OLD_LAYOUTS[s.circuitId], Number(S.season)), s.circuit) : ""}<div class="tmeta">${esc(s.circuit)}<br>${raceDate(s.date)}${CIRCUITS[s.circuitId] && mostWins(s.circuitId) ? `<br>Most wins: ${esc(mostWins(s.circuitId))}` : ""}</div>${rd?.winner ? won(rd, "u", "Race winner") : ""}${sp?.winner ? won(sp, "y", "Sprint winner") : ""}</div>
    </div>`;
  });
  const others = otherTracks(d);
  return [aboutHtml("tracks") + ($("search").value ? "" : tracksFacts(d)) + (cards.length ? `<div class="trackgrid">${cards.join("")}</div>` : others ? "" : `<div class="empty">No results</div>`) + others, `${d.schedule.length} races`];
}
// One circuit: facts, who won most, every winner since 1950
function trackPage(d, id) {
  const [name, city, country, km, corners, lap, lapBy, lapYear] = CIRCUITS[id];
  const here = d.schedule.filter((s) => s.circuitId === id);
  const saved = TRACKS.wins[id];
  // A season newer than the saved list: add its winners from the loaded results
  const fresh = saved.some((w) => w[0] >= Number(S.season)) ? [] : here.flatMap((s) => {
    const w = d.rounds.find((r) => r.round === s.round)?.winner;
    return w ? [{ w, row: [Number(S.season), s.round, w.id, w.teamId, d.rounds.find((r) => r.round === s.round).drivers.find((x) => x.id === w.id).grid, s.name.replace(" Grand Prix", "")] }] : [];
  });
  const rows = [...saved, ...fresh.map((f) => f.row)];
  const st = trackStats(rows);
  const who = (did) => { const n = TRACKS.drivers[did], w = fresh.find((f) => f.w.id === did)?.w; return n ? { id: did, name: n[0], nat: n[1], wiki: n[2] && `https://en.wikipedia.org/wiki/${n[2]}` } : { id: did, name: w.name, nat: w.nat }; };
  const teamName = (tid) => TRACKS.teams[tid] || fresh.find((f) => f.w.teamId === tid)?.w.team || tid;
  const box = (label, value, note = "") => value ? `<div class="rkbox"><span class="mut">${label}</span><b class="num">${value}</b>${note ? `<span class="mut">${note}</span>` : ""}</div>` : "";
  const facts = `<div class="rkgrid six">${[
    box("Length", km.toFixed(3), "km"), box("Corners", corners),
    box("Lap record", lap, lap && `${esc(lapBy)}, ${lapYear}`),
    box("Grands Prix", st.races, st.first === st.last ? st.first : `${st.first} to ${st.last}`),
    box("Won from first", st.races && Math.round((st.fromFirst / st.races) * 100) + "%", `${st.fromFirst} of ${st.races} race${st.races === 1 ? "" : "s"}`),
    box("Won from furthest back", st.back && "P" + st.back[4], st.back && `${esc(who(st.back[2]).name)}, ${st.back[0]}`),
  ].join("")}</div>`;
  const season = here.map((s) => {
    const rd = d.rounds.find((r) => r.round === s.round);
    return `<p class="trackrace">${flagImg(s.country)} <b>${esc(s.name)} ${esc(S.season)}</b> <span class="mut">Round ${s.round} · ${raceDate(s.date)}</span>${rd ? `<a class="button" href="${raceHref(rd.key)}">Full result</a>` : ""}</p>`;
  }).join("") || `<p class="trackrace mut">Not on the calendar in ${esc(S.season)}.</p>`;
  const plural = (n) => `${n} win${n === 1 ? "" : "s"}`;
  const top = `<section class="podium">${st.drivers.slice(0, 3).map((x) => { const p = who(x.id);
    return `<div class="pod" style="--team:${teamColor(x.teamId, x.last)}">${photoByName({ ...p, teamId: x.teamId }, "cardphoto", x.last)}<div><span class="mut">Last won in ${x.last}</span><div class="podname">${flagImg(p.nat)} ${driverLink(x.id, p.name, x.last)}</div><div class="num podval">${plural(x.wins)}</div></div></div>`; }).join("")}</section>`;
  const drivers = table(["#", "Driver", "Wins", "Last win"], st.drivers.slice(3, 13).map((x, i) => { const p = who(x.id);
    return `<tr><td class="pos">${i + 4}</td><td><span class="who"><span>${flagImg(p.nat)} ${driverLink(x.id, p.name, x.last)}</span></span></td><td class="num">${x.wins}</td><td class="num">${x.last}</td></tr>`; }));
  const teams = table(["#", "Team", "Wins", "Last win"], st.teams.slice(0, 10).map((x, i) =>
    `<tr><td class="pos">${i + 1}</td><td>${teamCell(x.id, teamName(x.id), x.last)}</td><td class="num">${x.wins}</td><td class="num">${x.last}</td></tr>`));
  const all = table(["Season", "Grand Prix", "Driver", "Team", "Start"], [...rows].reverse().map(([y, r, did, tid, grid, gp]) => { const p = who(did);
    return `<tr><td class="num"><a class="plain" href="${raceHref(r, y)}">${y}</a></td><td>${esc(gp)}</td><td><span class="who"><span>${flagImg(p.nat)} ${driverLink(did, p.name, y)}</span></span></td><td>${teamCell(tid, teamName(tid), y)}</td><td class="num">${grid > 0 ? grid : "PL"}</td></tr>`; }));
  const shapes = layouts(id, OLD_LAYOUTS[id], rows.map((r) => r[0]));
  const shapesHtml = shapes.length < 2 ? "" : `<h2 class="title sech">Layouts</h2><p class="mut note">The shapes F1 raced on, newest first. Small changes are left out.</p>
    <div class="trackgrid tiles">${shapes.map((x) => `<div class="tcard ttile">${trackMap(x.file, `${name}, ${x.years}`)}<span class="tbody"><span class="tname">${x.years}</span><span class="tmeta">${x.km || km} km</span></span></div>`).join("")}</div>`;
  return [`<div class="trackhead"><div class="trackshot">${trackImg({ circuitId: id, circuit: name })}</div>
      <div>${nameTitle(name)}<div class="pmeta">${flagImg(country)} <span>${esc(city === country ? city : `${city}, ${country}`)}</span></div>${season}
      <a class="button" href="${link({ tab: "tracks" })}">All tracks</a></div>
      ${trackMap(id, name)}</div>
    ${facts}${shapesHtml}
    <h2 class="title sech">Most wins here</h2>${top}
    <div class="cols even pair"><div><h2 class="title sech">${st.drivers.length > 3 ? "Drivers" : ""}</h2>${st.drivers.length > 3 ? drivers : ""}</div><div><h2 class="title sech">Teams</h2>${teams}</div></div>
    <h2 class="title sech">Every winner</h2><p class="mut note">Pick a year to see the full result of that race. Start: starting place of the winner.</p>${all}`, ""];
}

// --- Power Rankings ---
function powerPage(d, R) {
  const lastP = [...d.rounds].reverse().find((r) => r.powerList?.length);
  const top = (IS_ADMIN ? powerEditorHtml(d, R) : "") + aboutHtml("power", lastP);
  const listTable = (ev, full) => table(["Rank", "Driver", ...(full ? ["Team"] : []), "Score", "Pts"], ev.powerList.filter((x) => matchQ(x.name, x.code, x.team)).map((x) =>
    `<tr><td class="pos ${medalClass(x.rank)}">P${x.rank}</td><td>${driverCell(x, "", full ? "dphoto hm" : "dphoto sm hm")}</td>${full ? `<td>${teamCell(x.teamId, x.team)}</td>` : ""}<td class="num">${x.score ?? "–"}</td><td class="pts">${fmtPts(x.pts)}</td></tr>`));
  const none = (what) => top + `<div class="card"><div class="cb">No Power Rankings for ${esc(what)}</div><div class="cm">${IS_ADMIN ? "Enter drivers and scores in the editor above, then save." : `We collect them since 2026. <a href="${link({ season: DEFAULT_SEASON })}">Open ${DEFAULT_SEASON}</a>`}</div></div>`;
  if (R) return [R.powerList?.length ? top + `<h2 class="title sech">${raceLink(R)}</h2>` + listTable(R, true) : none(R.name), R.name];
  if (!lastP) return [none(S.season), ""];
  const sort = S.powerSort || "pts";
  const all = api.tableWithChanges(d, { metric: "power", powerSort: sort });
  const th = (col, label) => `<button type="button" class="thsort" data-sort="${col}" aria-pressed="${sort === col}">${label}${sort === col ? " ▼" : ""}</button>`;
  const on = (col) => (sort === col ? "colActive" : "");
  const rows = all.filter((x) => matchQ(x.name, x.code, x.team)).map((x) =>
    `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td>${driverCell(x)}</td><td>${teamCell(x.teamId, x.team)}</td><td class="num ${on("avg")}">${x.avgScore?.toFixed(2) ?? "–"}</td><td class="num ${on("score")}">${x.scoreCount ? fmtPts(x.scoreSum) : "–"}</td><td class="num">${x.wins}</td><td class="pts ${on("pts")}">${fmtPts(x.value)}</td></tr>`);
  const main = `<h2 class="title sech">Season standings</h2>` + table(["#", "Δ", "Driver", "Team", th("avg", "Avg score"), th("score", "Score sum"), "Number 1s", th("pts", "Pts")], rows);
  const show = { pts: (x) => `${fmtPts(x.value)} pts`, avg: (x) => `${x.avgScore?.toFixed(2) ?? "–"} avg`, score: (x) => `${fmtPts(x.scoreSum)} total` }[sort];
  return [top + podiumHtml(all, true, show) + chartHtml(d, { metric: "power" }, true) + twoCols(main, lastTitle(lastP), listTable(lastP)),
    `${rows.length} drivers${changeNote("Grand Prix")}`];
}

// --- History ---
const SYSTEMS = [["real", "Formula 1", "The real points"], ["pgc", "PGC", "Best overtaker, F1 points"], ["pgns", "PGNS", "The same, ties not shared"], ["pg", "Position Gain", "Most places won"], ["reverse", "Reverse", "Last finisher wins"]];
const systemHref = (k, y) => link({ season: y, ...(k === "real" ? { tab: "drivers" } : k === "reverse" ? { tab: "reverse" } : { tab: "pg", mode: k }) });
const seasonsSaved = Object.keys(SUMMARY.seasons).sort((a, b) => b - a);

// Champion of every saved season under each system (data/summary.js), plus where the real champion placed in PGC
function whoWouldWin() {
  const rows = seasonsSaved.map((k) => SUMMARY.seasons[k]).filter((y) => matchQ(y.season, ...SYSTEMS.flatMap(([k]) => [y.champions[k]?.name, y.champions[k]?.code]))).map((y) => {
    const cells = SYSTEMS.map(([k]) => {
      const c = y.champions[k];
      if (!c) return `<td class="mut">—</td>`;
      const row = y.drivers.find((x) => x.id === c.id);
      return `<td class="${k !== "real" && c.id === y.champions.real?.id ? "same" : ""}">${bar(c.teamId, y.season)}${flagImg(row?.nat)} ${driverLink(c.id, c.name, y.season)}${c.others.length ? ` <span class="mut">tied with ${c.others.map(esc).join(", ")}</span>` : ""}</td>`;
    });
    const r = y.drivers.find((x) => x.id === y.champions.real?.id)?.ranks.pgc;
    return `<tr><td class="num">${seasonLink(y.season, { tab: "history" })}</td>${cells.join("")}<td class="num">${r ? "P" + r : "—"}</td></tr>`;
  });
  return `<h2 class="title sech">What if? Every champion since ${seasonsSaved.at(-1)}</h2>
    <p class="intro">Same races, different rules. The first column is what really happened, the others show who would have won under our championships. Marked names won both ways. The last column is where the real champion finished in PGC.</p>`
    + table(["Season", ...SYSTEMS.map(([, l]) => l), "Champion in PGC"], rows);
}
function historyHtml(d) {
  const c = api.getChampions(d);
  const y = SUMMARY.seasons[S.season];
  const chips = `<nav class="years" aria-label="Seasons">${seasonsSaved.map((s) => `<a class="year" href="${link({ season: s })}" data-stay ${s === S.season ? 'aria-current="true"' : ""}>${s}</a>`).join("")}</nav>`;
  const cup = (f) => `<img class="cup" src="./images/trophies/${f}.webp" width="207" height="400" alt="">`;
  const champs = `<section class="podium two">
    ${c.driver ? `<div class="pod" style="--team:${teamColor(c.driver.teamId)}">${photoFor(c.driver, "cardphoto")}<div><span class="mut">World champion</span><a class="plain board" href="${link({ driver: c.driver.id })}">${boardName(c.driver)}</a><div class="mut">${flagImg(c.driver.nat)} ${teamLink(c.driver.teamId, c.driver.team)}</div><div class="num podval">${fmtPts(c.driver.value)}&nbsp;pts · ${c.driver.wins}&nbsp;wins</div></div>${cup("wdc")}</div>` : ""}
    ${c.team ? `<div class="pod" style="--team:${teamColor(c.team.id)}">${logoFor(c.team.id, c.team.name, S.season, "lg")}<div><span class="mut">Champion team</span><a class="plain board" href="${link({ team: c.team.id })}">${boardName(c.team)}</a><div class="mut">${flagImg(d.teamNat[c.team.id])} ${esc(d.teamNat[c.team.id] || "")}</div><div class="num podval">${fmtPts(c.team.value)}&nbsp;pts · ${c.team.wins}&nbsp;wins</div></div>${cup("wcc")}</div>` : ""}</section>`;
  const other = y ? `<h2 class="title sech">Same season, other rules</h2><p class="intro">Who would have won ${S.season} under our own championships? Pick one to see its full table.</p>
    <div class="cards">${SYSTEMS.slice(1).map(([k, l, text]) => {
      const w = y.champions[k];
      const x = w && (d.events.flatMap((e) => e.drivers).find((x) => x.id === w.id) || w);
      return `<a class="card sys" href="${systemHref(k, S.season)}"><b class="systitle">${l}</b><span class="mut">${text}</span>${w ? `<span class="syswho">${photoFor(x, "dphoto")}<span class="board">${boardName(x)}</span></span><span class="num podval">${flagImg(x.nat)} ${MODE[k].show(w.value)} ${MODE[k].unit.toLowerCase()}</span>` : ""}</a>`;
    }).join("")}</div>` : "";
  const winners = `<h2 class="title sech">Race winners</h2>` + table(["Driver", "Team", "Wins", "Races won"], c.winners.filter((w) => matchQ(w.name, w.code, w.team)).map((w) =>
    `<tr><td>${driverCell({ ...w, ...d.events.flatMap((e) => e.drivers).find((x) => x.id === w.id) })}</td><td>${teamCell(w.teamId, w.team)}</td><td class="pts">${w.wins}</td><td>${w.races.map((r) => `<a class="racechip" href="${raceHref(r.round)}">${raceFlag(r)} ${esc(r.name.replace(" Grand Prix", ""))}</a>`).join("")}</td></tr>`));
  return [`<p class="intro">Look back at any season: who won it, who won which race, and who would have won it under our own rules. Pick a year, or an older one (from ${MIN_SEASON}) in the list at the top.</p>${chips}
    <h2 class="title sech">${S.season}: ${c.rounds} races, ${c.differentWinners} different winners</h2>${champs}${other}${winners}${whoWouldWin()}`, `${S.season} season`];
}

// --- Records: all-time bests over the saved seasons (data/summary.js) ---
function recordsHtml() {
  const cards = SUMMARY.records.map((r) => {
    const years = String(r.season).split(", ");
    const row = SUMMARY.seasons[years.at(-1)].drivers.find((x) => x.id === r.holder.id) || r.holder;
    const tab = { bestPgSeason: { tab: "pg" }, mostPgcTitles: { tab: "pg", mode: "pgc" }, mostReverseTitles: { tab: "reverse" } }[r.key] || { tab: "drivers" };
    const where = r.race ? `<a class="plain" href="${raceHref(r.round, years[0])}">${esc(r.race)} ${years[0]}</a>${r.grid ? `, from ${r.grid} to ${r.finish}` : ""}` : years.map((y) => seasonLink(y, tab)).join(", ");
    const others = r.others?.length ? `<div class="cm">Shared with ${r.others.map((n) => {
      const y = seasonsSaved.find((s) => SUMMARY.seasons[s].drivers.some((x) => x.name === n));
      return driverLink(SUMMARY.seasons[y].drivers.find((x) => x.name === n).id, n, y);
    }).join(", ")}</div>` : "";
    return `<div class="card rec">${photoByName(row, "cardphoto", years.at(-1))}<div>
      <h2>${esc(r.label)}</h2><div class="num recv">${r.value}</div>
      <div class="podname">${flagImg(row.nat)} ${driverLink(r.holder.id, r.holder.name, years.at(-1))}</div>
      <div class="cm">${where}</div>${others}<p class="cm">${RECORD_NOTE[r.key] || ""}</p></div></div>`;
  });
  return [`<p class="intro">The best numbers of all ${seasonsSaved.length} seasons from ${seasonsSaved.at(-1)} to ${seasonsSaved[0]}. <a href="${link({ tab: "pg", mode: "pgc" })}">PGC</a> and <a href="${link({ tab: "reverse" })}">Reverse</a> are our own championships.</p><div class="records">${cards.join("")}</div>`,
    `${seasonsSaved.length} seasons`];
}

// --- Driver and team pages ---
const rk = (r) => (r ? "P" + r : "—");
const RANKS = [["real", "Championship"], ["quali", "Qualifying"], ["nosprint", "No sprints"], ["pg", "PG"], ["pgnn", "PGNN"], ["pgc", "PGC"], ["pgns", "PGNS"], ["reverse", "Reverse"], ["power", "Power"]];
function rankBoxes(ranks) {
  return `<div class="rkgrid">${RANKS.filter(([k]) => !isOwn(k) || ranks[k]).map(([k, l]) => {
    const href = link(k === "real" || isOwn(k) ? { tab: S.team ? "teams" : "drivers", scoring: k === "real" ? "" : k } : k === "reverse" || k === "power" ? { tab: k } : { tab: "pg", mode: k });
    return `<a class="rkbox" href="${href}"><span class="mut">${l}</span><b class="num">${rk(ranks[k])}</b></a>`;
  }).join("")}</div>`;
}
// Every teammate since the first saved season (older seasons: only the season on screen)
function matesHtml(d, x, h2h) {
  const saved = seasonsSaved.map((y) => {
    const rows = SUMMARY.seasons[y].drivers;
    const me = rows.find((r) => r.id === x.id);
    return { year: y, h2h: (me?.mates || []).map(([id, races, qa, qb, ra, rb]) => ({ mate: rows.find((r) => r.id === id), races, quali: [qa, qb], race: [ra, rb] })) };
  });
  if (!seasonsSaved.includes(S.season)) saved.push({ year: S.season, h2h: h2h.map((h) => ({ ...h, mate: { ...h.mate, ...api.computeTable(d, { metric: "real" }).find((r) => r.id === h.mate.id) } })) });
  const duel = (label, [a, b]) => a + b ? `<div class="duel"><span class="mut">${label}</span><b class="num${a > b ? " ahead" : ""}">${a}</b><span class="dbar" aria-hidden="true"><i style="width:${a / (a + b) * 100}%"></i></span><b class="num${b > a ? " ahead" : ""}">${b}</b></div>` : "";
  // Results before 2003 are incomplete: say so instead of showing a small number as if it were everything
  const qualiNote = (m) => {
    const known = m.quali[0] + m.quali[1];
    return known === 0 ? `<div class="cm">Qualifying results not available</div>` : known < m.races * 0.8 ? `<div class="cm">Qualifying results of ${known} races only</div>` : "";
  };
  const cards = careerMates(saved).map((m) => `<div class="matecard" style="--team:${teamColor(m.mate.teamId, m.years.at(-1))}">${photoByName(m.mate, "dphoto", String(m.years.at(-1)))}
    <div><div class="podname">${flagImg(m.mate.nat)} ${driverLink(m.mate.id, m.mate.name, String(m.years.at(-1)))}</div>
    <div class="cm">${yearRanges(m.years)} · ${m.races} ${m.races === 1 ? "race" : "races"} together</div>
    ${duel("Qualifying", m.quali)}${qualiNote(m)}${duel("Race", m.race)}</div></div>`).join("");
  return cards ? `<p class="mut note">Who finished ahead more often. Left: ${esc(x.family || x.name)}, right: the teammate.</p><div class="mates">${cards}</div>` : `<div class="empty">No teammates.</div>`;
}
function driverPage(d, id) {
  const x = api.computeTable(d, { metric: "real" }).find((y) => y.id === id);
  const p = driverProfile(d, id);
  const races = table(["Event", "Start", "Finish", "Gain", "Status"], p.races.map((r) =>
    `<tr><td>${raceLink(r)}</td><td class="num">${esc(r.grid || "–")}</td><td class="num ${r.placed ? medalClass(r.finish) : ""}">${finishStr(r)}</td><td class="num">${gainHtml(r.gain)}</td><td class="mut">${esc(r.status)}</td></tr>`));
  const career = seasonsSaved.map((y) => ({ y, r: SUMMARY.seasons[y].drivers.find((z) => z.id === id) })).filter((c) => c.r);
  const careerT = table(["Season", "Team", "Rank", "Pts", "Wins", "Podiums", "PGC"], career.map(({ y, r }) =>
    `<tr><td class="num">${seasonLink(y, { tab: S.tab, driver: id })}</td><td>${teamCell(r.teamId, r.team, y)}</td><td class="num">${rk(r.ranks.real)}</td><td class="pts">${fmtPts(r.points.real)}</td><td class="num">${r.wins}</td><td class="num">${r.podiums}</td><td class="num">${rk(r.ranks.pgc)}</td></tr>`));
  return [`<div class="phead" style="border-left-color:${teamColor(x.teamId)}">${photoFor(x, "cardphoto")}
      ${p.number ? `<span class="carno" role="img" aria-label="Car number ${esc(p.number)}" title="Car number" style="color:${teamColor(x.teamId)}">${esc(p.number)}</span>` : ""}
      <div>${nameTitle(x.name)}<div class="pmeta">${flagImg(x.nat)} ${teamCell(x.teamId, x.team)} <span class="mut">${esc(S.season)}</span></div></div>
      <a class="button" href="${link({})}">Close</a></div>
    <p class="mut note">Place in every championship this season. Pick one to see its table.</p>${rankBoxes(p.ranks)}
    <div class="cols even"><div><h2 class="title sech">Race by race</h2>${races}</div>
    <div><h2 class="title sech">All teammates</h2>${matesHtml(d, x, p.h2h)}
    ${career.length ? `<h2 class="title sech">${career.at(-1).y === seasonsSaved.at(-1) ? `Seasons since ${career.at(-1).y}` : `Career ${career.at(-1).y}–${career[0].y}`}</h2>${careerT}` : ""}</div></div>`, ""];
}
function teamPage(d, id) {
  const t = api.computeTable(d, { who: "teams", metric: "real" }).find((y) => y.id === id);
  const p = teamProfile(d, id);
  const drivers = p.drivers.map((x) => `<div class="pod" style="--team:${teamColor(id)}">${photoFor(x, "cardphoto")}<div><span class="mut">${x.starts} races</span>
    <div class="podname">${flagImg(x.nat)} ${driverLink(x.id, x.name)}</div><div class="num podval">${fmtPts(x.points)} pts</div><div class="mut">${x.wins} wins · best finish ${x.best ? "P" + x.best : "–"}</div></div></div>`).join("");
  const races = table(["Event", "Cars", "Pts"], p.races.map((r) =>
    `<tr><td>${raceLink(r)}</td><td>${[...r.cars].sort((a, b) => (a.finish ?? 99) - (b.finish ?? 99)).map((x) => `<span class="carres">${driverLink(x.id, x.code)} <span class="num ${medalClass(x.finish)}">${finishStr(x)}</span></span>`).join("")}</td><td class="pts">${fmtPts(r.points)}</td></tr>`));
  const past = seasonsSaved.map((y) => ({ y, r: SUMMARY.seasons[y].teams.find((z) => z.id === id), dr: SUMMARY.seasons[y].drivers.filter((z) => z.teamId === id) })).filter((c) => c.r);
  const pastT = table(["Season", "Drivers", "Rank", "Pts", "Wins", "Podiums", "PGC"], past.map(({ y, r, dr }) =>
    `<tr><td class="num">${seasonLink(y, { tab: S.tab, team: id })}</td><td>${dr.map((x) => driverLink(x.id, x.name, y)).join(", ")}</td><td class="num">${rk(r.ranks.real)}</td><td class="pts">${fmtPts(r.points)}</td><td class="num">${r.wins}</td><td class="num">${r.podiums}</td><td class="num">${rk(r.ranks.pgc)}</td></tr>`));
  return [`<div class="phead" style="border-left-color:${teamColor(id)}">${logoFor(id, t.name, S.season, "xl")}
      <div>${nameTitle(t.name)}<div class="pmeta">${flagImg(d.teamNat[id])} <span class="mut">${esc(S.season)} · ${fmtPts(t.value)} pts · ${t.wins} wins</span></div></div>
      ${carFor(id, t.name, "bigcar", 420)}<a class="button" href="${link({})}">Close</a></div>
    <p class="mut note">Both cars together, in every championship this season.</p>${rankBoxes(p.ranks)}
    <h2 class="title sech">Drivers</h2><section class="podium">${drivers}</section>
    <div class="cols even"><div><h2 class="title sech">Race by race</h2>${races}</div>
    ${past.length ? `<div><h2 class="title sech">Seasons since ${seasonsSaved.at(-1)}</h2>${pastT}</div>` : ""}</div>`, ""];
}

// The teams and drivers of a season that has not started (data/grid.js). Links and photos are last year's
function gridHtml() {
  const last = String(S.season - 1);
  const cards = GRID[S.season].map(([id, name, nat, entrant, ...seats]) => `<section class="gcard ${id}" style="--team:${teamColor(id)}">
    <div class="who team">${logoFor(id, name)}<div><h3>${teamLink(id, name, last)} ${flagImg(nat)}</h3><span class="mut">${esc(entrant)}</span></div></div>
    <div class="gseats">${seats.map((s) => {
      const [driver, number, isNew] = s.split(" ");
      const x = SUMMARY.seasons[last].drivers.find((y) => y.id === driver);
      return `<div>${photoByName(x, "cardphoto", last)}<div class="podname">${driverLink(x.id, x.name, last)}</div><div>${flagImg(x.nat)} <span class="num gnum">${number}</span>${isNew ? ` <span class="tag">New</span>` : ""}</div></div>`;
    }).join("")}</div></section>`).join("");
  return `<h2 class="title sech">${esc(S.season)} grid</h2><p class="mut note">The FIA entry list, teams in the order of ${last}. Photos show the ${last} kit. The standings come here after the first race. <a href="${link({ tab: "tracks" })}">See the calendar</a></p><div class="ggrid">${cards}</div>`;
}

function render() {
  const badRound = S.data && S.round && !api.getRound(S.data, S.round); // link to a round this season lacks
  const drives = (test) => S.data.events.some((ev) => ev.drivers.some(test));
  const badDriver = S.data && S.driver && !drives((x) => x.id === S.driver); // not in this season
  const badTeam = S.data && S.team && !drives((x) => x.teamId === S.team);
  if (badRound) S.round = "";
  if (badDriver) S.driver = "";
  if (badTeam) S.team = "";
  if (badRound || badDriver || badTeam) history.replaceState(null, "", viewHash() || location.pathname + location.search); // fix the entry in place so Back isn't trapped
  markTab();
  const d = S.data;
  if (!d) return;
  fillRounds();
  $("updated").textContent = `Source: ${d.source} • ${d.completed} rounds`;
  const R = S.round ? api.getRound(d, S.round) : null;
  const page = {
    tracks: () => tracksHtml(d),
    drivers: () => realChampionship(d, true),
    teams: () => realChampionship(d, false),
    qr: () => (R ? racePage(d, R) : matrixHtml(d)),
    pg: () => ownChampionship(d, S.pgmode, R),
    reverse: () => ownChampionship(d, "reverse", R),
    power: () => powerPage(d, R),
    history: () => historyHtml(d),
    records: recordsHtml,
  }[S.tab];
  // A season without a finished race has a calendar only
  const [html, stat] = S.driver ? driverPage(d, S.driver) : S.team ? teamPage(d, S.team) : S.track ? trackPage(d, S.track)
    : d.events.length || S.tab === "tracks" || S.tab === "records" ? page()
      : GRID[S.season] && (S.tab === "drivers" || S.tab === "teams") ? [gridHtml(), ""]
      : [`<div class="card"><div class="cb">${esc(S.season)} has not started yet</div><div class="cm">Results appear here after the first race. <a href="${link({ tab: "tracks" })}">See the calendar</a></div></div>`, ""];
  if (S.tab === "qr" && R && !S.driver && !S.team) $("title").textContent = R.name;
  document.querySelector(".controls").hidden = html.includes("ggrid"); // the grid has nothing to search or score yet
  $("content").innerHTML = html;
  $("statLine").textContent = stat;
  if (S.tab === "drivers") initReach();
  if (S.tab === "power") {
    if (IS_ADMIN && $("prInput")) initPowerEditor(d);
    for (const el of document.querySelectorAll("[data-sort]")) el.onclick = () => { S.powerSort = el.dataset.sort; render(); };
  }
  hydrateWiki($("content"));
  dressTables($("content"));
  initChart();
  showNextRace();
  syncHash();
  if (TO_TOP) window.scrollTo(0, 0);
  TO_TOP = false;
}

// --- Aramco Power Rankings Editor ---
function powerEditorHtml(d, R) {
  const rounds = d.rounds || [];
  const defaultRound = PR_SELECTED_ROUND || (R ? Number(R.round) : (rounds.length ? rounds[rounds.length - 1].round : 1));
  PR_SELECTED_ROUND = defaultRound;
  const allPR = getPowerRankings(S.season);
  const currentItems = allPR[defaultRound] || [];
  const textVal = formatPowerItems(currentItems);

  const roundOpts = rounds.map((r) =>
    `<option value="${r.round}" ${r.round === defaultRound ? "selected" : ""}>R${r.round} - ${esc(r.name)}</option>`
  ).join("");

  return `
  <div class="powerEditor">
    <div class="powerHeader">
      <div class="powerTitle">Aramco Power Rankings editor</div>
      <div>
        <button id="prToggleEditor" class="button">${PR_EDITOR_OPEN ? "Hide editor" : "Enter / edit scores"}</button>
      </div>
    </div>
    <div id="prEditorBody" style="${PR_EDITOR_OPEN ? "" : "display:none;"}">
      <div class="powerRow">
        <label>Round:
          <select id="prRoundSelect">${roundOpts}</select>
        </label>
        <span id="prStatusMsg" class="powerMsg"></span>
      </div>
      <div class="powerHint">
        One driver and score per line (e.g. <code>norris 9,8</code> or <code>NOR 9.8</code>). Drivers are ranked by score and get points from 25 down to 1 in equal steps. Saving here only changes this browser — to publish for everyone, copy the round's line and paste it into powerData.js on GitHub. New rounds arrive there automatically (order only) after F1 posts its Power Rankings.
      </div>
      <textarea id="prInput" class="powerTextarea" placeholder="Example:
norris 9,8
verstappen 9,6
lawson 9,2
hadjar 8,8
hulkenberg 8,6
antonelli 8,4
russell 8,2
bearman 8,0
alonso 7,8
piastri 7,6">${esc(textVal)}</textarea>
      <div class="powerActions">
        <button id="prSaveBtn" class="button primary">Save &amp; update rankings</button>
        <button id="prClearBtn" class="button">Clear this round</button>
        <button id="prExportBtn" class="button">Copy line for powerData.js</button>
        <a href="https://github.com/ernygen/cardemir-f1/edit/main/powerData.js" target="_blank" rel="noopener">Edit powerData.js on GitHub</a>
        <button id="prResetAllBtn" class="button">Reset all</button>
      </div>
    </div>
  </div>`;
}

function initPowerEditor(d) {
  const roundSel = $("prRoundSelect");
  const input = $("prInput");
  const saveBtn = $("prSaveBtn");
  const clearBtn = $("prClearBtn");
  const resetBtn = $("prResetAllBtn");
  const toggleBtn = $("prToggleEditor");
  const body = $("prEditorBody");
  const msg = $("prStatusMsg");

  if (toggleBtn && body) {
    toggleBtn.onclick = () => {
      PR_EDITOR_OPEN = !PR_EDITOR_OPEN;
      body.style.display = PR_EDITOR_OPEN ? "" : "none";
      toggleBtn.textContent = PR_EDITOR_OPEN ? "Hide editor" : "Enter / edit scores";
    };
  }

  if (roundSel && input) {
    roundSel.onchange = () => {
      PR_SELECTED_ROUND = Number(roundSel.value);
      const allPR = getPowerRankings(S.season);
      input.value = formatPowerItems(allPR[PR_SELECTED_ROUND] || []);
      if (msg) msg.textContent = "";
    };
  }

  if (saveBtn && input && roundSel) {
    saveBtn.onclick = () => {
      const rd = Number(roundSel.value);
      const items = parsePowerInput(input.value, d.drivers || []);
      if (!items.length) {
        if (msg) { msg.className = "powerMsg err"; msg.textContent = "No valid lines entered."; }
        return;
      }
      saveRoundPowerRankings(S.season, rd, items);
      api.applyPowerRankings(d, S.season);
      render();
      const newMsg = $("prStatusMsg");
      if (newMsg) {
        newMsg.className = "powerMsg ok";
        newMsg.textContent = `Saved ${items.length} drivers for R${rd}. Rankings updated.`;
      }
    };
  }

  if (clearBtn && roundSel) {
    clearBtn.onclick = () => {
      const rd = Number(roundSel.value);
      clearRoundPowerRankings(S.season, rd);
      api.applyPowerRankings(d, S.season);
      render();
      const newMsg = $("prStatusMsg");
      if (newMsg) {
        newMsg.className = "powerMsg ok";
        newMsg.textContent = `R${rd} cleared.`;
      }
    };
  }

  const exportBtn = $("prExportBtn");
  if (exportBtn) {
    exportBtn.onclick = async () => {
      try {
        await navigator.clipboard.writeText(exportPowerLine(S.season, Number(roundSel.value)));
        if (msg) { msg.className = "powerMsg ok"; msg.textContent = `Copied R${roundSel.value} — paste it over that line in powerData.js`; }
      } catch {
        if (msg) { msg.className = "powerMsg err"; msg.textContent = "Could not copy"; }
      }
    };
  }

  if (resetBtn) {
    resetBtn.onclick = () => {
      if (confirm(`Reset all saved Power Rankings for ${S.season}?`)) {
        resetAllPowerRankings(S.season);
        api.applyPowerRankings(d, S.season);
        render();
      }
    };
  }
}

boot();

// Show unexpected JS errors on screen (prevents silent "loading" hangs)
window.addEventListener("error", (e) => {
  const el = document.getElementById("statLine");
  if (el && /loading/.test(el.textContent)) el.textContent = "Error: " + (e.message || "unknown");
});
