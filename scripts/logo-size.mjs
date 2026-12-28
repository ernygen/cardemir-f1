// Gives every logo in images/teams, images/teams-never and images/teams-named the same frame: 64 × 28, artwork in the middle, about the same area.
// Only the viewBox changes, so it can run again at any time. Run it after adding a logo: node scripts/logo-size.mjs
import { readdirSync, readFileSync, writeFileSync } from "node:fs";

export const FRAME = { w: 64, h: 28, area: 1150 }; // area: wide logos would look bigger than round ones without a limit

const ARGS = { M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, Z: 0 };

// Smallest box around all paths. shortcut: only absolute commands M L H V C Q Z, others stop the script.
export function pathBox(svg) {
  const xs = [], ys = [];
  for (const [, d] of svg.replace(/<defs>[\s\S]*?<\/defs>/g, "").matchAll(/<path[^>]*?\sd="([^"]+)"/g)) {
    let x = 0, y = 0;
    for (const [, cmd, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
      const n = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) || []).map(Number), size = ARGS[cmd];
      if (size === undefined || (size ? n.length % size : n.length)) throw new Error(`cannot read path command ${cmd}`);
      for (let i = 0; i < n.length; i += size) {
        const a = n.slice(i, i + size);
        const p = cmd === "M" ? a : cmd === "H" ? [x, y, a[0], y] : cmd === "V" ? [x, y, x, a[0]] : [x, y, ...a];
        for (let k = 0; k <= 20; k++) { // De Casteljau: points on the curve (or line)
          const t = k / 20;
          let q = p;
          while (q.length > 2) q = q.slice(2).map((v, i) => q[i] + (v - q[i]) * t);
          xs.push(q[0]); ys.push(q[1]);
        }
        [x, y] = p.slice(-2);
      }
    }
  }
  const min = (v) => v.reduce((a, b) => Math.min(a, b)), max = (v) => v.reduce((a, b) => Math.max(a, b));
  return { x: min(xs), y: min(ys), w: max(xs) - min(xs), h: max(ys) - min(ys) };
}

export function frameBox({ x, y, w, h }) {
  const scale = Math.min(FRAME.w / w, FRAME.h / h, Math.sqrt(FRAME.area / (w * h)));
  const W = FRAME.w / scale, H = FRAME.h / scale;
  return [x + w / 2 - W / 2, y + h / 2 - H / 2, W, H].map((v) => +v.toFixed(2)).join(" ");
}

if (process.argv[1]?.endsWith("logo-size.mjs")) {
  for (const dir of ["teams", "teams-never", "teams-named"].map((d) => new URL(`../images/${d}/`, import.meta.url))) for (const f of readdirSync(dir).filter((f) => f.endsWith(".svg"))) {
    const old = readFileSync(new URL(f, dir), "utf8");
    const svg = old.replace(/<svg[^>]*>/, (tag) => tag.replace(/\s(width|height)="[^"]*"/g, "").replace(/viewBox="[^"]*"/, `viewBox="${frameBox(pathBox(old))}"`));
    if (svg !== old) { writeFileSync(new URL(f, dir), svg); console.log(f); }
  }
}
