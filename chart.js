// Cumulative points chart (hand-drawn SVG, no library).
import { computeTable } from "./providers/f1ApiProvider.js?v=13";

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

export function chartSvg(series, labels, colorOf) {
  const W = 800, H = 300, L = 40, R = 10, T = 10, B = 24;
  const max = Math.max(1, ...series.flatMap((s) => s.points));
  const n = Math.max(1, labels.length - 1);
  const x = (i) => L + (i / n) * (W - L - R);
  const y = (v) => T + (1 - v / max) * (H - T - B);
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const v = Math.round(max * f);
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="cgrid"/><text x="${L - 6}" y="${y(v) + 4}" class="caxis" text-anchor="end">${v}</text>`;
  }).join("");
  const step = Math.ceil(labels.length / 12); // keep x labels readable
  const xl = labels.map((l, i) => (i % step ? "" : `<text x="${x(i)}" y="${H - 6}" class="caxis" text-anchor="middle">${l}</text>`)).join("");
  const lines = series.map((s) => `<polyline data-id="${esc(s.id)}" points="${s.points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}" stroke="${colorOf(s.teamId)}" class="cline"/>`).join("");
  const legend = series.map((s) => `<button type="button" class="clegend" data-id="${esc(s.id)}" style="--c:${colorOf(s.teamId)}">${esc(s.code)}</button>`).join("");
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cumulative points">${grid}${xl}${lines}</svg><div class="clegends">${legend}</div>`;
}
