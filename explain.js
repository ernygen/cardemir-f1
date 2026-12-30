import { pointsFor } from "./scoring.js?v=14";

// "10, 8, 6, 5, 4, 3, 2 and 1"
const list = (p) => `${p.slice(0, -1).join(", ")} and ${p.at(-1)}`;
const COUNT = { 5: "five", 6: "six", 8: "eight", 10: "ten" };
const sprintNote = (y) => (y < 2021 ? "" : ` (${pointsFor(y, true)[0]} to 1 in a sprint)`);

// points can depend on the year: our championships use the real points of their season.
// What each championship is, in plain words, with an example from a real race. For visitors who have never seen the site.
export const EXPLAIN = {
  quali: { idea: "What if only qualifying counted? The fastest driver in qualifying gets the points of a race winner, second place gets the points of second, and so on." },
  nosprint: { idea: "The real championship without the sprints. Only the points of the Grands Prix count." },
  drivers: { idea: "The real Formula 1 championship. Drivers score points for where they finish each race, and the driver with the most points after the last race is world champion." },
  teams: { idea: "The real championship for teams. Every team runs two cars, and the points of both count together." },
  tracks: { idea: "Every race of the season in order, then the circuits it does not visit. Pick one for its facts, who won most there and every winner since 1950." },
  qr: { idea: "Where every driver started and finished, race by race. All our own championships are calculated from these numbers." },
  pg: {
    idea: "Who overtakes the most? This counts the places a driver wins or loses between the start and the finish.",
    points: "Starting place minus finishing place. Start 10th and finish 4th: +6. Lose places and the number goes down. Not finishing counts as 0.",
  },
  pgnn: {
    idea: "Position Gain without the punishment. Only the places you win count, so one bad race cannot ruin a season.",
    points: "Starting place minus finishing place, but never below 0. NN stands for “no negative”.",
  },
  pgc: {
    idea: "Position Gain turned into a real championship. The drivers who gain the most places in a race score the F1 points of that year.",
    points: (y) => `${list(pointsFor(y))} for the ${COUNT[pointsFor(y).length]} best gains${sprintNote(y)}. Drivers with the same gain share the points.`,
  },
  pgns: {
    idea: "The same as PGC, but ties are not shared. NS stands for “no split”.",
    points: (y) => `${list(pointsFor(y))} for the ${COUNT[pointsFor(y).length]} best gains${sprintNote(y)}. With the same gain, the driver who finished higher gets the bigger score.`,
  },
  reverse: {
    idea: "The championship upside down. The last car to finish wins the race, so the slowest drivers fight for the title.",
    points: (y) => { const [a, b, ...rest] = pointsFor(y); return `The last finisher gets ${a}, the one before ${b}, then ${list(rest)}${sprintNote(y)}. You must finish the race: retiring scores nothing.`; },
  },
  power: {
    idea: "Who drove best, whatever the car? After each Grand Prix, Formula 1’s judges score the drivers out of 10. We turn that list into a championship.",
    points: "The best score of the weekend gets 25 points, the last one on the list gets 1, the rest in equal steps between. Equal scores share the points.",
  },
};

const f = (v) => String(Math.round(v * 100) / 100);
const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + Math.abs(v);
const nth = (n) => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th");

// One sentence with real drivers from this event ("" when the event has no data for it)
export function example(key, ev) {
  if (key === "power") {
    const [a] = ev.powerList || [];
    return a ? `${a.name} was number 1 at the ${ev.name}${a.score !== null && a.score !== undefined ? ` with a score of ${a.score}` : ""}: ${f(a.pts)} points.` : "";
  }
  const top = ev.byGain[0];
  if (!top) return "";
  if (key === "pg") return `${top.name} started the ${ev.name} ${nth(top.grid)} and finished ${nth(top.finish)}: ${signed(top.gain)}.`;
  if (key === "pgnn") {
    const low = ev.byGain.at(-1);
    return low.gain < 0
      ? `${low.name} started the ${ev.name} ${nth(low.grid)} and finished ${nth(low.finish)}. That is ${signed(low.gain)} in Position Gain, but 0 here.`
      : `${top.name} gained ${top.gain} at the ${ev.name}. Nobody lost places there.`;
  }
  if (key === "reverse") {
    const last = [...ev.drivers].filter((d) => d.classified).sort((a, b) => b.finish - a.finish)[0];
    return `${last.name} finished the ${ev.name} last, in ${nth(last.finish)} place, and took the full ${f(ev.reverse.get(last.id))} points.`;
  }
  // PGC and PGNS: the first tie inside the points shows the difference between the two
  const pts = key === "pgc" ? ev.pgcSplit : ev.pgns;
  const i = ev.byGain.findIndex((d, n) => ev.byGain[n + 1]?.gain === d.gain && pts.has(ev.byGain[n + 1].id));
  if (i < 0) return `${top.name} gained the most places at the ${ev.name} (${signed(top.gain)}) and got ${f(pts.get(top.id))} points.`;
  const [a, b] = [ev.byGain[i], ev.byGain[i + 1]];
  const group = ev.byGain.filter((d) => d.gain === a.gain && pts.has(d.id));
  if (key === "pgns") return `${a.name} and ${b.name} both gained ${a.gain} at the ${ev.name}. ${a.name} finished higher and got ${f(pts.get(a.id))} points, ${b.name} ${f(pts.get(b.id))}.`;
  const names = group.length > 3 ? `${a.name} and ${group.length - 1} others all` : group.length === 3 ? `${a.name}, ${b.name} and ${group[2].name} all` : `${a.name} and ${b.name} both`;
  return `${names} gained ${a.gain} at the ${ev.name}, so they shared the points: ${f(pts.get(a.id))} points each.`;
}

// Records tab: what each number means
export const RECORD_NOTE = {
  biggestGain: "Places won between the start and the finish of one race.",
  winFromBack: "The lowest starting place from which somebody still won.",
  mostWinsSeason: "Grands Prix won in one year. Sprints are not counted.",
  bestPgSeason: "All places won and lost in one season, added up.",
  mostPgcTitles: "Seasons this driver would have won if the best overtaker were champion.",
  mostReverseTitles: "Seasons this driver would have won if the last finisher took the points.",
};
