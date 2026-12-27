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
  alpine:       { slug: "alpine",        color: "#00A1E8" },
  haas:         { slug: "haasf1team",    color: "#9C9FA2" },
  audi:         { slug: "audi",          color: "#F50537" },
  williams:     { slug: "williams",      color: "#1868DB" },
  aston_martin: { slug: "astonmartin",   color: "#229971" },
  cadillac:     { slug: "cadillac",      color: "#909090" },
};

// Teams of 2000–2025 that are gone: approximate livery colours, picked by hand and light enough for the dark page
const OLD_TEAM_COLOR = {
  arrows: "#F58220", bar: "#D9D9D9", benetton: "#3FA9F5", jaguar: "#1F9D55", jordan: "#F7D417", minardi: "#B8B8B8", prost: "#4C6EF5",
  sauber: "#52E252", toyota: "#E0455A", renault: "#FFD800", honda: "#A8D08D", toro_rosso: "#5B7BFF", bmw_sauber: "#7FB2E5",
  mf1: "#C9574B", spyker_mf1: "#F28C28", spyker: "#F28C28", super_aguri: "#F2F2F2", force_india: "#FF80C7", brawn: "#C6F135",
  lotus_racing: "#3E9B4F", hrt: "#A79B7B", virgin: "#D6415B", lotus_f1: "#D4AF37", marussia: "#C7473C", caterham: "#2FA866", manor: "#5C9DFF",
  tyrrell: "#3D6FE0", ligier: "#2F8FE8", team_lotus: "#C9B037", brabham: "#5E7BD6", footwork: "#E8505B", larrousse: "#7A5CD6",
  leyton: "#4FD1C5", march: "#4FD1C5", dallara: "#E03C31", lola: "#C4557A", lambo: "#6A8CFF", ags: "#8FB4D9", fondmetal: "#D9534F",
  moda: "#9AA0A6", simtek: "#9B6BD3", pacific: "#6FA8DC", forti: "#F2D13D", stewart: "#E9EEF2",
  alfa: "#C92D4B", racing_point: "#F596C8", alphatauri: "#8FA9C4",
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
const teamSlug = (y, id) => YEAR_TEAM_SLUG[y]?.[id] || TEAM_META[id]?.slug || null;
const oldTeamSlug = (y, id) => (id === "alfa" && y >= 2022 ? "alfa-romeo" : OLD_TEAM_SLUG[id]);

// Logos of teams that are gone: the SVG files Wikipedia has. The rest stay pictures (data/images.js).
const WIKI_SVG = {
  alphatauri: "en/0/09/Scuderia_Alpha-Tauri.svg", brawn: "commons/2/24/Brawn_GP_logo.svg", caterham: "en/6/61/Caterham_F1_Team_logo.svg",
  force_india: "en/e/e8/Force_India.svg", honda: "commons/2/2a/Logo_Honda_F1_Racing.svg", hrt: "commons/8/8d/HRT_F1_TEAM_2012.svg",
  lotus_racing: "en/c/ce/Lotus_f1_racing.svg", minardi: "commons/3/3c/Minardi_F1_Team.svg", racing_point: "commons/4/48/BWT_Racing_Point_Logo.svg",
  sauber: "en/b/b7/Sauber_Motorsport_SVG_logo_%282023%29.svg",
  renault: "en/1/1d/Renault_F1_Team_logo_2019.svg", super_aguri: "en/c/c0/SuperAguri_logo.svg",
  toyota: "commons/0/0e/Panasonic_Toyota_Racing_logo.svg",
};
// Our own small white symbols (images/teams/<id>.svg), readable at 64 × 36
const OWN_LOGO = new Set(["bar", "jaguar", "toro_rosso"]);
// {src, white}: white logos sit on the dark page, the others need a light box. null: no SVG.
// The F1 CDN has SVGs from 2024 on; earlier seasons of the same team get the 2024 one.
export function teamLogo(year, id) {
  const y = id === "cadillac" || id === "audi" ? 2026 : Math.min(2026, Math.max(2024, Number(year)));
  const slug = id === "sauber" && Number(year) < 2024 ? null : teamSlug(y, id);
  if (slug) return { src: `${IMG}/${VER}/common/f1/${y}/${slug}/${y}${slug}logowhite.svg`, white: true };
  if (OWN_LOGO.has(id)) return { src: `./images/teams/${id}.svg`, white: true, own: true };
  if (WIKI_SVG[id]) return { src: "https://upload.wikimedia.org/wikipedia/" + WIKI_SVG[id], white: false };
  const old = Number(year) >= 2019 && oldTeamSlug(Number(year), id);
  return old ? { src: `${IMG}/content/dam/fom-website/teams/${year}/${old}-logo.png.transform/2col/image.png`, white: false } : null;
}

// 2024/2025 driver cutout in that year's team kit (same CDN pattern as 2026). Slug: first 3 letters of given + family name.
export function driverPhotoYear(year, teamId, given, family) {
  const y = Number(year);
  if (y !== 2024 && y !== 2025) return null;
  const team = teamSlug(y, teamId);
  const drv = (lettersOnly(given).slice(0, 3) + lettersOnly(family).slice(0, 3)).toLowerCase() + "01";
  if (!team || drv.length < 8) return null;
  return `${IMG}/${HEAD},w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/${VER}/common/f1/${y}/${team}/${drv}/${y}${team}${drv}right.webp`;
}
export const hasTeam = (id) => Boolean(TEAM_META[id]);

// Track cards (formula1.com/en/racing/2026) — circuitId -> card slug
const TRACK_CARD = {
  albert_park: "australia", shanghai: "china", suzuka: "japan", miami: "miami",
  villeneuve: "canada", monaco: "monaco", catalunya: "spain", red_bull_ring: "austria",
  silverstone: "great-britain", spa: "belgium", hungaroring: "hungary",
  zandvoort: "netherlands", monza: "italy", madring: "spain", baku: "azerbaijan",
  sepang: "bahrain", marina_bay: "singapore", americas: "united-states",
  rodriguez: "mexico", interlagos: "brazil", vegas: "las-vegas",
  losail: "qatar", yas_marina: "abu-dhabi",
};

export function trackCardPhoto(circuitId) {
  const s = TRACK_CARD[circuitId];
  if (!s) return null;
  return `${IMG}/c_lfill,w_720/q_auto/${VER}/fom-website/static-assets/2026/races/card/${s}.webp`;
}

export function teamColor(constructorId) {
  return TEAM_META[constructorId]?.color || OLD_TEAM_COLOR[constructorId] || "#b9c3c9"; // teams without a colour here: neutral iron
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
Hungarian Hungary hu|Indian India in|Indonesian id|Irish ie|Italian Italy it|Japanese Japan jp|Korea kr|Liechtensteiner li|Malaysian Malaysia my|Mexican Mexico mx
Monegasque Monaco mc|Morocco ma|New_Zealander nz|Polish pl|Portuguese Portugal pt|Qatar qa|Russian Russia ru|Saudi_Arabia sa|Singapore sg|South_African South_Africa za
Spanish Spain es|Swedish Sweden se|Swiss Switzerland ch|Thai th|Turkey tr|UAE ae|American USA United_States us|Uruguayan uy|Venezuelan ve`
  .split(/[|\n]/).flatMap((l) => { const w = l.split(" "); return w.slice(0, -1).map((k) => [k.replace("_", " "), w.at(-1)]); }));
export const flagCode = (name) => FLAG[name] || null;
export function flagImg(name) {
  const c = flagCode(name);
  return c ? `<img class="flag" src="https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/flags/4x3/${c}.svg" alt="${name}" title="${name}" width="24" height="18" loading="lazy" onerror="this.remove()" />` : "";
}
