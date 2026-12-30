// Engines 1996-2026. Who raced with which: the entry lists of the Wikipedia season articles (2026-12-28).
// The ratings are estimates, 100 = the best of the season; the results page only uses the gaps between them.
export const ENGINES = {
  ferrari: "Ferrari", ferrari_old: "Ferrari, year-old", mercedes: "Mercedes", renault: "Renault", honda: "Honda", mugen: "Mugen-Honda", ford: "Ford", cosworth: "Cosworth",
  bmw: "BMW", toyota: "Toyota", audi: "Audi", peugeot: "Peugeot", yamaha: "Yamaha", hart: "Hart", asiatech: "Asiatech",
};
// ferrari_old: Petronas and Acer, and the engine of the year before; renault: also Mecachrome, Playlife, Supertec, TAG Heuer;
// ford: Ford and Cosworth until 2004 and Red Bull Ford from 2026; honda: also Red Bull Powertrains; hart: also Arrows
export const RATINGS = {
  1996: "renault 100, ferrari 92, mercedes 91, peugeot 87, mugen 86, ford 80, yamaha 76, hart 68",
  1997: "renault 100, mercedes 98, ferrari 95, peugeot 91, ferrari_old 90, mugen 87, yamaha 83, ford 82, hart 68",
  1998: "mercedes 100, ferrari 97, mugen 90, renault 88, ferrari_old 88, peugeot 84, ford 80, hart 72",
  1999: "mercedes 100, ferrari 99, mugen 92, ford 90, ferrari_old 88, renault 85, peugeot 84, hart 68",
  2000: "ferrari 100, mercedes 98, bmw 92, honda 90, ferrari_old 90, mugen 88, ford 87, renault 85, peugeot 78",
  2001: "bmw 100, ferrari 98, mercedes 92, ferrari_old 91, honda 90, ford 86, renault 81, asiatech 78",
  2002: "bmw 100, ferrari 100, ferrari_old 91, mercedes 90, honda 88, toyota 88, ford 86, renault 84, asiatech 76",
  2003: "bmw 100, ferrari 98, toyota 94, mercedes 94, ferrari_old 92, honda 91, ford 88, renault 87",
  2004: "ferrari 100, bmw 98, honda 97, ferrari_old 94, mercedes 92, toyota 92, renault 91, ford 86",
  2005: "mercedes 100, toyota 97, renault 96, bmw 95, honda 95, ferrari 94, ferrari_old 90, cosworth 86",
  2006: "ferrari 100, renault 98, bmw 96, cosworth 95, honda 95, mercedes 94, toyota 94",
  2007: "ferrari 100, mercedes 100, bmw 97, ferrari_old 96, toyota 94, renault 93, honda 89",
  2008: "ferrari 100, mercedes 100, bmw 97, ferrari_old 97, toyota 95, renault 91, honda 88",
  2009: "mercedes 100, ferrari 97, ferrari_old 96, bmw 95, toyota 94, renault 94",
  2010: "mercedes 100, ferrari 98, ferrari_old 96, renault 94, cosworth 88",
  2011: "mercedes 100, ferrari 98, renault 95, cosworth 86",
  2012: "mercedes 100, ferrari 98, renault 95, cosworth 85",
  2013: "mercedes 100, ferrari 98, renault 95, cosworth 84",
  2014: "mercedes 100, ferrari 80, renault 76",
  2015: "mercedes 100, ferrari 94, renault 75, honda 55",
  2016: "mercedes 100, ferrari 95, renault 86, ferrari_old 82, honda 73",
  2017: "mercedes 100, ferrari 97, renault 86, honda 62",
  2018: "mercedes 100, ferrari 100, renault 86, honda 83",
  2019: "ferrari 100, mercedes 97, honda 92, renault 91",
  2020: "mercedes 100, honda 94, renault 91, ferrari 78",
  2021: "mercedes 100, honda 99, ferrari 90, renault 88",
  2022: "honda 100, ferrari 99, mercedes 97, renault 92",
  2023: "honda 100, ferrari 98, mercedes 97, renault 90",
  2024: "honda 100, ferrari 99, mercedes 99, renault 89",
  2025: "mercedes 100, honda 99, ferrari 98, renault 88",
  2026: "ford 100, mercedes 97, ferrari 93, audi 90, honda 78",
};
// How much of the gap counts for the power of a car: most in the first hybrid years, least with the frozen V8
export const WEIGHT = (year) => (year < 2006 ? 0.4 : year < 2014 ? 0.25 : year < 2022 ? 0.6 : year < 2026 ? 0.3 : 0.5);
// Real team -> its engine, from that year on
export const REAL_ENGINES = {
  williams: "1996 renault, 2000 bmw, 2006 cosworth, 2007 toyota, 2010 cosworth, 2012 renault, 2014 mercedes",
  ferrari: "1996 ferrari", benetton: "1996 renault", renault: "2002 renault", lotus_f1: "2012 renault, 2015 mercedes", alpine: "2021 renault, 2026 mercedes",
  mclaren: "1996 mercedes, 2015 honda, 2018 renault, 2021 mercedes",
  jordan: "1996 peugeot, 1998 mugen, 2001 honda, 2003 ford, 2005 toyota", mf1: "2006 toyota", spyker: "2007 ferrari_old", force_india: "2008 ferrari_old, 2009 mercedes", racing_point: "2019 mercedes", aston_martin: "2021 mercedes, 2026 honda",
  ligier: "1996 mugen", prost: "1997 mugen, 1998 peugeot, 2001 ferrari_old",
  sauber: "1996 ford, 1997 ferrari_old, 2010 ferrari_old, 2011 ferrari", bmw_sauber: "2006 bmw", alfa: "2019 ferrari", audi: "2026 audi",
  tyrrell: "1996 yamaha, 1997 ford", bar: "1999 renault, 2000 honda", honda: "2006 honda", brawn: "2009 mercedes", mercedes: "2010 mercedes",
  footwork: "1996 hart", arrows: "1997 yamaha, 1998 hart, 2000 renault, 2001 asiatech, 2002 ford",
  minardi: "1996 ford, 1997 hart, 1998 ford, 2002 asiatech, 2003 ford, 2005 cosworth", toro_rosso: "2006 cosworth, 2007 ferrari_old, 2011 ferrari, 2014 renault, 2015 renault, 2016 ferrari_old, 2017 renault, 2018 honda", alphatauri: "2020 honda", rb: "2024 honda, 2026 ford",
  forti: "1996 ford", stewart: "1997 ford", jaguar: "2000 ford", red_bull: "2005 cosworth, 2006 ferrari, 2007 renault, 2019 honda, 2026 ford",
  toyota: "2002 toyota", super_aguri: "2006 honda", lotus_racing: "2010 cosworth, 2011 renault", caterham: "2012 renault", hrt: "2010 cosworth", virgin: "2010 cosworth", marussia: "2012 cosworth, 2014 ferrari", manor: "2015 ferrari, 2016 mercedes",
  haas: "2016 ferrari", cadillac: "2026 ferrari",
};
// The what-if teams: the engine their own history points to, from that year on, when they do not have their own real car.
// An engine that did not race that year counts as good as the one the car really had
export const HISTORY = {
  bmw_sauber: "1996 bmw", // their own
  honda: "1996 honda",
  toyota: "1996 toyota",
  renault: "1996 renault",
  benetton: "1996 renault", // Renault from 1995, then Renault themselves
  mclaren: "1996 mercedes", // partners from 1995, and Mercedes has no team here
  jaguar: "1996 ford", // Ford owned the team
  stewart: "1996 ford", // Stewart was Ford's team
  "x-prodrive": "1996 ford", // Eren's Ford
  "x-lola-2010": "1996 ford", // the MasterCard Lola of 1997 had a Ford
  ligier: "2002 renault", // Renault in 1984-86 and 1992-94; until 2001 those of Prost, the same team
  aston_martin: "1996 honda", // Aston Martin Red Bull Racing raced with Honda, and Aston Martin does from 2026
  "x-andretti": "1996 ferrari", // Haas always had Ferrari
};
