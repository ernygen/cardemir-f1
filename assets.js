// Driver photos: 2026 F1 CDN cutout for 2026 lineup, else universal F1 headshot (~2014+), else Wikipedia portrait.
// Team logos: SVG (F1 CDN, else Wikipedia). Cars and track cards: F1 CDN. Flags: flag-icons SVG.
// Every photo is asked for at the size it is shown (sized), so the browser never shrinks a big one into a blur.
const IMG = "https://media.formula1.com/image/upload";
const VER = "v1740000001";
const HEAD = "ar_4:5,c_crop,g_north,w_0.75/c_scale"; // the cutouts are full length: head and shoulders only

// constructorId (Jolpica) -> F1 slug + official team colour (OpenF1 team_colour)
export const TEAM_META = {
  mercedes:     { slug: "mercedes",      color: "#00D7B6" },
  ferrari:      { slug: "ferrari",       color: "#ED1131" },
  mclaren:      { slug: "mclaren",       color: "#F47600" },
  red_bull:     { slug: "redbullracing", color: "#4781D7" },
  rb:           { slug: "racingbulls",   color: "#6C98FF" },
  alpine:       { slug: "alpine",        color: "#CDA752" }, // Gucci from 2027: gold, green and red of the launch invitation. Car shown on 17 February 2027: check then
  haas:         { slug: "haasf1team",    color: "#9C9FA2" },
  audi:         { slug: "audi",          color: "#F50537" },
  williams:     { slug: "williams",      color: "#1868DB" },
  aston_martin: { slug: "astonmartin",   color: "#1A7F5E" },
  cadillac:     { slug: "cadillac",      color: "#909090" },
};

// Teams of 2000–2025 that are gone: approximate livery colours, picked by hand and light enough for the dark page
const OLD_TEAM_COLOR = {
  arrows: "#F58220", bar: "#D9D9D9", benetton: "#3FA9F5", jaguar: "#187A45", jordan: "#F7D417", minardi: "#B8B8B8", prost: "#4C6EF5",
  sauber: "#52E252", toyota: "#E0455A", renault: "#FFD800", honda: "#2F9673", toro_rosso: "#5B7BFF", bmw_sauber: "#7FB2E5",
  mf1: "#C9574B", spyker_mf1: "#F28C28", spyker: "#F28C28", super_aguri: "#F2F2F2", force_india: "#FF80C7", brawn: "#C6F135",
  lotus_racing: "#1F7A3E", hrt: "#A79B7B", virgin: "#D6415B", lotus_f1: "#D4AF37", marussia: "#C7473C", caterham: "#23874F", manor: "#5C9DFF",
  tyrrell: "#DCE6F2", ligier: "#2380DC", team_lotus: "#2F8F4E", brabham: "#5E7BD6", footwork: "#E8505B", larrousse: "#7A5CD6",
  leyton: "#4FD1C5", march: "#4FD1C5", dallara: "#B0262A", lola: "#C4557A", lambo: "#3F55B5", ags: "#8FB4D9", fondmetal: "#D9534F",
  penske: "#D8434E", shadow: "#B8B8B8", surtees: "#E9EEF2", fittipaldi: "#F7D417", ensign: "#C7473C", wolf: "#B8944A", hesketh: "#7F97E0", ats: "#FFD200",
  theodore: "#E9574B", osella: "#3F7FD0", toleman: "#5B7BFF", ram: "#2F9673", spirit: "#4C8BF5", zakspeed: "#E0402F", coloni: "#F2E14C", rial: "#2F7FD0",
  eurobrun: "#F58220", onyx: "#4C6EF5",
  "brabham-alfa_romeo": "#D8434E", "brabham-ford": "#5E7BD6", moda: "#9AA0A6", simtek: "#9B6BD3", pacific: "#6FA8DC", forti: "#F2D13D", stewart: "#E9EEF2",
  alfa: "#C92D4B", racing_point: "#F596C8", alphatauri: "#5B7BA6",
};
// Teams that changed their livery: [last year, colour, logo colour, box colour], oldest first; after that the colour above. Main colour of the car, dark ones made lighter for the dark page
const BLACK = "#0A0C0B";
const COLOR_UNTIL = {
  alpine: [[2026, "#00A1E8"]],
  mclaren: [[1996, "#E8442E", BLACK], [2014, "#B8BEC4"], [2016, "#7A8088"]], // Marlboro, silver, graphite
  williams: [[1997, "#3A5FC4", BLACK], [1999, "#C2263C"], [2005, "#EEF2F7"], [2013, "#3F5DB0"], [2020, "#EEF2F7"]], // Canon and Rothmans, Winfield, BMW, navy, Martini
  benetton: [[1993, "#F2D21B"]], // Camel
  jordan: [[1991, "#19A463"], [1995, "#2F7FD0"], [1996, "#D4AF37"]], // 7UP, Sasol and Total, gold
  tyrrell: [[1991, "#8C9196"]],
  brabham: [[1991, "#5E7BD6", BLACK, "#EEF2F7"], [1992, "#D77FC0"]],
  larrousse: [[1993, "#4F74E0", BLACK], [1994, "#3CA873"]],
  lola: [[1991, "#A9BDF2"], [1993, "#D8434E"]],
  minardi: [[1993, "#E9D43A"], [1999, "#8B9098"], [2000, "#E4F03C"], [2005, "#8B9098"]],
  sauber: [[1994, "#70757D", BLACK], [2005, "#3C5FB8"], [2012, "#E8EAED"], [2014, "#7F848B"], [2017, "#1A6CC4"], [2018, "#B8283A"]],
  arrows: [[1997, "#4C7BD9"], [1999, "#7A7F85", BLACK]],
  renault: [[2006, "#2FA8F0"], [2009, "#FFB000"], [2010, "#FFD800"], [2011, "#C9A24B"]], // Mild Seven, ING, yellow, black and gold
  honda: [[2006, "#D5D5D5"]],
  toro_rosso: [[2016, "#5C68C0", "#FFD84A", "#2A2F5E"]],
  force_india: [[2008, "#D9B36C"], [2016, "#F08A2E"]],
  hrt: [[2010, "#80868D"], [2011, "#E4E4E4"]],
  manor: [[2015, "#E04A3F"]],
  haas: [[2018, "#9C9FA2"], [2019, "#C8A55A"]], // Rich Energy: black and gold
  mercedes: [[2019, "#D0D8DA"]], // silver
};
// driver code / driverId -> [team slug, driver slug] (formula1.com/en/drivers 2026)
export const DRIVER_2026 = {
  RUS: ["mercedes", "georus"], ANT: ["mercedes", "andant"],
  LEC: ["ferrari", "chalec"], HAM: ["ferrari", "lewham"],
  NOR: ["mclaren", "lannor"], PIA: ["mclaren", "oscpia"],
  VER: ["redbullracing", "maxver"], HAD: ["redbullracing", "isahad"],
  LAW: ["racingbulls", "lialaw"], LIN: ["racingbulls", "arvlin"],
  GAS: ["alpine", "piegas"], COL: ["alpine", "fracol"],
  OCO: ["haasf1team", "estoco"], BEA: ["haasf1team", "olibea"], CAM: ["haasf1team", "rafcam"], RCA: ["haasf1team", "rafcam"],
  HUL: ["audi", "nichul"], BOR: ["audi", "gabbor"],
  SAI: ["williams", "carsai"], ALB: ["williams", "alealb"],
  ALO: ["astonmartin", "feralo"], STR: ["astonmartin", "lanstr"],
  PER: ["cadillac", "serper"], BOT: ["cadillac", "valbot"],
  // Jolpica/Ergast driverId aliases
  russell: ["mercedes", "georus"], antonelli: ["mercedes", "andant"],
  leclerc: ["ferrari", "chalec"], hamilton: ["ferrari", "lewham"],
  norris: ["mclaren", "lannor"], piastri: ["mclaren", "oscpia"],
  max_verstappen: ["redbullracing", "maxver"], hadjar: ["redbullracing", "isahad"],
  lawson: ["racingbulls", "lialaw"], lindblad: ["racingbulls", "arvlin"],
  gasly: ["alpine", "piegas"], colapinto: ["alpine", "fracol"],
  ocon: ["haasf1team", "estoco"], bearman: ["haasf1team", "olibea"],
  camara: ["haasf1team", "rafcam"], rafael_camara: ["haasf1team", "rafcam"],
  hulkenberg: ["audi", "nichul"], bortoleto: ["audi", "gabbor"],
  sainz: ["williams", "carsai"], albon: ["williams", "alealb"],
  alonso: ["astonmartin", "feralo"], stroll: ["astonmartin", "lanstr"],
  perez: ["cadillac", "serper"], bottas: ["cadillac", "valbot"],
};

// Local overrides or custom driver cutouts
const LOCAL_DRIVER_PHOTO = {
  HIR: "./hirakawa.png",
  hirakawa: "./hirakawa.png",
  ryo_hirakawa: "./hirakawa.png",
};


export function driverPhoto(idOrCode) {
  if (!idOrCode) return null;
  const key = String(idOrCode).trim();
  const up = key.toUpperCase();
  const low = key.toLowerCase();
  const local = LOCAL_DRIVER_PHOTO[key] || LOCAL_DRIVER_PHOTO[up] || LOCAL_DRIVER_PHOTO[low];
  if (local) return local;
  const s = DRIVER_2026[key] || DRIVER_2026[up] || DRIVER_2026[low];
  if (!s) return null;
  const [team, drv] = s;
  return `${IMG}/${HEAD},w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/${VER}/common/f1/2026/${team}/${drv}01/2026${team}${drv}01right.webp`;
}

// Universal F1 headshot (real photos for the 2014+ era):
// content/dam/fom-website/drivers/{AD}/{ADSOY01_AD_SOYAD}/{adsoy}01.png
function asciiFold(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function lettersOnly(s) {
  return asciiFold(s).replace(/[^A-Za-z]/g, "");
}
export function f1Headshot(given, family, driverId) {
  // Name collisions (same slug would match two drivers)
  if (driverId === "mick_schumacher") {
    return `${IMG}/d_driver_fallback_image.png/content/dam/fom-website/drivers/M/MICSCH02_Mick_Schumacher/micsch02.png.transform/1col/image.png`;
  }
  const g = lettersOnly(given).slice(0, 3).toUpperCase();
  const f = lettersOnly(family).slice(0, 3).toUpperCase();
  if (!g || !f) return null;
  const slug = g + f + "01";
  const disp = asciiFold(given).trim().replace(/\s+/g, "_").replace(/[^A-Za-z_]/g, "")
    + "_" + asciiFold(family).trim().replace(/\s+/g, "_").replace(/[^A-Za-z_]/g, "");
  return `${IMG}/d_driver_fallback_image.png/content/dam/fom-website/drivers/${g[0]}/${slug}_${disp}/${slug.toLowerCase()}.png.transform/1col/image.png`;
}

// Year-correct team car from the F1 CDN. 2024/2025: same pattern as 2026 with year slugs (hash-verified).
// 2019-2023: older content/dam pattern. Other years: null.
const YEAR_TEAM_SLUG = {
  2024: { rb: "rb", audi: "kicksauber", sauber: "kicksauber", haas: "haas" },
  2025: { rb: "racingbulls", audi: "kicksauber", sauber: "kicksauber", haas: "haasf1team" },
};
const OLD_TEAM_SLUG = {
  red_bull: "red-bull-racing", haas: "haas-f1-team", toro_rosso: "toro-rosso", racing_point: "racing-point",
  aston_martin: "aston-martin", alfa: "alfa-romeo-racing", mercedes: "mercedes", ferrari: "ferrari",
  mclaren: "mclaren", williams: "williams", alphatauri: "alphatauri", renault: "renault", alpine: "alpine",
};
export function teamCarPhotoYear(year, constructorId) {
  const y = Number(year);
  if (y >= 2024 && y <= 2026) {
    const slug = teamSlug(y, constructorId);
    return slug && `${IMG}/c_lfill,w_320/q_auto/d_common:f1:2026:fallback:car:2026fallbackcarright.webp/${VER}/common/f1/${y}/${slug}/${y}${slug}carright.webp`;
  }
  const old = y >= 2019 && y <= 2023 && oldTeamSlug(y, constructorId);
  return old ? `${IMG}/content/dam/fom-website/teams/${y}/${old}.png.transform/4col/image.png` : null;
}
// Before 2019: images/cars/<id>_<year>.webp, photos from Wikimedia Commons and drawings from a mod (authors: images/drivers/credits.html)
const OLD_CARS = {
  1976: "brabham-alfa_romeo ensign ferrari fittipaldi hesketh ligier march mclaren penske shadow surtees team_lotus tyrrell wolf",
  1977: "brabham ensign ferrari fittipaldi hesketh ligier march mclaren renault shadow surtees team_lotus tyrrell wolf",
  1978: "arrows ats brabham ensign ferrari fittipaldi hesketh ligier mclaren shadow surtees team_lotus tyrrell williams wolf",
  1979: "alfa arrows ats brabham-alfa_romeo ensign ferrari fittipaldi ligier mclaren renault shadow team_lotus tyrrell williams wolf",
  1980: "arrows ats brabham ensign ferrari fittipaldi ligier mclaren osella renault shadow team_lotus tyrrell williams",
  1981: "alfa arrows ats brabham ensign ferrari fittipaldi ligier march mclaren osella renault team_lotus theodore toleman tyrrell williams",
  1982: "alfa arrows ats brabham ensign ferrari fittipaldi ligier march mclaren osella renault team_lotus theodore toleman tyrrell williams",
  1983: "alfa arrows ats brabham ferrari ligier mclaren osella ram renault spirit team_lotus theodore toleman tyrrell williams",
  1984: "arrows brabham ligier osella ram renault team_lotus toleman",
  1985: "arrows brabham ferrari ligier mclaren minardi ram team_lotus tyrrell",
  1986: "benetton ferrari ligier lola mclaren osella team_lotus tyrrell williams",
  1987: "ferrari larrousse ligier",
  1988: "arrows eurobrun larrousse rial tyrrell",
  1989: "ags arrows benetton brabham coloni dallara eurobrun ferrari larrousse ligier march mclaren minardi onyx osella rial team_lotus tyrrell williams zakspeed",
  1990: "ags arrows benetton brabham coloni dallara eurobrun ferrari larrousse life ligier mclaren minardi onyx osella team_lotus tyrrell williams",
  1991: "ags benetton brabham dallara ferrari fondmetal footwork jordan lambo larrousse leyton ligier lola mclaren minardi team_lotus tyrrell williams",
  1992: "benetton brabham dallara ferrari fondmetal footwork jordan larrousse ligier march mclaren minardi moda team_lotus tyrrell williams",
  1993: "benetton ferrari footwork jordan larrousse ligier lola mclaren minardi sauber team_lotus tyrrell williams",
  1994: "benetton ferrari footwork jordan larrousse ligier mclaren minardi pacific sauber simtek team_lotus tyrrell williams",
  1995: "benetton ferrari footwork forti jordan ligier mclaren minardi pacific sauber simtek tyrrell williams",
  1996: "benetton ferrari footwork forti jordan ligier mclaren minardi sauber tyrrell williams",
  1997: "arrows benetton ferrari jordan mclaren prost sauber stewart tyrrell williams",
  1998: "ferrari jordan mclaren minardi sauber stewart tyrrell williams",
  1999: "arrows benetton ferrari jordan mclaren prost sauber stewart williams",
  2000: "arrows bar benetton ferrari jaguar jordan mclaren minardi prost sauber williams",
  2001: "arrows bar benetton ferrari jaguar jordan mclaren minardi prost sauber williams",
  2002: "arrows bar ferrari jaguar jordan mclaren minardi renault sauber toyota williams",
  2003: "bar ferrari jaguar jordan mclaren minardi renault sauber toyota williams",
  2004: "bar ferrari jaguar jordan mclaren minardi renault sauber toyota williams",
  2005: "bar ferrari jordan mclaren minardi red_bull renault sauber toyota williams",
  2006: "bmw_sauber ferrari honda mclaren mf1 red_bull renault spyker_mf1 super_aguri toro_rosso toyota williams",
  2007: "bmw_sauber ferrari honda mclaren red_bull renault spyker super_aguri toro_rosso toyota williams",
  2008: "bmw_sauber ferrari force_india honda mclaren red_bull renault super_aguri toro_rosso toyota williams",
  2009: "bmw_sauber brawn ferrari force_india mclaren red_bull renault toro_rosso toyota williams",
  2010: "ferrari force_india hrt lotus_racing mclaren mercedes red_bull renault sauber toro_rosso virgin williams",
  2011: "ferrari force_india hrt lotus_racing mclaren mercedes red_bull renault sauber toro_rosso virgin williams",
  2012: "caterham ferrari force_india hrt lotus_f1 marussia mclaren mercedes red_bull sauber toro_rosso williams",
  2013: "caterham ferrari force_india lotus_f1 marussia mclaren mercedes red_bull sauber toro_rosso williams",
  2014: "caterham ferrari force_india lotus_f1 marussia mclaren mercedes red_bull sauber toro_rosso williams",
  2015: "ferrari force_india lotus_f1 manor mclaren mercedes red_bull sauber toro_rosso williams",
  2016: "ferrari force_india haas manor mclaren mercedes red_bull renault sauber toro_rosso williams",
  2017: "ferrari force_india haas mclaren mercedes red_bull renault sauber toro_rosso williams",
  2018: "ferrari force_india haas mclaren mercedes red_bull renault sauber toro_rosso williams",
};
// No photo of that year, but the team raced the same car or almost the same one a year before or after. A real photo in OLD_CARS wins.
export const SAME_CAR = {
  renault_1978: "renault_1977", alfa_1980: "alfa_1981", mclaren_1984: "mclaren_1985", osella_1985: "osella_1986",
  williams_1987: "williams_1986", arrows_1987: "arrows_1988", ferrari_1988: "ferrari_1987", arrows_1986: "arrows_1985",
  minardi_1986: "minardi_1985", march_1988: "march_1989", benetton_1988: "benetton_1989", leyton_1990: "march_1989",
};
export function oldCarPhoto(year, id) {
  const key = `${id}_${year}`, file = OLD_CARS[year]?.split(" ").includes(id) ? key : SAME_CAR[key];
  return file ? `./images/cars/${file}.webp` : null;
}
const teamSlug = (y, id) => YEAR_TEAM_SLUG[y]?.[id] || TEAM_META[id]?.slug || null;
const oldTeamSlug = (y, id) => (id === "alfa" && y >= 2022 ? "alfa-romeo" : OLD_TEAM_SLUG[id]);

// White team logos in images/teams, all in the same 64 × 28 frame (scripts/logo-size.mjs)
const TEAM_LOGO = new Set([
  "ags", "alfa", "alphatauri", "alpine", "arrows", "aston_martin", "audi", "bar", "benetton",
  "bmw_sauber", "brabham", "brawn", "cadillac", "caterham", "dallara", "ferrari", "fondmetal", "footwork",
  "force_india", "forti", "haas", "honda", "hrt", "jaguar", "jordan", "lambo", "larrousse",
  "leyton", "ligier", "lola", "lotus_f1", "lotus_racing", "manor", "march", "marussia", "mclaren",
  "mercedes", "mf1", "minardi", "moda", "pacific", "prost", "racing_point", "rb", "red_bull",
  "renault", "sauber", "simtek", "spyker", "spyker_mf1", "stewart", "super_aguri", "team_lotus", "toro_rosso",
  "toyota", "tyrrell", "virgin", "williams",
]);
// Teams that changed their logo: the older files are <id>_<last year>.svg, oldest first
const LOGO_UNTIL = {
  bar: [1999], hrt: [2010], jordan: [1995], mclaren: [1996], mercedes: [2025], minardi: [1993, 1995, 1997], rb: [2024], sauber: [2018],
  williams: [1999, 2005, 2006, 2013, 2025],
};
// null: no logo here, a saved picture in a light box is used
export function teamLogo(year, id) {
  if (/^brabham-/.test(id)) id = "brabham"; // the API names it with its engine in 1976 and 1979
  if (!TEAM_LOGO.has(id)) return null;
  const until = LOGO_UNTIL[id]?.find((last) => Number(year) <= last);
  return `./images/teams/${id === "spyker_mf1" ? "mf1" : until ? `${id}_${until}` : id}.svg`;
}

// 2019-2023: these drivers have no photo of that year
const NO_PHOTO = new Set(["2021kubica", "2022devries", "2022hulkenberg", "2023lawson"]);
// Driver in that year's team kit. 2019-2023: F1's studio photo by family name, saved here with its background removed (rembg). 2024/2025: cutout (same CDN pattern as 2026). Slug: first 3 letters of given + family name.
export function driverPhotoYear(year, teamId, given, family) {
  const y = Number(year);
  if (y >= 2019 && y <= 2023) {
    const name = lettersOnly(family).toLowerCase();
    return !name || NO_PHOTO.has(y + name) ? null : `./images/studio/${y}_${name}.webp`;
  }
  if (y !== 2024 && y !== 2025) return null;
  const team = teamSlug(y, teamId);
  const drv = (lettersOnly(given).slice(0, 3) + lettersOnly(family).slice(0, 3)).toLowerCase() + "01";
  if (!team || drv.length < 8) return null;
  return `${IMG}/${HEAD},w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/${VER}/common/f1/${y}/${team}/${drv}/${y}${team}${drv}right.webp`;
}
// Before 2019: one photo per time at a team, images/drivers/<id>_<last year>.webp, oldest first (authors: images/drivers/credits.html)
const ERA_PHOTO = {
  alonso: [2006, 2007, 2009, 2014, 2018], bottas: [2016, 2018], brendon_hartley: [2018], ericsson: [2014, 2018], gasly: [2018],
  grosjean: [2009, 2015, 2018], hamilton: [2012, 2018], hulkenberg: [2010, 2016, 2018], kevin_magnussen: [2016, 2018],
  kubica: [2009, 2010], kvyat: [2014, 2015, 2017], leclerc: [2018], max_verstappen: [2015, 2018], ocon: [2016, 2018],
  perez: [2013, 2018], raikkonen: [2006, 2009, 2013, 2018], ricciardo: [2013, 2018], sainz: [2016, 2018], sirotkin: [2018],
  stroll: [2018], vandoorne: [2018], vettel: [2008, 2014, 2018],
  // stopped before 1991
  lauda: [1985], jones: [1986], mario_andretti: [1982], hunt: [1979], reutemann: [1982], arnoux: [1989],
  scheckter: [1980], laffite: [1986], watson: [1985], keke_rosberg: [1986], pironi: [1982], peterson: [1978],
  tambay: [1986], angelis: [1986], depailler: [1980], regazzoni: [1980], jabouille: [1981], nilsson: [1977],
  cheever: [1989], palmer: [1989], surer: [1986], emerson_fittipaldi: [1980], stuck: [1979], streiff: [1988],
  daly: [1982], danner: [1989], baldi: [1985], merzario: [1979], keegan: [1982],
  rothengatter: [1986], salazar: [1983], boesel: [1983], guerrero: [1983], ickx: [1979], serra: [1983],
  ertl: [1978], donnelly: [1990], stommelen: [1978], perkins: [1977], ribeiro: [1977], borgudd: [1982],
  bellof: [1985], schneider: [1990], pescarolo: [1976], ongais: [1978], hoffmann: [1977], ashley: [1977],
  lombardi: [1976], hoshino: [1977], villota: [1977], leoni: [1978], takahashi: [1977], bleekemolen: [1978],
  needell: [1980],
};
export function eraPhoto(year, id) {
  const last = ERA_PHOTO[id]?.find((y) => Number(year) <= y);
  return last ? `./images/drivers/${id}_${last}.webp` : null;
}
export const hasTeam = (id) => Boolean(TEAM_META[id]);

// Photo of a circuit: images/tracks/<circuitId>.webp. No free photo of two of them: F1's card picture
const F1_CARD = { madring: "2026/races/card/spain", jeddah: "2027/races/card/saudi-arabia" };
export function trackPhoto(circuitId) {
  const card = F1_CARD[circuitId];
  return card ? `${IMG}/c_lfill,w_720/q_auto/${VER}/fom-website/static-assets/${card}.webp` : `./images/tracks/${circuitId}.webp`;
}

const livery = (id, year) => year && COLOR_UNTIL[id]?.find(([last]) => Number(year) <= last);
export function teamColor(constructorId, year) {
  return livery(constructorId, year)?.[1] || TEAM_META[constructorId]?.color || OLD_TEAM_COLOR[constructorId] || "#b9c3c9"; // teams without a colour here: neutral iron
}

// Is white hard to see on this colour (contrast under 3:1)?
export function isLight(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05) < 3;
}

// Box behind the logo: the team colour, unless the car's real colour is too dark (or too much like a rival's) for lines and text
const BOX_COLOR = { alpine: "#0B5A3C", fondmetal: "#5E1A1E", red_bull: "#0E1B47", footwork: "#F1EFEF", bmw_sauber: "#E6ECF4", pacific: "#C9D3DE" };
// White would do here too, but black keeps them apart from a rival in the same colour
const BLACK_LOGO = new Set(["simtek", "toyota"]);
export function boxColor(id, year) {
  const old = livery(id, year);
  return (old ? old[3] : BOX_COLOR[id]) || teamColor(id, year);
}
// A logo in one colour: white, or black where white is hard to see
export function logoColor(id, year) {
  const old = livery(id, year);
  if (id === "alpine" && !old) return teamColor(id, year); // gold on Gucci green
  return old?.[2] || ((!old && BLACK_LOGO.has(id)) || isLight(boxColor(id, year)) ? BLACK : "#FFFFFF");
}

// The team's own logo, for those that really have more than one colour and can still be read this small. Toro Rosso is left out: it would look like Red Bull
const COLOR_LOGO = {
  ferrari: "ferrari.svg", red_bull: "red_bull.svg", bmw_sauber: "bmw_sauber.svg", team_lotus: "team_lotus.svg", lotus_racing: "lotus_racing.svg", lola: "lola.svg",
  minardi_1993: "minardi_1997.svg", minardi_1997: "minardi_1997.svg", alfa: "alfa.webp", arrows: "arrows.webp", caterham: "caterham.webp", forti: "forti.webp",
  hrt_2010: "hrt_2010.webp", jordan_1995: "jordan_1995.webp", lambo: "lambo.webp", ligier: "ligier.webp", marussia: "marussia.webp", prost: "prost.webp",
  racing_point: "racing_point.webp", spyker: "spyker.webp", stewart: "stewart.webp",
};
export function colorLogo(id, year) {
  const file = COLOR_LOGO[teamLogo(year, id)?.match(/(\w+)\.svg$/)[1]];
  return file ? `./images/teams-color/${file}` : null;
}

// Teams that were gone before 1991: their logo in its own colours, images/teams-old/<id>.webp, and the box behind it (sources: images/drivers/credits.html)
const OLD_LOGO = {
  ats: "#FFD200", coloni: "#15171A", ensign: "#FFFFFF", eurobrun: "#FFFFFF", fittipaldi: "#F7DB24", fittipaldi_1979: "#FFFFFF", hesketh: "#14225C",
  onyx: "#14225C", osella: "#10245A", penske: "#C8102E", ram: "#FFFFFF", rial: "#FFFFFF", shadow: "#FFFFFF", spirit: "#FFFFFF", surtees: "#FFFFFF",
  theodore: "#FFFFFF", toleman: "#FFFFFF", wolf: "#101830", zakspeed: "#C8140A",
};
export function oldLogo(id, year) {
  const key = id === "fittipaldi" && Number(year) <= 1979 ? "fittipaldi_1979" : id; // Copersucar, then Skol
  return OLD_LOGO[key] ? { src: `./images/teams-old/${key}.webp`, box: OLD_LOGO[key] } : null;
}

// Old-season images: thumbnails from Ergast-provided Wikipedia links.
// Driver: portrait, track: race/map photo, team: logo (else article image).
const wikiCache = new Map(); // key -> Promise<string|null>

export function wikiTitle(url) {
  if (!url) return null;
  const m = String(url).match(/wikipedia\.org\/wiki\/([^#?]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

async function wikiApi(params) {
  const q = new URLSearchParams({ action: "query", format: "json", redirects: 1, origin: "*", ...params });
  const res = await fetch(`https://en.wikipedia.org/w/api.php?${q}`);
  if (!res.ok) return null;
  const json = await res.json();
  return json.query || null;
}

function cached(key, fn) {
  if (!wikiCache.has(key)) wikiCache.set(key, fn().catch(() => null));
  return wikiCache.get(key);
}

// Article main image
export function wikiPageThumb(title) {
  return cached("p:" + title, async () => {
    const q = await wikiApi({ prop: "pageimages", pithumbsize: 400, titles: title });
    if (!q) return null;
    for (const k of Object.keys(q.pages)) {
      const th = q.pages[k].thumbnail;
      if (th && th.source) return th.source;
    }
    return null;
  });
}

// Team logo: logo file on the page, else main image
export function wikiLogoThumb(articleUrl) {
  const title = wikiTitle(articleUrl);
  if (!title) return Promise.resolve(null);
  return cached("l:" + title, async () => {
    const q = await wikiApi({ prop: "images", imlimit: 100, titles: title });
    if (q) {
      for (const k of Object.keys(q.pages)) {
        const imgs = (q.pages[k].images || [])
          .map((im) => im.title)
          .filter((t) => /logo/i.test(t) && !/commons-logo|^File:Wiki/i.test(t) && /\.(svg|png|jpg|jpeg|gif)$/i.test(t));
        if (imgs.length) {
          const ii = await wikiApi({ prop: "imageinfo", iiprop: "url", iiurlwidth: 300, titles: imgs[0] });
          if (ii) {
            for (const kk of Object.keys(ii.pages)) {
              const info = (ii.pages[kk].imageinfo || [])[0];
              if (info && info.thumburl) return info.thumburl;
              if (info && info.url) return info.url;
            }
          }
        }
      }
    }
    return wikiPageThumb(title);
  });
}

export function wikiImg(url, cls, alt = "") {
  const t = wikiTitle(url);
  if (!t) return "";
  return `<img data-wiki="${encodeURIComponent(t)}" class="${cls} wiload" alt="${String(alt).replace(/"/g, "")}" loading="lazy" />`;
}

export function wikiLogoImg(articleUrl, cls, alt = "") {
  const t = wikiTitle(articleUrl);
  if (!t) return "";
  return `<img data-wikilogo="${encodeURIComponent(t)}" class="${cls} wiload" alt="${String(alt).replace(/"/g, "")}" loading="lazy" />`;
}

export function wikiGpImg(season, raceName, fallbackUrl, cls, alt = "") {
  const specific = `${season} ${raceName || ""}`.trim().replace(/\s+/g, "_");
  const generic = String(raceName || "").trim().replace(/\s+/g, "_");
  if (!generic) return "";
  const fb = wikiTitle(fallbackUrl);
  const f = fb ? ` data-wikifb="${encodeURIComponent(fb)}"` : "";
  return `<img data-wikigp="${encodeURIComponent(specific)}" data-wikigp2="${encodeURIComponent(generic)}"${f} class="${cls} wiload" alt="${String(alt).replace(/"/g, "")}" loading="lazy" />`;
}

function fill(imgs, src) {
  for (const im of imgs) {
    if (!im.isConnected) continue;
    if (src) { im.src = sized(src, im.clientWidth * (window.devicePixelRatio || 1) || 330); im.classList.remove("wiload"); }
    else im.remove();
  }
}

// call after render: fills pending wiki boxes (hides when not found)
export async function hydrateWiki(root) {
  const doc = root || document;
  const jobs = [];
  const groups = new Map();
  for (const im of doc.querySelectorAll("img[data-wiki]")) {
    const t = decodeURIComponent(im.dataset.wiki);
    if (!groups.has(t)) groups.set(t, []);
    groups.get(t).push(im);
  }
  for (const [t, list] of groups) jobs.push(wikiPageThumb(t).then((s) => fill(list, s)));
  const logos = new Map();
  for (const im of doc.querySelectorAll("img[data-wikilogo]")) {
    const t = decodeURIComponent(im.dataset.wikilogo);
    if (!logos.has(t)) logos.set(t, []);
    logos.get(t).push(im);
  }
  for (const [t, list] of logos) {
    jobs.push((async () => {
      const art = `https://en.wikipedia.org/wiki/${t}`;
      fill(list, await wikiLogoThumb(art));
    })());
  }
  for (const im of doc.querySelectorAll("img[data-wikigp]")) {
    const t = decodeURIComponent(im.dataset.wikigp);
    const t2 = im.dataset.wikigp2 ? decodeURIComponent(im.dataset.wikigp2) : null;
    const fb = im.dataset.wikifb ? decodeURIComponent(im.dataset.wikifb) : null;
    jobs.push((async () => {
      fill([im], (await wikiPageThumb(t)) || (t2 ? await wikiPageThumb(t2) : null) || (fb ? await wikiPageThumb(fb) : null));
    })());
  }
  if (jobs.length) await Promise.all(jobs);
}

// Ask the source for a picture about w pixels wide, so the browser never has to shrink a big one a lot.
export function sized(url, w) {
  if (url.includes(".transform/")) { // F1 headshots and old cars: fixed column sizes
    const col = [93, 206, 319].findIndex((c) => c >= w) + 1 || 4;
    return url.replace(/\/\dcol\//, `/${col}col/`);
  }
  if (url.includes("wikimedia.org") && url.includes("/thumb/")) { // Wikipedia serves these widths only
    return url.replace(/\/(\d+)px-/, (m, have) => `/${Math.min(have, [60, 120, 250, 330, 500].find((s) => s >= w) || 500)}px-`);
  }
  // a Wikipedia original that is smaller than the usual thumbnail: it still has a 120 px version
  const o = w <= 120 && url.match(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/(\w+)\/(\w\/\w\w)\/([^/?]+\.(?:jpe?g|png))/i);
  if (o) return `https://thumb.wikimedia.org/wikipedia/${o[1]}/thumb/${o[2]}/${o[3]}/120px-${o[3]}`;
  return url.replace(/,w_\d+\/q_auto/, `,w_${Math.round(w)}/q_auto`);
}

// w: width on the page, for photos. A missing picture removes itself, so it won't break tables.
export function imgTag(src, alt, cls, w = 0) {
  if (!src) return "";
  const safe = String(alt).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const set = w ? ` srcset="${[1, 1.5, 2, 3].map((x) => `${sized(src, w * x)} ${x}x`).join(", ")}"` : "";
  return `<img class="${cls}" src="${w ? sized(src, w) : src}"${set} alt="${safe}" loading="lazy" onerror="this.remove()" />`;
}

// Nationality or country (as the API writes them) -> flag-icons code
const FLAG = Object.fromEntries(`Argentine Argentina ar|Australian Australia au|Austrian Austria at|Azerbaijan az|Bahrain bh|Belgian Belgium be|Brazilian Brazil br
British UK gb|Canadian Canada ca|Chilean cl|Chinese China cn|Colombian co|Czech cz|Danish dk|Dutch Netherlands nl|Finnish fi|French France fr|German Germany de
Hong_Kong hk|Hungarian Hungary hu|Indian India in|Indonesian id|Irish ie|Italian Italy it|Japanese Japan jp|Korea kr|Liechtensteiner li|Malaysian Malaysia my|Mexican Mexico mx
Monegasque Monaco mc|Morocco ma|New_Zealander nz|Polish pl|Portuguese Portugal pt|Qatar qa|Russian Russia ru|Saudi_Arabia sa|Singapore sg|South_African South_Africa za
Spanish Spain es|Swedish Sweden se|Swiss Switzerland ch|Thai th|Turkey tr|UAE ae|American USA United_States us|Uruguayan uy|Venezuelan ve`
  .split(/[|\n]/).flatMap((l) => { const w = l.split(" "); return w.slice(0, -1).map((k) => [k.replace("_", " "), w.at(-1)]); }));
export const flagCode = (name) => FLAG[name] || null;
export function flagImg(name) {
  const c = flagCode(name);
  return c ? `<img class="flag" src="./images/flags/${c}.svg" alt="${name}" title="${name}" width="24" height="18" loading="lazy" onerror="this.remove()" />` : "";
}
