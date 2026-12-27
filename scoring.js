// Championships of their own: buttons on the Drivers and Constructors pages, boxes on the profiles
export const hasChampionship = (data, k) => k === "nosprint" ? data.events.some((e) => e.sprint) : data.events.some((e) => !e.sprint && e.qualiPos?.size);
// Alternative scoring for the Drivers'/Constructors' tables: re-score a season, then reuse computeTable's "real" path.
export const SCALES = {
  s2010: [25, 18, 15, 12, 10, 8, 6, 4, 2, 1],
  s2003: [10, 8, 6, 5, 4, 3, 2, 1],
  s1991: [10, 6, 4, 3, 2, 1],
  s1961: [9, 6, 4, 3, 2, 1],
  s1950: [8, 6, 4, 3, 2],
};
// The real points of a year, used by our own championships too
export function pointsFor(year, sprint = false) {
  const y = Number(year);
  if (sprint) return y < 2022 ? [3, 2, 1] : [8, 7, 6, 5, 4, 3, 2, 1];
  if (y >= 2010) return SCALES.s2010;
  if (y >= 2003) return SCALES.s2003;
  if (y >= 1991) return SCALES.s1991;
  if (y >= 1961) return SCALES.s1961;
  return y === 1960 ? [8, 6, 4, 3, 2, 1] : SCALES.s1950;
}
export const SCORING_LABELS = [
  ["official", "Official"], ["s2010", "25-18-15… (2010+)"], ["s2003", "10-8-6… (2003–09)"],
  ["s1991", "10-6-4… (1991–02)"], ["s1961", "9-6-4… (1961–90)"], ["s1950", "8-6-4… (1950–59)"],
];

// Historic scales and qualifying score Grands Prix only (sprints didn't exist then); the official override is dropped.
export function rescore(data, scoring) {
  if (!scoring || scoring === "official") return data;
  const gps = data.events.filter((e) => !e.sprint);
  const at = (scale, p) => (p && p <= scale.length ? scale[p - 1] : 0);
  const events = gps.map((ev) => ({
    ...ev,
    drivers: ev.drivers.map((d) => {
      if (scoring === "nosprint") return d;
      if (scoring === "quali") {
        const q = ev.qualiPos?.get(d.id) ?? null;
        return { ...d, realPoints: at(pointsFor(data.season), q), finish: q, classified: q !== null }; // finish = quali pos, so "wins" count poles
      }
      // a driver who retired late but scored was still classified at that position
      return { ...d, realPoints: d.classified || d.realPoints > 0 ? at(SCALES[scoring], d.finish) : 0 };
    }),
  }));
  return { ...data, events, sprints: [], official: null };
}
