// Cumulative points chart (hand-drawn SVG, no library).
import { computeTable, scoreIn } from "./providers/f1ApiProvider.js?v=14";

// Top N drivers (or teams) of any championship by final total; points[i] = running total after events[i]
// (pass rescore()d data to chart another scoring system)
export function pointsSeries(data, { top = 5, who = "drivers", metric = "real", split = true, powerSort } = {}) {
  const ids = computeTable(data, { who, metric, split, powerSort }).slice(0, top);
  const mine = (x) => (d) => (who === "teams" ? d.teamId : d.id) === x.id;
  const same = (x) => ids.some((o) => o !== x && o.family === x.family); // Michael and Ralf Schumacher
  return ids.map((x) => {
    let sum = 0;
    const points = data.events.map((ev) => (sum += ev.drivers.filter(mine(x)).reduce((a, d) => a + scoreIn(ev, d, metric, split), 0)));
    return { id: x.id, label: !x.family ? x.name : same(x) ? `${x.given[0]}. ${x.family}` : x.family, teamId: x.teamId || x.id, points };
  });
}

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// W = width on screen, so the 20 px labels stay 20 px on a phone. Second driver of a team gets a dashed line.
// hrefOf: where a legend entry links to.
export function chartSvg(series, labels, colorOf, W = 800, hrefOf = () => "#") {
  const H = W < 600 ? 280 : 380, L = 44, R = 22, T = 12, B = 30;
  const mate = (s, i) => (series.findIndex((o) => o.teamId === s.teamId) < i ? " mate" : "");
  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const min = Math.min(0, ...series.flatMap((s) => s.points)); // Position Gain can go below zero
  const n = Math.max(1, labels.length - 1);
  const x = (i) => L + (i / n) * (W - L - R);
  const y = (v) => T + (1 - (v - min) / (max - min)) * (H - T - B);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(min + (max - min) * f);
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="cgrid"/><text x="${L - 6}" y="${y(v) + 6}" class="caxis" text-anchor="end">${v}</text>`;
  }).join("");
  let lastX = -Infinity; // skip x labels that would touch the previous one
  const xl = labels.map((l, i) => {
    if (!l || x(i) - lastX < 52) return "";
    lastX = x(i);
    return `<text x="${x(i)}" y="${H - 6}" class="caxis" text-anchor="middle">${l}</text>`;
  }).join("");
  const lines = series.map((s, i) => `<polyline data-id="${esc(s.id)}" points="${s.points.map((v, n) => `${x(n).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" stroke="${colorOf(s.teamId)}" class="cline${mate(s, i)}"/>`).join("");
  const legend = series.map((s, i) => `<a href="${esc(hrefOf(s))}" class="clegend${mate(s, i)}" data-id="${esc(s.id)}" style="--c:${colorOf(s.teamId)}">${esc(s.label)}</a>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative points">${grid}${xl}${lines}</svg><div class="clegends">${legend}</div>`;
}
