// View state <-> URL hash, so any view can be shared as a link: #s=2008&t=pg&m=pgc&r=18&d=hamilton&sc=s2003
import { DEFAULT_SEASON } from "./config.js?v=14";

export const TAB_KEYS = ["tracks", "drivers", "teams", "qr", "pg", "reverse", "power", "history", "records"];
const OLD_TABS = { ters: "reverse" }; // links shared before the rename keep working
export const PG_MODE_KEYS = ["pg", "pgnn", "pgc", "pgns"];
export const SCORING_KEYS = ["official", "s2010", "s2003", "s1991", "s1961", "s1950", "nosprint", "quali"];

const DEFAULTS = { season: DEFAULT_SEASON, tab: "drivers", mode: "pg", round: "", driver: "", team: "", track: "", scoring: "official" };
const KEYS = { season: "s", tab: "t", mode: "m", round: "r", driver: "d", team: "c", track: "k", scoring: "sc" };

export function parseHash(hash, { min, max }) {
  const p = new URLSearchParams(String(hash || "").replace(/^#/, ""));
  const y = Number(p.get("s"));
  const pick = (v, list, dflt) => (list.includes(v) ? v : dflt);
  const tab = pick(OLD_TABS[p.get("t")] ?? p.get("t"), TAB_KEYS, DEFAULTS.tab);
  return {
    season: Number.isInteger(y) && y >= min && y <= max ? String(y) : DEFAULTS.season,
    tab,
    mode: pick(p.get("m"), PG_MODE_KEYS, DEFAULTS.mode),
    round: /^\d+S?$/.test(p.get("r") || "") ? p.get("r") : "",
    driver: /^[a-z0-9_]+$/.test(p.get("d") || "") ? p.get("d") : "",
    team: /^[a-z0-9_]+$/.test(p.get("c") || "") ? p.get("c") : "",
    track: tab === "tracks" && /^[a-z0-9_]+$/.test(p.get("k") || "") ? p.get("k") : "",
    scoring: pick(p.get("sc"), SCORING_KEYS, DEFAULTS.scoring),
  };
}

export function formatHash(st) {
  const p = new URLSearchParams();
  for (const [k, short] of Object.entries(KEYS)) if (st[k] && st[k] !== DEFAULTS[k]) p.set(short, st[k]);
  const s = p.toString();
  return s ? "#" + s : "";
}
