// How a team of the timeline looks: its colours, and its logo unless it has another name
import { TEAMS, nameOf } from "./timelineRules.js?v=19";
import { NAMED_LOGOS } from "./data/teams.js?v=19";
import { teamLogo, logoColor, boxColor, colorLogo, isLight } from "./assets.js?v=14";

export const esc = (s) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`); // names are typed in or come from a file
// A drawing in one colour is the stencil for that colour, other pictures keep their own
const logoHtml = (src, ink) => `<span class="logo" style="${/svg$/.test(src) && ink ? `background-color:${ink};--logo:url(${src})` : `background-image:url(${src})`}"></span>`;

// logo: null when there is none, or when the team has a new name without one: show the name
export function teamLook(bar, year) {
  const t = TEAMS.get(bar.id), name = esc(nameOf(bar)), named = NAMED_LOGOS.get(bar.name?.toLowerCase());
  const file = bar.name ? named : t.logo; // a real team with its own name has its logo in assets.js
  if (!t.team) {
    const ink = isLight(t.color) ? "#0A0C0B" : "#FFFFFF";
    return { t, name, box: t.color, ink, logo: file ? logoHtml(`./images/${file}`, ink) : null };
  }
  const ink = logoColor(t.team, year), own = colorLogo(t.team, year);
  return { t, name, box: boxColor(t.team, year), ink, logo: bar.name ? (file ? logoHtml(`./images/${file}`, ink) : null) : own ? logoHtml(own) : logoHtml(teamLogo(year, t.team), ink) };
}
