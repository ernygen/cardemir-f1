// Save finished seasons from the Jolpica API to data/<year>.json, so the site stops calling the API for them.
// Usage: node scripts/snapshot-seasons.mjs 2020 2026   (from..to; one year is fine too)
// Never snapshot a season that is still running: its file would freeze it.
import { setTimeout as sleep } from "node:timers/promises";
import { writeFile, mkdir } from "node:fs/promises";
import { fetchSeasonRaw, buildSeason } from "../providers/f1ApiProvider.js";

// Jolpica blocks Node's default User-Agent after a burst; send our own.
const nodeFetch = globalThis.fetch;
globalThis.fetch = (url, opts = {}) =>
  nodeFetch(url, { ...opts, headers: { ...opts.headers, "User-Agent": "f1-season-snapshot/1.0" } });

const [from, to = from] = process.argv.slice(2).map(Number);
if (!from) { console.error("usage: node scripts/snapshot-seasons.mjs <from> [to]"); process.exit(1); }
await mkdir(new URL("../data/", import.meta.url), { recursive: true });
for (let y = from; y <= to; y++) {
  let raw;
  // Jolpica answers 403/429 when hit too fast: wait and retry the whole season
  for (let tries = 1; !raw; tries++) {
    try { raw = await fetchSeasonRaw(y, true); }
    catch (e) { if (tries >= 5) throw e; console.log(`${y}: ${e.message}, retrying in ${20 * tries}s`); await sleep(20000 * tries); }
  }
  const built = buildSeason(String(y), raw); // throws if the shape is wrong, before we save it
  if (!built.rounds.length) throw new Error(`${y}: no results`);
  await writeFile(new URL(`../data/${y}.json`, import.meta.url), JSON.stringify(raw));
  await sleep(5000);
  console.log(`${y}: ${built.rounds.length} rounds, ${built.sprints.length} sprints`);
}
