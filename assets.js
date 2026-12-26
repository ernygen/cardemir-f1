// Driver photos: 2026 F1 CDN cutout for 2026 lineup, else universal F1 headshot (~2014+), else Wikipedia portrait.
// Team logo/car: 2026 F1 CDN when mapped, else Wikipedia. Track cards: F1 scenic when mapped.
const IMG = "https://media.formula1.com/image/upload";
const VER = "v1740000001";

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
  return `${IMG}/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/${VER}/common/f1/2026/${team}/${drv}01/2026${team}${drv}01right.webp`;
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

// Year-correct team car/logo from the F1 CDN. 2024/2025: same pattern as 2026 with year slugs (hash-verified).
// 2019-2023: older content/dam pattern. Other years: null (callers fall back to Wikipedia).
const YEAR_TEAM_SLUG = {
  2024: { rb: "rb", audi: "kicksauber", sauber: "kicksauber", haas: "haas" },
  2025: { rb: "racingbulls", audi: "kicksauber", sauber: "kicksauber", haas: "haasf1team" },
};
const OLD_TEAM_SLUG = {
  red_bull: "red-bull-racing", haas: "haas-f1-team", toro_rosso: "toro-rosso", racing_point: "racing-point",
  aston_martin: "aston-martin", alfa: "alfa-romeo-racing", mercedes: "mercedes", ferrari: "ferrari",
  mclaren: "mclaren", williams: "williams", alphatauri: "alphatauri", renault: "renault", alpine: "alpine",
};
function teamYearAsset(year, constructorId, kind) {
  const y = Number(year);
  if (y === 2026) return kind === "car" ? teamCarPhoto(constructorId) : teamLogo(constructorId);
  if (y === 2024 || y === 2025) {
    const slug = YEAR_TEAM_SLUG[y][constructorId] || (TEAM_META[constructorId] || {}).slug;
    if (!slug) return null;
    return kind === "car"
      ? `${IMG}/c_lfill,w_320/q_auto/d_common:f1:2026:fallback:car:2026fallbackcarright.webp/${VER}/common/f1/${y}/${slug}/${y}${slug}carright.webp`
      : `${IMG}/c_lfill,w_200/q_auto/${VER}/common/f1/${y}/${slug}/${y}${slug}logo.webp`;
  }
  if (y >= 2019 && y <= 2023) {
    let slug = OLD_TEAM_SLUG[constructorId];
    if (!slug) return null;
    if (constructorId === "alfa" && y >= 2022) slug = "alfa-romeo";
    return kind === "car"
      ? `${IMG}/content/dam/fom-website/teams/${y}/${slug}.png.transform/4col/image.png`
      : `${IMG}/content/dam/fom-website/teams/${y}/${slug}-logo.png.transform/2col/image.png`;
  }
  return null;
}
export const teamCarPhotoYear = (year, id) => teamYearAsset(year, id, "car");

// 2024/2025 driver cutout in that year's team kit (same CDN pattern as 2026). Slug: first 3 letters of given + family name.
export function driverPhotoYear(year, teamId, given, family) {
  const y = Number(year);
  if (y !== 2024 && y !== 2025) return null;
  const team = YEAR_TEAM_SLUG[y][teamId] || (TEAM_META[teamId] || {}).slug;
  const drv = (lettersOnly(given).slice(0, 3) + lettersOnly(family).slice(0, 3)).toLowerCase() + "01";
  if (!team || drv.length < 8) return null;
  return `${IMG}/c_lfill,w_440/q_auto/d_common:f1:2026:fallback:driver:2026fallbackdriverright.webp/${VER}/common/f1/${y}/${team}/${drv}/${y}${team}${drv}right.webp`;
}
export const teamLogoYear = (year, id) => teamYearAsset(year, id, "logo");

export const hasTeam = (id) => Boolean(TEAM_META[id]);

export function teamCarPhoto(constructorId) {
  const m = TEAM_META[constructorId];
  if (!m) return null;
  return `${IMG}/c_lfill,w_320/q_auto/d_common:f1:2026:fallback:car:2026fallbackcarright.webp/${VER}/common/f1/2026/${m.slug}/2026${m.slug}carright.webp`;
}

export function teamLogo(constructorId) {
  const m = TEAM_META[constructorId];
  if (!m) return null;
  return `${IMG}/c_lfill,w_200/q_auto/${VER}/common/f1/2026/${m.slug}/2026${m.slug}logo.webp`;
}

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
  return TEAM_META[constructorId]?.color || OLD_TEAM_COLOR[constructorId] || "#b9c3c9"; // before 2000: neutral iron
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
    if (src) { im.src = src; im.classList.remove("wiload"); }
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

// hide <img> silently on error (missing photo won't break tables)
export function imgTag(src, alt, cls) {
  if (!src) return "";
  const safe = alt.replace(/"/g, "");
  return `<img class="${cls}" src="${src}" alt="${safe}" loading="lazy" onerror="this.remove()" />`;
}
