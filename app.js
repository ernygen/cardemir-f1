import { DEFAULT_SEASON, MIN_SEASON, MAX_SEASON } from "./config.js?v=14";
import * as api from "./providers/f1ApiProvider.js?v=14";
import { IMAGES } from "./data/images.js?v=14";
import { parseHash, formatHash } from "./urlState.js?v=14";
import { SUMMARY } from "./data/summary.js?v=14";
import { rescore, SCORING_LABELS } from "./scoring.js?v=14";
import { pointsSeries, chartSvg } from "./chart.js?v=14";
import { driverProfile } from "./profile.js?v=14";
import { driverPhoto, driverPhotoYear, teamCarPhotoYear, teamLogoYear, teamLogo, trackCardPhoto, teamColor, hasTeam, imgTag, wikiImg, wikiLogoImg, wikiGpImg, hydrateWiki, f1Headshot } from "./assets.js?v=14";
import { getPowerRankings, saveRoundPowerRankings, clearRoundPowerRankings, resetAllPowerRankings, parsePowerInput, formatPowerItems, exportPowerLine } from "./powerRankings.js?v=14";

const $ = (id) => document.getElementById(id);
const TABS = [
  // key, menu label, page title (when longer)
  ["tracks", "Tracks"], ["drivers", "Drivers", "Drivers' Championship"], ["teams", "Constructors", "Constructors' Championship"],
  ["qr", "Grid / Race"], ["pg", "Position Gain"], ["ters", "Reverse", "Reverse Championship"],
  ["power", "Power Rankings"],
  ["history", "History"], ["records", "Records"],
];
const PG_MODES = [
  ["pg", "Position Gain (with negatives)"],
  ["pgnn", "Position Gain No Negative"],
  ["pgc", "PGC (split)"],
  ["pgns", "PGNS (no split)"],
];
const ROUND_TABS = new Set(["qr", "pg", "ters", "power"]);
const cache = new Map();
let S = { season: DEFAULT_SEASON, tab: "drivers", round: "", pgmode: "pg", driver: "", scoring: "official", powerSort: "pts", q: "", data: null, loading: false };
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
  Object.assign(S, { season: h.season, tab: h.tab, pgmode: h.mode, round: h.round, driver: h.driver, scoring: h.scoring });
}
const viewHash = () => formatHash({
  season: S.season, tab: S.tab, driver: S.driver, scoring: S.tab === "drivers" || S.tab === "teams" ? S.scoring : "",
  mode: S.tab === "pg" ? S.pgmode : "", round: ROUND_TABS.has(S.tab) ? S.round : "", // only where the tab uses them
});
function syncHash() {
  const h = viewHash();
  if (h === location.hash) return;
  const cur = parseHash(location.hash, RANGE);
  const push = cur.season !== S.season || cur.tab !== S.tab || cur.driver !== S.driver;
  history[push ? "pushState" : "replaceState"](null, "", h || location.pathname + location.search);
}
// Menu links carry the season, so they also work in a new tab
function markTab() {
  for (const a of $("tabs").children) {
    a.href = formatHash({ season: S.season, tab: a.dataset.t }) || "./";
    if (a.dataset.t === S.tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  }
  const [, label, title] = TABS.find(([k]) => k === S.tab);
  $("title").textContent = S.driver ? "Driver profile" : title || label;
}
function setMenu(open) {
  document.querySelector(".header").classList.toggle("open", open);
  $("menuButton").setAttribute("aria-expanded", String(open));
}
function syncControls() {
  $("season").value = S.season;
  markTab();
  $("pgMode").value = S.pgmode;
  $("scoring").value = S.scoring;
}

async function boot() {
  readHash();
  // season list
  const years = [];
  for (let y = Number(MAX_SEASON); y >= Number(MIN_SEASON); y--) years.push(String(y));
  $("season").innerHTML = years.map((y) => `<option ${y === S.season ? "selected" : ""}>${y}</option>`).join("");
  $("tabs").innerHTML = TABS.map(([k, l]) => `<a data-t="${k}">${l}</a>`).join("");
  $("tabs").onclick = (e) => {
    const a = e.target.closest("a");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return; // let the browser open a new tab
    e.preventDefault();
    S.tab = a.dataset.t;
    S.driver = "";
    setMenu(false);
    render();
    window.scrollTo(0, 0);
  };
  $("menuButton").onclick = () => setMenu($("menuButton").getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", (e) => { if (!e.target.closest(".header")) setMenu(false); });
  $("season").onchange = async () => { S.season = $("season").value; S.round = ""; PR_SELECTED_ROUND = null; await refresh(); };
  $("search").oninput = () => { S.q = $("search").value.toLocaleLowerCase("en"); render(); };
  $("roundFilter").onchange = () => {
    S.round = $("roundFilter").value;
    if (/^\d+$/.test(S.round)) PR_SELECTED_ROUND = Number(S.round); // GP picked: editor follows (sprints have no rankings)
    render();
  };
  $("pgMode").innerHTML = PG_MODES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("");
  $("pgMode").onchange = () => { S.pgmode = $("pgMode").value; render(); };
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
    const t = e.target.closest("[data-driver], [data-close]");
    if (!t) return;
    S.driver = t.dataset.driver || "";
    render();
    window.scrollTo(0, 0);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if ($("menuButton").getAttribute("aria-expanded") === "true") { setMenu(false); $("menuButton").focus(); }
    else if (S.driver) { S.driver = ""; render(); }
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
  S.loading = true;
  $("statLine").textContent = `loading ${S.season}...`;
  $("content").innerHTML = "";
  try {
    S.data = await loadSeason(S.season);
    fillRounds();
    render();
  } catch (e) {
    $("statLine").textContent = "Error: " + e.message;
    $("content").innerHTML = `<div class="card"><div class="cb">Couldn't load this season</div><div class="cm">Check your connection/API, then retry.</div><div class="actions"><button id="retry" class="button">Retry</button></div></div>`;
    const b = $("retry");
    if (b) b.onclick = () => { cache.delete(S.season); refresh(); };
  } finally { S.loading = false; }
}

function fillRounds() {
  const sel = $("roundFilter");
  const pgm = $("pgMode");
  pgm.style.display = S.tab === "pg" ? "" : "none";
  $("season").style.visibility = S.tab === "records" ? "hidden" : "";
  $("search").style.display = S.tab === "records" ? "none" : "";
  $("scoring").style.display = !S.driver && (S.tab === "drivers" || S.tab === "teams") ? "" : "none";
  const pSort = $("powerSort");
  if (pSort) {
    pSort.style.display = (S.tab === "power" && !S.round) ? "" : "none";
    pSort.value = S.powerSort || "pts";
  }
  const show = ROUND_TABS.has(S.tab);
  sel.style.display = show ? "" : "none";
  if (!show) return;
  const evs = S.data.events;
  sel.innerHTML = `<option value="">Season total (${evs.length} events)</option>` +
    evs.map((r) => `<option value="${r.key}" ${String(r.key) === S.round ? "selected" : ""}>${r.sprint ? `R${r.round}S` : `R${r.round}`} — ${esc(r.name)}</option>`).join("");
}

// Cardemir Symbols icon: u trophy, y lightning, s stopwatch (full list in styles.css)
const sym = (letter, label) => `<span class="cs" role="img" aria-label="${label}" title="${label}">${letter}</span>`;

function table(head, rows) {
  return `<div class="tscroll"><table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="${head.length}" class="empty">No results</td></tr>`}</tbody></table></div>`;
}

// Headers above number columns align right. Phones: mark secondary columns (class hm, hidden ≤600px);
// Team only goes in tables that also list the driver.
const MOBILE_HIDE = ["Status", "Gap", "SW", "Score sum", "Avg"];
function dressTables(root) {
  for (const t of root.querySelectorAll("table")) {
    const ths = [...t.tHead?.rows[0]?.cells || []];
    const first = t.tBodies[0]?.rows[0];
    ths.forEach((th, i) => th.classList.toggle("right", Boolean(first?.cells[i]?.matches(".num, .pts"))));
    const heads = ths.map((c) => c.textContent);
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
function avgQF(d, id) {
  let gS = 0, gN = 0, fS = 0, fN = 0;
  for (const ev of d.events) {
    const row = ev.drivers.find((y) => y.id === id);
    if (!row) continue;
    const raw = String(row.gridRaw);
    if (/^\d+$/.test(raw) && Number(raw) > 0) { gS += Number(raw); gN++; }
    if (row.classified) { fS += row.finish; fN++; }
  }
  const a = (s, n) => n ? (Math.round(s / n * 10) / 10) : "–";
  return [a(gS, gN), a(fS, fN)];
}

// Driver photo, never from another year's kit: 2026 cutout (2026), year cutout (2024/25),
// else saved Wikipedia portrait (data/images.js), else F1 headshot (~2014+), else live Wikipedia.
const photoFor = (x, cls) => {
  const y = Number(S.season);
  const f1 = (y === 2026 && (driverPhoto(x.code) || driverPhoto(x.id)))
    || driverPhotoYear(y, x.teamId, x.given, x.family)
    || IMAGES.drivers[x.id] || f1Headshot(x.given, x.family, x.id);
  return f1 ? imgTag(f1, x.name, cls) : wikiImg(x.wiki, cls, x.name);
};
// Team logo: year-correct F1 logo, else saved Wikipedia logo (data/images.js), else 2026 F1 logo for mapped teams.
const logoSrc = (season, id) => teamLogoYear(season, id) || IMAGES.teams[id] || (hasTeam(id) ? teamLogo(id) : null);
const teamImgFor = (d, id, name, cls, kind) => {
  const art = d.teamWiki && d.teamWiki[id];
  if (kind === "car") {
    // F1 has year-correct cars from 2019 on; before that, none (Wikipedia's article image is usually a logo, not the car)
    return imgTag(teamCarPhotoYear(d.season, id), name, cls);
  }
  const logo = logoSrc(d.season, id);
  return logo ? imgTag(logo, name, cls) : wikiLogoImg(art, cls, name);
};

// History: champion of every saved season under each system (data/summary.js), plus where the real champion placed in PGC
function whoWouldWin() {
  const cols = [["real", "Real"], ["pgc", "PGC"], ["pgns", "PGNS"], ["ters", "Reverse"], ["pg", "PG"]];
  const cell = (c) => {
    if (!c) return `<td class="mut">—</td>`;
    const names = [c.name, ...c.others].map(esc).join(" / ");
    return `<td><b>${esc(c.code)}</b> <span class="mut">${names}</span></td>`;
  };
  const pgcRank = (y) => {
    const r = y.drivers.find((d) => d.id === y.champions.real?.id)?.ranks.pgc;
    return `<td class="num">${r ? "P" + r : "—"}</td>`;
  };
  const rows = Object.values(SUMMARY.seasons).sort((a, b) => b.season - a.season)
    .filter((y) => matchQ(y.season, ...cols.flatMap(([k]) => [y.champions[k]?.name, y.champions[k]?.code])))
    .map((y) => `<tr><td><a href="${formatHash({ season: y.season, tab: "history" })}">${y.season}</a></td>${cols.map(([k]) => cell(y.champions[k])).join("")}${pgcRank(y)}</tr>`);
  return `<h2 class="title sech">Who would be champion, ${Object.keys(SUMMARY.seasons).length} seasons</h2>
    <p class="mut note">Last column: where the real champion finished in PGC.</p>` + table(["Year", ...cols.map(([, l]) => l), "Champion in PGC"], rows);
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

// Records tab: all-time bests over the saved seasons (data/summary.js)
function recordsHtml() {
  return `<div class="cards">${SUMMARY.records.map((r) => {
    // shortcut: photo only from 2026 cutouts / saved Wikipedia portraits (records carry no name parts for F1 headshots)
    const src = driverPhoto(r.holder.id) || IMAGES.drivers[r.holder.id];
    const yrs = String(r.season).split(", ").map((y) => `<a href="${formatHash({ season: y, tab: r.race ? "pg" : "drivers" }) || "#"}">${y}</a>`).join(", ");
    const others = r.others?.length ? `<div class="cm">Also: ${r.others.map(esc).join(", ")}</div>` : "";
    return `<div class="card rec"><div class="ct">${esc(r.label)}</div>
      <div class="cb">${src ? imgTag(src, r.holder.name, "dphoto") : ""}<span>${esc(r.holder.name)}</span><b class="num recv">${r.value}</b></div>
      <div class="cm">${yrs}${r.race ? " · " + esc(r.race) : ""}</div>${others}</div>`;
  }).join("")}</div>`;
}

// Driver name that opens their profile
const dlink = (x) => `<button type="button" class="dlink" data-driver="${esc(x.id)}">${esc(x.name)}</button>`;

// Driver profile: this season in every championship, race by race, teammate head-to-head, career (data/summary.js)
function profileHtml(d, id) {
  const x = api.computeTable(d, { metric: "real" }).find((y) => y.id === id);
  const p = driverProfile(d, id);
  const rk = (r) => (r ? "P" + r : "—");
  const ranks = [["real", "Championship"], ["pg", "PG"], ["pgnn", "PGNN"], ["pgc", "PGC"], ["pgns", "PGNS"], ["ters", "Reverse"], ["power", "Power"]]
    .map(([k, l]) => `<div class="rkbox"><span class="mut">${l}</span><b class="num">${rk(p.ranks[k])}</b></div>`).join("");
  const races = table(["Event", "Grid", "Finish", "Gain", "Status"], p.races.map((r) =>
    `<tr><td>${esc(r.name)}</td><td class="num">${esc(r.grid || "–")}</td><td class="num ${medalClass(r.finish)}">${r.finish ? "P" + r.finish : "–"}</td><td class="num">${r.gain === null ? "–" : (r.gain > 0 ? "+" : "") + r.gain}</td><td class="mut">${esc(r.status)}</td></tr>`));
  const h2h = p.h2h.map((h) => `<div class="card"><div class="ct">vs ${esc(h.mate.name)} · ${h.races} races</div>
    <div class="cm">Qualifying <b class="num">${h.quali[0]}–${h.quali[1]}</b> · Race <b class="num">${h.race[0]}–${h.race[1]}</b></div></div>`).join("");
  const career = Object.values(SUMMARY.seasons).map((y) => ({ y: y.season, r: y.drivers.find((z) => z.id === id) })).filter((c) => c.r);
  const careerT = table(["Year", "Team", "Rank", "Pts", "Wins", "PGC"], career.reverse().map(({ y, r }) =>
    `<tr><td><a href="${formatHash({ season: y, tab: S.tab, driver: id })}">${y}</a></td><td>${esc(r.team)}</td><td class="num">${rk(r.ranks.real)}</td><td class="pts">${fmtPts(r.points.real)}</td><td class="num">${r.wins}</td><td class="num">${rk(r.ranks.pgc)}</td></tr>`));
  return `<div class="profile">
    <div class="phead" style="border-left-color:${teamColor(x.teamId)}">${photoFor(x, "cardphoto")}
      <div><h2><span class="given${/[fgjpqyY]/.test(x.given) ? " tail" : ""}">${esc(x.given)}</span> <span class="family">${esc(x.family)}</span></h2><div class="mut">${esc(x.team)} · ${esc(S.season)}</div></div>
      <button type="button" class="button" data-close>Close</button></div>
    <div class="rkgrid">${ranks}</div>
    <h2 class="title sech">Head-to-head with teammates</h2><div class="cards">${h2h || `<div class="cm mut">No teammate this season.</div>`}</div>
    <h2 class="title sech">Race by race</h2>${races}
    <h2 class="title sech">Career ${career.length ? career.at(-1).y + "–" + career[0].y : ""}</h2>${careerT}</div>`;
}

// Result rows: team logo (logoSrc), else 2026 photo, else F1 headshot, else Wikipedia portrait, else code (+ name)
function drvResult(x) {
  const src = logoSrc(S.season, x.teamId);
  if (src) {
    const logo = imgTag(src, x.name, "logo-chip sm");
    if (logo) return `<span class="who">${logo}${dlink(x)}</span>`;
  } else {
    const ph = photoFor(x, "dphoto sm");
    if (ph) return `<span class="who">${ph}${dlink(x)}</span>`;
  }
  return `<b>${esc(x.code)}</b> ${esc(x.name)}`;
}
function deltaCell(x) {
  if (x.diff === null || x.diff === undefined) return `<span class="tag">NEW</span>`;
  if (x.diff > 0) return `<span class="up">▲${x.diff}</span>`;
  if (x.diff < 0) return `<span class="down">▼${-x.diff}</span>`;
  return `<span class="mut">–</span>`;
}

function standingsView(last, lastTable, standings) {
  return `${standings}<h2 class="title sech">Last race: R${last.key} ${esc(last.name)}</h2>${lastTable}`;
}

// --- Championship battles (drivers, season still running) ---
const REACH_HINT = "Hover or tap a position number to see who can still finish there.";
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "±") + fmtPts(Math.abs(v));

// Cards for P1–P3: who can still finish there, and by how much they trail/lead the current holder
function battlesHtml(all, reach, ptsLeft) {
  const cards = [1, 2, 3].filter((n) => all[n - 1]).map((n) => {
    const holder = all[n - 1];
    const contenders = all.filter((x) => reach.get(x.id).best <= n && reach.get(x.id).worst >= n);
    const label = n === 1 ? "Title" : `Battle for P${n}`;
    if (contenders.length <= 1) {
      return `<div class="battle decided"><div class="bhead"><span>${label}</span><span class="tag champ">Decided</span></div>
        <div class="bname">${esc(holder.name)}${n === 1 ? " is champion" : ` locked in P${n}`}</div>
        <div class="bmeta">Only ${ptsLeft} pts left to win.</div></div>`;
    }
    const rivals = contenders.filter((x) => x !== holder).map((x) => `${esc(x.name.split(" ").pop())} <span class="num">${signed(x.value - holder.value)}</span>`);
    return `<div class="battle"><div class="bhead"><span>${label}</span><span class="tag">Open · ${contenders.length} drivers</span></div>
      <div class="bname">${esc(holder.name)} holds it</div>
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
      if (hit) hits.push(tr.dataset.code);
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

function render() {
  const badRound = S.data && S.round && !api.getRound(S.data, S.round); // link to a round this season lacks
  const badDriver = S.data && S.driver && !S.data.events.some((ev) => ev.drivers.some((x) => x.id === S.driver)); // not in this season
  if (badRound) S.round = "";
  if (badDriver) S.driver = "";
  if (badRound || badDriver) history.replaceState(null, "", viewHash() || location.pathname + location.search); // fix the entry in place so Back isn't trapped
  markTab();
  fillRounds();
  const d = S.data;
  if (!d) return;
  $("updated").textContent = `Source: ${d.source} • ${d.completed} rounds`;
  const R = S.round ? api.getRound(d, S.round) : null;
  let html = "", stat = "";

  if (S.tab === "records") {
    html = recordsHtml();
    stat = `All-time records • ${Object.keys(SUMMARY.seasons).length} saved seasons`;
  } else if (S.driver) {
    html = profileHtml(d, S.driver);
    stat = "Driver profile";
  } else if (S.tab === "tracks") {
    const cards = d.schedule.filter((s) => matchQ(s.name, s.circuit)).map((s) => {
      const rd = d.rounds.find((r) => r.round === s.round);
      const sp = d.sprints.find((r) => r.round === s.round);
      const scenic = trackCardPhoto(s.circuitId);
      const img = scenic ? imgTag(scenic, s.name, "trackimg") : wikiGpImg(S.season, s.name, s.wiki, "trackimg", s.name);
      const winLogo = (w) => imgTag(logoSrc(S.season, w.teamId), w.name, "logo-chip sm");
      const win = rd && rd.winner
        ? `<div class="twin">${sym("u", "Race winner")} ${winLogo(rd.winner) || `<b>${esc(rd.winner.code)}</b>`} <span>${esc(rd.winner.name)}</span></div>`
        : `<div class="twin mut">${sym("s", "Race date")} ${esc(s.date)}</div>`;
      const swin = sp && sp.winner
        ? `<div class="twin">${sym("y", "Sprint winner")} ${winLogo(sp.winner) || `<b>${esc(sp.winner.code)}</b>`} <span>${esc(sp.winner.name)}</span></div>`
        : "";
      return `<div class="tcard" data-round="${s.round}">
        <div class="timg">${img}<span class="tround">R${s.round}</span>${sp ? `<span class="tsprint">Sprint</span>` : ""}</div>
        <div class="tbody"><div class="tname">${rd ? `<button type="button" class="dlink">${esc(s.name)}</button>` : esc(s.name)}</div>
        <div class="tmeta">${esc(s.circuit)}</div>${win}${swin}</div>
      </div>`;
    });
    html = cards.length ? `<div class="trackgrid">${cards.join("")}</div>` : `<div class="empty">No results</div>`;
    stat = `${d.schedule.length} tracks • click a card for Grid/Race detail`;
  } else if (S.tab === "drivers" || S.tab === "teams") {
    const isD = S.tab === "drivers";
    const opts = { who: isD ? "drivers" : "teams", metric: "real" };
    const sd = rescore(d, S.scoring); // alternative scoring re-scores events; "official" returns d itself
    if (sd.events.length >= 2) {
      const all = api.tableWithChanges(sd, opts);
      const rows = all.filter((x) => matchQ(x.name, x.code || ""));
      const last = sd.events[sd.events.length - 1];
      // Drivers: who can still finish where (only while the season is running, official scoring)
      const ptsLeft = isD && sd === d ? api.pointsLeft(d) : 0;
      const reach = api.finishRange(all, ptsLeft);
      const gap = new Map(all.map((x, i) => [x.id, !i ? "—" : all[i - 1].value === x.value ? "0" : "−" + fmtPts(all[i - 1].value - x.value)]));
      const p2 = all.filter((x) => reach.get(x.id).best <= 2 && reach.get(x.id).worst >= 2);
      const tagFor = (x) => reach.get(x.id).worst === 1 ? `<span class="tag champ">Champion</span>`
        : ptsLeft > 0 && p2.length > 1 && p2.includes(x) ? `<span class="tag">P2 fight</span>` : "";
      const rankCell = (x) => ptsLeft > 0
        ? `<td class="pos"><button type="button" class="rankbtn" data-rank="${x.rank}" aria-label="Who can still finish P${x.rank}">${x.rank}</button></td>`
        : `<td class="pos">${x.rank}</td>`;
      let left;
      if (isD) {
        const top = [...last.drivers].filter((x) => x.classified).sort((a, b) => a.finish - b.finish).slice(0, 10);
        left = table([S.scoring === "quali" ? "Quali" : "Finish", "Driver", "Pts"], top.map((x) =>
          `<tr><td class="pos ${medalClass(x.finish)}">P${x.finish}</td><td>${drvResult(x)}</td><td class="pts">${fmtPts(x.realPoints)}</td></tr>`));
      } else {
        left = table(["Team", "Pts"], lastRoundTeams(last).map((t, i) =>
          `<tr><td class="${medalClass(i + 1)}"><span class="who">${teamImgFor(d, t.id, t.name, "logo-chip", "logo")}${esc(t.name)}</span></td><td class="pts">${fmtPts(t.v)}</td></tr>`));
      }
      const right = (ptsLeft > 0 ? `<div id="reachNote" class="reachnote" aria-live="polite">${REACH_HINT}</div>` : "") +
        table(isD ? ["#", "Δ", "Driver", "Team", "W"].concat(rows.some((x) => x.swins) ? ["SW"] : []).concat(["Gap", "Pts"]) : ["#", "Δ", "Team", "W", "Pts"],
        rows.map((x) => {
          const bar = `<span class="tbar" style="background:${teamColor(isD ? x.teamId : x.id)}"></span>`;
          if (isD) {
            const ph = photoFor(x, "dphoto");
            const r = reach.get(x.id);
            return `<tr data-reach="${r.best}-${r.worst}" data-code="${esc(x.code)}">${rankCell(x)}<td>${deltaCell(x)}</td><td><span class="who">${ph}<span>${bar}<b>${esc(x.code)}</b> ${dlink(x)} ${tagFor(x)}</span></span></td><td>${esc(x.team)}</td><td class="num">${x.wins}</td>${x.swins ? `<td class="num">${x.swins}</td>` : (rows.some((y) => y.swins) ? "<td></td>" : "")}<td class="mut num">${gap.get(x.id)}</td><td class="pts">${fmtPts(x.value)}</td></tr>`;
          }
          const logo = teamImgFor(d, x.id, x.name, "logo-chip", "logo");
          const car = teamImgFor(d, x.id, x.name, "carphoto", "car");
          return `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td><span class="who">${logo}${car}<span>${bar}${esc(x.name)}</span></span></td><td class="num">${x.wins}</td><td class="pts">${fmtPts(x.value)}</td></tr>`;
        }));
      const noQuali = S.scoring === "quali" && all.every((x) => !x.value);
      const chart = isD ? `<div class="chartcard">${chartSvg(pointsSeries(sd), sd.events.map((e) => (e.sprint ? "" : "R" + e.round)), teamColor, $("content").clientWidth)}</div>` : "";
      html = noQuali ? `<div class="card"><div class="cm">No qualifying data for this season.</div></div>`
        : chart + (ptsLeft > 0 ? battlesHtml(all, reach, ptsLeft) : "") + standingsView(last, left, right);
      stat = `${rows.length} ${isD ? "drivers" : "teams"} • arrows vs previous event`;
    } else {
      const rows = api.computeTable(sd, opts).filter((x) => matchQ(x.name, x.code || ""));
      const hasSw2 = rows.some((x) => x.swins);
      html = table(isD ? ["#", "Driver", "Team", "Wins"].concat(hasSw2 ? ["SW"] : []).concat(["Pts"]) : ["#", "Team", "Wins", "Pts"],
        rows.map((x, i) => {
          const bar = `<span class="tbar" style="background:${teamColor(isD ? x.teamId : x.id)}"></span>`;
          if (isD) {
            const ph = photoFor(x, "dphoto");
            return `<tr><td class="pos">${i + 1}</td><td><span class="who">${ph}<span>${bar}<b>${esc(x.code)}</b> ${esc(x.name)}</span></span></td><td>${esc(x.team)}</td><td class="num">${x.wins}</td>${hasSw2 ? `<td class="num">${x.swins || ""}</td>` : ""}<td class="pts">${fmtPts(x.value)}</td></tr>`;
          }
          const logo = teamImgFor(d, x.id, x.name, "logo-chip", "logo");
          return `<tr><td class="pos">${i + 1}</td><td><span class="who">${logo}<span>${bar}${esc(x.name)}</span></span></td><td class="num">${x.wins}</td><td class="pts">${fmtPts(x.value)}</td></tr>`;
        }));
      stat = `${rows.length} ${isD ? "drivers" : "teams"}`;
    }
  } else if (S.tab === "qr") {
    if (!R) {
      // Big matrix like Excel: drivers as rows, Grid/Race columns per event
      // (sprint columns come before the GP on sprint weekends)
      const drvs = api.getDriverStandings(d).filter((x) => matchQ(x.name, x.code, x.team));
      const sprintByRound = new Map(d.sprints.map((s) => [s.round, s]));
      const cols = [];
      for (const rd of d.rounds) {
        const sp = sprintByRound.get(rd.round);
        if (sp) cols.push({ ev: sp, q: `R${rd.round}S-Q`, r: `R${rd.round}S-R` });
        cols.push({ ev: rd, q: `R${rd.round} Q`, r: `R${rd.round} R` });
      }
      const shortStatus = (s) => s === "Did not start" ? "DNS" : s === "Disqualified" ? "DSQ" : "DNF";
      const body = drvs.map((x) => {
        const cells = [`<td class="drv"><b>${esc(x.code)}</b> ${esc(x.name)}</td>`];
        let gS = 0, gN = 0, fS = 0, fN = 0;
        for (const c of cols) {
          const row = c.ev.drivers.find((y) => y.id === x.id);
          if (!row) { cells.push(`<td class="num">–</td>`, `<td class="num">–</td>`); continue; }
          const raw = String(row.gridRaw);
          const gd = /^\d+$/.test(raw) && Number(raw) > 0 ? Number(raw) : null;
          cells.push(`<td class="num">${gd === null ? "PL" : gd}</td>`);
          if (row.classified) cells.push(`<td class="pts">P${row.finish}</td>`);
          else cells.push(`<td class="mut num">${shortStatus(row.status)}</td>`);
          if (gd !== null) { gS += gd; gN++; }
          if (row.classified) { fS += row.finish; fN++; }
        }
        const avg = (s, n) => n ? (Math.round(s / n * 10) / 10) : "–";
        cells.push(`<td class="pts avg">${avg(gS, gN)}</td>`, `<td class="pts avg">${avg(fS, fN)}</td>`);
        return `<tr>${cells.join("")}</tr>`;
      });
      const head = ["Driver", ...cols.flatMap((c) => [c.q, c.r]), "AVG Q", "AVG R"];
      html = `<div class="tscroll"><table class="matrix"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body.join("")}</tbody></table></div>`;
      stat = `${cols.length} events × ${drvs.length} drivers • AVG-Q: all events, AVG-R: classified only`;
    } else {
      const list = R.drivers.filter((x) => matchQ(x.name, x.code, x.team));
      html = table(["Grid", "Driver", "Finish", "Gain", "Status"],
        [...list].sort((a, b) => (a.grid - b.grid)).map((x) =>
          `<tr><td class="pos">${x.grid}</td><td>${drvResult(x)}</td><td class="${medalClass(x.finish)}">${x.finish === null || x.finish === undefined ? "–" : "P" + x.finish}</td><td class="pts">${x.gain === null ? "–" : (x.gain > 0 ? "+" : "") + x.gain}</td><td class="mut">${esc(x.status)}</td></tr>`));
      stat = R.name + ` • ${list.length} drivers`;
    }
  } else if (S.tab === "pg") {
    // Single tab, championship picker on top: pg / pgnn / pgc / pgns
    const mode = S.pgmode || "pg";
    const isPts = mode === "pgc" || mode === "pgns";
    const split = mode === "pgc";
    const metric = isPts ? "pgc" : mode;
    const label = (PG_MODES.find(([k]) => k === mode) || [])[1] || mode.toUpperCase();
    const short = isPts ? "Pts" : mode === "pgnn" ? "PGNN" : "PG";
    const lastEv = d.events[d.events.length - 1];
    if (R) {
      const map = isPts ? (split ? R.pgcSplit : R.pgns) : null;
      const list = R.byGain.filter((x) => (!map || map.has(x.id)) && matchQ(x.name, x.code));
      html = table(isPts ? ["#", "Driver", "Grid → Finish", "Gain", "Pts"] : ["#", "Driver", "Grid → Finish", short],
        list.map((x, i) => {
          const v = isPts ? map.get(x.id) : mode === "pgnn" ? Math.max(0, x.gain) : x.gain;
          const vCell = isPts ? fmtPts(v) : (v > 0 ? "+" : "") + v;
          const mid = isPts ? `<td>${x.grid} → ${x.finish}</td><td class="num">+${x.gain}</td>` : `<td>${x.grid} → ${x.finish}</td>`;
          return `<tr><td class="pos">${i + 1}</td><td>${drvResult(x)}</td>${mid}<td class="pts">${vCell}</td></tr>`;
        }));
      stat = `${R.name} • ${label}`;
    } else if (d.events.length >= 2) {
      const rows = api.tableWithChanges(d, { who: "drivers", metric, split }).filter((x) => matchQ(x.name, x.code));
      const map = isPts ? (split ? lastEv.pgcSplit : lastEv.pgns) : null;
      // PG/PGNN left panel: full grid (unclassified at bottom); PGC/PGNS: scorers only
      const fullGrid = [...lastEv.drivers].sort((a, b) => (b.gain ?? -999) - (a.gain ?? -999));
      const leftList = isPts
        ? lastEv.byGain.filter((x) => map.has(x.id))
        : fullGrid;
      const left = table(isPts ? ["#", "Driver", "Grid → Finish", "Pts"] : ["#", "Driver", "Grid → Finish", short], leftList.map((x, i) => {
        const gf = `${x.grid} → ${x.finish ?? (x.status === "Did not start" ? "DNS" : "DNF")}`;
        let vCell;
        if (isPts) vCell = fmtPts(map.get(x.id));
        else if (x.gain === null || x.gain === undefined) vCell = `<span class="mut">–</span>`;
        else { const v = mode === "pgnn" ? Math.max(0, x.gain) : x.gain; vCell = (v > 0 ? "+" : "") + v; }
        return `<tr><td class="pos">${i + 1}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td>${gf}</td><td class="pts">${vCell}</td></tr>`;
      }));
      const right = isPts
        ? table(["#", "Δ", "Driver", "Team", "AVG Q", "AVG R", short],
          rows.map((x) => {
            const [oq, of] = avgQF(d, x.id);
            return `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td>${esc(x.team)}</td><td class="num">${oq}</td><td class="num">${of}</td><td class="pts">${fmtPts(x.value)}</td></tr>`;
          }))
        : table(["#", "Δ", "Driver", "Team", short],
          rows.map((x) => {
            const vCell = (x.value > 0 ? "+" : "") + x.value;
            return `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td>${esc(x.team)}</td><td class="pts">${vCell}</td></tr>`;
          }));
      html = standingsView(lastEv, left, right);
      stat = `${rows.length} drivers • ${label} • arrows vs previous event`;
    } else {
      const rows = api.computeTable(d, { who: "drivers", metric, split }).filter((x) => matchQ(x.name, x.code));
      html = table(["#", "Driver", "Team", short],
        rows.map((x, i) => {
          const vCell = isPts ? fmtPts(x.value) : (x.value > 0 ? "+" : "") + x.value;
          return `<tr><td class="pos">${i + 1}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td>${esc(x.team)}</td><td class="pts">${vCell}</td></tr>`;
        }));
      stat = `${rows.length} drivers • season total`;
    }
  } else if (S.tab === "ters") {
    if (R) {
      const cls = [...R.drivers].filter((x) => x.classified).sort((a, b) => b.finish - a.finish);
      const list = cls.filter((x) => R.ters.has(x.id) && matchQ(x.name, x.code));
      html = table(["Rev #", "Driver", "Finish", "Pts"],
        list.map((x, i) => `<tr><td class="pos">${i + 1}</td><td>${drvResult(x)}</td><td>P${x.finish}</td><td class="pts">${fmtPts(R.ters.get(x.id))}</td></tr>`));
      stat = `${R.name} • back-to-front`;
    } else if (d.events.length >= 2) {
      const rows = api.tableWithChanges(d, { who: "drivers", metric: "ters" }).filter((x) => matchQ(x.name, x.code));
      const last = d.events[d.events.length - 1];
      const cls = [...last.drivers].filter((x) => x.classified).sort((a, b) => b.finish - a.finish);
      const left = table(["Rev #", "Driver", "Pts"], cls.filter((x) => last.ters.has(x.id)).map((x, i) =>
        `<tr><td class="pos">${i + 1}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td class="pts">${fmtPts(last.ters.get(x.id))}</td></tr>`));
      const right = table(["#", "Δ", "Driver", "Team", "Pts"],
        rows.map((x) => `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td>${esc(x.team)}</td><td class="pts">${fmtPts(x.value)}</td></tr>`));
      html = standingsView(last, left, right);
      stat = `${rows.length} drivers • arrows vs previous round`;
    } else {
      const rows = api.computeTable(d, { who: "drivers", metric: "ters" }).filter((x) => matchQ(x.name, x.code));
      html = table(["#", "Driver", "Team", "Pts"],
        rows.map((x, i) => `<tr><td class="pos">${i + 1}</td><td><b>${esc(x.code)}</b> ${esc(x.name)}</td><td>${esc(x.team)}</td><td class="pts">${fmtPts(x.value)}</td></tr>`));
      stat = `${rows.length} drivers • season total`;
    }
  } else if (S.tab === "power") {
    const editor = IS_ADMIN ? powerEditorHtml(d, R) : "";
    if (R) {
      const list = (R.powerList || []).filter((x) => matchQ(x.name, x.code, x.team));
      if (list.length) {
        html = editor + table(["Rank", "Driver", "Team", "Score", "Pts"],
          list.map((x) => {
            const bar = `<span class="tbar" style="background:${teamColor(x.teamId)}"></span>`;
            const ph = photoFor(x, "dphoto");
            return `<tr><td class="pos ${medalClass(x.rank)}">P${x.rank}</td><td><span class="who">${ph}<span>${bar}<b>${esc(x.code)}</b> ${esc(x.name)}</span></span></td><td>${esc(x.team)}</td><td class="num">${x.score !== null ? x.score : "-"}</td><td class="pts">${fmtPts(x.pts)}</td></tr>`;
          }));
        stat = `${R.name} • Power Rankings (${list.length} drivers)`;
      } else {
        html = editor + `<div class="card"><div class="cb">No Power Rankings for ${esc(R.name)}</div><div class="cm">${IS_ADMIN ? "Enter drivers and scores in the editor above, then save." : "Rankings appear here after each Grand Prix."}</div></div>`;
        stat = `${R.name} • No Power Rankings data yet`;
      }
    } else {
      const sort = S.powerSort || "pts";
      const rows = api.tableWithChanges(d, { who: "drivers", metric: "power", powerSort: sort }).filter((x) => matchQ(x.name, x.code, x.team));
      const hasAny = rows.some((x) => x.value > 0 || (x.scoreCount || 0) > 0);

      const sortBar = `
        <div class="powerSortBar">
          <span class="mut">Sort by:</span>
          <button class="button ${sort === "pts" ? "primary" : ""}" data-sort="pts">Total points (25-1)</button>
          <button class="button ${sort === "avg" ? "primary" : ""}" data-sort="avg">Average score</button>
          <button class="button ${sort === "score" ? "primary" : ""}" data-sort="score">Total score</button>
        </div>
      `;

      const thSort = (col, label) => {
        const isActive = sort === col;
        return `<span class="${isActive ? "sortActive" : "sortable"}" data-sort="${col}">${label}${isActive ? ` <span class="sortArrow">▼</span>` : ""}</span>`;
      };

      const tableHtml = table([
        "#",
        "Δ",
        "Driver",
        "Team",
        thSort("avg", "Avg"),
        thSort("score", "Score sum"),
        "Wins",
        thSort("pts", "Pts"),
      ], rows.map((x) => {
        const bar = `<span class="tbar" style="background:${teamColor(x.teamId)}"></span>`;
        const ph = photoFor(x, "dphoto");
        const avgStr = x.avgScore !== null && x.avgScore !== undefined ? x.avgScore.toFixed(2) : "-";
        const scoreStr = x.scoreCount > 0 ? (Number.isInteger(x.scoreSum) ? String(x.scoreSum) : x.scoreSum.toFixed(1)) : "-";
        return `<tr><td class="pos">${x.rank}</td><td>${deltaCell(x)}</td><td><span class="who">${ph}<span>${bar}<b>${esc(x.code)}</b> ${esc(x.name)}</span></span></td><td>${esc(x.team)}</td><td class="num ${sort === "avg" ? "colActive" : ""}">${avgStr}</td><td class="num ${sort === "score" ? "colActive" : ""}">${scoreStr}</td><td class="num">${x.wins}</td><td class="pts ${sort === "pts" ? "colActive" : ""}">${fmtPts(x.value)}</td></tr>`;
      }));

      const right = sortBar + tableHtml;

      const lastWithPower = [...d.rounds].reverse().find((r) => r.powerList && r.powerList.length);
      if (lastWithPower) {
        const list = lastWithPower.powerList.filter((x) => matchQ(x.name, x.code, x.team));
        const left = table(["Rank", "Driver", "Score", "Pts"],
          list.map((x) => {
            const ph = photoFor(x, "dphoto sm");
            return `<tr><td class="pos ${medalClass(x.rank)}">P${x.rank}</td><td><span class="who">${ph}<span><b>${esc(x.code)}</b> ${esc(x.name)}</span></span></td><td class="num">${x.score !== null ? x.score : "-"}</td><td class="pts">${fmtPts(x.pts)}</td></tr>`;
          }));
        html = editor + standingsView(lastWithPower, left, right);
        stat = `${S.season} championship, then ${lastWithPower.name}`;
      } else {
        html = editor + (hasAny ? right : `<div class="card"><div class="cb">No Power Rankings entered yet for ${esc(S.season)}</div><div class="cm">${IS_ADMIN ? "Enter drivers and scores in the editor above, then save." : "Rankings appear here after each Grand Prix."}</div></div>`);
        stat = `${S.season} Aramco Power Rankings Championship`;
      }
    }
  } else if (S.tab === "history") {
    const c = api.getChampions(d);
    const dph = c.driver ? photoFor(c.driver, "cardphoto") : "";
    const dcol = c.driver ? teamColor(c.driver.teamId) : "";
    const tcol = c.team ? teamColor(c.team.id) : "";
    const tlogo = c.team ? teamImgFor(d, c.team.id, c.team.name, "logo-chip lg", "logo") : "";
    html = `<div class="cards">
      <div class="card"><div class="ct">Drivers' Champion</div><div class="cb">${dph}<span><span class="tbar" style="background:${dcol}"></span><b>${c.driver ? esc(c.driver.code) : "—"}</b> ${c.driver ? esc(c.driver.name) : ""}</span></div><div class="cm">${c.driver ? fmtPts(c.driver.value) + " pts • " + c.driver.wins + " wins" : ""}</div></div>
      <div class="card"><div class="ct">Constructors' Champion</div><div class="cb">${tlogo}<b><span class="tbar" style="background:${tcol}"></span>${c.team ? esc(c.team.name) : "—"}</b></div><div class="cm">${c.team ? fmtPts(c.team.value) + " pts • " + c.team.wins + " wins" : ""}</div></div>
      <div class="card"><div class="ct">Season</div><div class="cb"><b>${esc(S.season)}</b></div><div class="cm">${c.rounds} rounds • ${c.differentWinners} different winners</div></div>
    </div>
    <h2 class="title sech">Who won where</h2>` + table(["Driver", "Team", "Wins", "Races won"],
      c.winners.filter((w) => matchQ(w.name, w.code, w.team)).map((w) =>
        `<tr><td><b>${esc(w.code)}</b> ${esc(w.name)}</td><td>${esc(w.team)}</td><td class="pts">${w.wins}</td><td>${w.races.map((r) => `<span class="racechip">R${r.round} ${esc(r.name.replace(" Grand Prix", ""))}</span>`).join("")}</td></tr>`))
      + whoWouldWin();
    stat = `${S.season} season overview`;
  }
  $("content").innerHTML = html;
  $("statLine").textContent = stat;
  if (S.tab === "drivers") initReach();
  if (S.tab === "power") {
    if (IS_ADMIN) initPowerEditor(d);
    document.querySelectorAll("[data-sort]").forEach((el) => {
      el.onclick = (e) => {
        e.stopPropagation();
        const s = el.dataset.sort;
        if (s && s !== S.powerSort) {
          S.powerSort = s;
          const pSel = $("powerSort");
          if (pSel) pSel.value = s;
          render();
        }
      };
    });
  }
  hydrateWiki($("content"));
  dressTables($("content"));
  initChart();
  showNextRace();
  syncHash();
  const tg = document.querySelector("#content .trackgrid");
  if (tg) tg.onclick = (e) => {
    const c = e.target.closest(".tcard");
    if (!c) return;
    const r = api.getRound(S.data, c.dataset.round);
    if (!r) return; // no detail for unrun races yet
    S.round = c.dataset.round;
    S.tab = "qr"; S.driver = "";
    render();
  };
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
