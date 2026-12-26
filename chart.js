// Cumulative points chart (hand-drawn SVG, no library).
import { computeTable } from "./providers/f1ApiProvider.js?v=14";

// Top N drivers by final total; points[i] = running total after events[i]
// (pass rescore()d data to chart another scoring system)
export function pointsSeries(data, { top = 10 } = {}) {
  const ids = computeTable(data, { metric: "real" }).slice(0, top);
  return ids.map((x) => {
    let sum = 0;
    const points = data.events.map((ev) => (sum += ev.drivers.find((d) => d.id === x.id)?.realPoints || 0));
    return { id: x.id, code: x.code, teamId: x.teamId, points };
  });
}

const esc = (v) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// W = width on screen, so the 18 px pixel labels stay 18 px on a phone. Second driver of a team gets a dashed line.
export function chartSvg(series, labels, colorOf, W = 800) {
  const H = W < 600 ? 280 : 380, L = 44, R = 22, T = 12, B = 30;
  const mate = (s, i) => (series.findIndex((o) => o.teamId === s.teamId) < i ? " mate" : "");
  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const n = Math.max(1, labels.length - 1);
  const x = (i) => L + (i / n) * (W - L - R);
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(max * f);
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="cgrid"/><text x="${L - 6}" y="${y(v) + 6}" class="caxis" text-anchor="end">${v}</text>`;
  }).join("");
  let lastX = -Infinity; // skip x labels that would touch the previous one
  const xl = labels.map((l, i) => {
    if (!l || x(i) - lastX < 52) return "";
    lastX = x(i);
    return `<text x="${x(i)}" y="${H - 6}" class="caxis" text-anchor="middle">${l}</text>`;
  }).join("");
  const lines = series.map((s, i) => `<polyline data-id="${esc(s.id)}" points="${s.points.map((v, n) => `${x(n).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" stroke="${colorOf(s.teamId)}" class="cline${mate(s, i)}"/>`).join("");
  const legend = series.map((s, i) => `<button type="button" class="clegend${mate(s, i)}" data-id="${esc(s.id)}" style="--c:${colorOf(s.teamId)}">${esc(s.code)}</button>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative points">${grid}${xl}${lines}</svg><div class="clegends">${legend}</div>`;
}
