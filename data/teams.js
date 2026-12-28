// The what-if timeline: every team of 1996 to 2026, and teams that wanted to race and never did.
export const FIRST = 1996, LAST = 2026;

// One row per lineage: "id name from-to", oldest first. A team that came back has a number after its constructorId (sauber-2)
export const REAL_ROWS = [
  ["ferrari Ferrari 1996-2026"],
  ["mclaren McLaren 1996-2026"],
  ["williams Williams 1996-2026"],
  ["tyrrell Tyrrell 1996-1998", "bar BAR 1999-2005", "honda Honda 2006-2008", "brawn Brawn 2009-2009", "mercedes Mercedes 2010-2026"],
  ["benetton Benetton 1996-2001", "renault Renault 2002-2011", "lotus_f1 Lotus F1 2012-2015", "renault-2 Renault 2016-2020", "alpine Alpine 2021-2026"],
  ["jordan Jordan 1996-2005", "mf1 Midland 2006-2006", "spyker Spyker 2007-2007", "force_india Force India 2008-2018", "racing_point Racing Point 2019-2020", "aston_martin Aston Martin 2021-2026"],
  ["sauber Sauber 1996-2005", "bmw_sauber BMW Sauber 2006-2009", "sauber-2 Sauber 2010-2018", "alfa Alfa Romeo 2019-2023", "sauber-3 Sauber 2024-2025", "audi Audi 2026-2026"],
  ["minardi Minardi 1996-2005", "toro_rosso Toro Rosso 2006-2019", "alphatauri AlphaTauri 2020-2023", "rb Racing Bulls 2024-2026"],
  ["ligier Ligier 1996-1996", "prost Prost 1997-2001"],
  ["footwork Footwork 1996-1996", "arrows Arrows 1997-2002"],
  ["forti Forti 1996-1996"],
  ["stewart Stewart 1997-1999", "jaguar Jaguar 2000-2004", "red_bull Red Bull 2005-2026"],
  ["toyota Toyota 2002-2009"],
  ["super_aguri Super Aguri 2006-2008"],
  ["lotus_racing Lotus Racing 2010-2011", "caterham Caterham 2012-2014"],
  ["virgin Virgin 2010-2011", "marussia Marussia 2012-2014", "manor Manor 2015-2016"],
  ["hrt HRT 2010-2012"],
  ["haas Haas 2016-2026"],
  ["cadillac Cadillac 2026-2026"],
];

// [id, name, first season they aimed for, colour picked by hand, what happened, source, logo in images/ (none found: the name is shown)]
export const NEVER_RACED = [
  ["x-dams", "DAMS", 1996, "#2F6FD0", "Built the GD-01 with Reynard and tested it in 1995. The money ran out.", "https://en.wikipedia.org/wiki/DAMS_GD-01", "teams-never/dams.svg"],
  ["x-dome", "Dome", 1997, "#C8102E", "Tested the F105 in Japan in 1996. No sponsor for a 1997 entry.", "https://en.wikipedia.org/wiki/Dome_F105", "teams-never/dome.svg"],
  ["x-lola", "MasterCard Lola", 1997, "#FFFFFF", "Failed to qualify in Australia, went home before Brazil.", "https://en.wikipedia.org/wiki/MasterCard_Lola", "teams-never/lola.webp"],
  ["x-honda", "Honda (own team)", 2000, "#CC0000", "Tested the RA099 in 1999, then chose to work with BAR.", "https://en.wikipedia.org/wiki/Honda_RA099", "teams-never/honda.svg"],
  ["x-phoenix", "Phoenix", 2002, "#E8742E", "Bought what was left of Prost. Refused an entry, turned away in Malaysia.", "https://en.wikipedia.org/wiki/Phoenix_Finance"],
  ["x-prodrive", "Prodrive", 2008, "#1F4FA8", "Won the 12th place for 2008. Gave up when customer cars were challenged.", "https://en.wikipedia.org/wiki/Prodrive_F1", "teams-never/prodrive.svg"],
  ["x-direxiv", "Direxiv", 2008, "#1E3A78", "Planned as a McLaren B-team with Jean Alesi. The place went to Prodrive.", "https://en.wikipedia.org/wiki/Direxiv", "teams-never/direxiv.svg"],
  ["x-carlin", "Carlin", 2008, "#27346B", "One of 22 applicants. The place went to Prodrive.", "https://www.autosport.com/f1/news/fia-decides-on-12-teams-for-2008-4400971/4400971/", "teams-never/carlin.svg"],
  ["x-usf1", "US F1", 2010, "#0A2F7A", "Had an entry for 2010, never finished the car.", "https://www.rte.ie/sport/motorsport/2010/0303/261795-usf1/", "teams-never/usf1.svg"],
  ["x-stefan", "Stefan GP", 2010, "#C7473C", "Had the 2010 Toyota ready, but no entry.", "https://en.wikipedia.org/wiki/Stefan_Grand_Prix", "teams-never/stefan.svg"],
  ["x-epsilon", "Epsilon Euskadi", 2010, "#1E7A4C", "Turned down for 2010, and again for 2011.", "https://www.autosport.com/f1/feature/10547/f1-2010-lost-teams-epsilon-euskadi", "teams-never/epsilon.svg"],
  ["x-ntech", "N.Technology", 2010, "#D9534F", "Not chosen for 2010. Took the FIA to court and lost.", "https://www.autosport.com/f1/news/court-rejects-ntechnologys-claims-4433742/4433742/"],
  ["x-lola-2010", "Lola (2010 bid)", 2010, "#005BAC", "The racing car maker again. Not chosen by the FIA.", "https://www.autocar.co.uk/node/31316", "teams-never/lola-2010.svg"],
  ["x-litespeed", "Litespeed Lotus", 2010, "#2F8F4E", "Formula 3 team with the Lotus name. Not chosen for 2010.", "https://www.autocar.co.uk/node/31316"],
  ["x-brabham", "Brabham (Formtech)", 2010, "#14315C", "Formtech's bid with the Brabham name. Not chosen for 2010.", "https://www.autocar.co.uk/node/31316", "teams/brabham.svg"],
  ["x-durango", "Villeneuve Durango", 2011, "#2B3036", "Jacques Villeneuve's bid for 2011. The FIA found no applicant good enough.", "https://www.autosport.com/f1/news/fia-decides-against-new-team-for-2011-4439851/4439851/", "teams-never/durango.webp"],
  ["x-art", "ART", 2011, "#4A5057", "Nicolas Todt's team applied for 2011, then withdrew.", "https://www.autosport.com/f1/news/fia-decides-against-new-team-for-2011-4439851/4439851/", "teams-never/art.svg"],
  ["x-cypher", "Cypher", 2011, "#4FD1C5", "Withdrew its bid for lack of money.", "https://www.autosport.com/f1/news/fia-decides-against-new-team-for-2011-4439851/4439851/"],
  ["x-forza", "Forza Rossa", 2015, "#E0402F", "Romanian project led by Colin Kolles. Never got as far as an entry.", "https://www.grandprix.com/ns/ns29262.html"],
  ["x-campos", "Campos (2021 bid)", 2021, "#D9661A", "Spanish bid. F1 was not taking new teams.", "https://www.autosport.com/f1/news/149322/panthera-team-asia-targets-f1-grid-slot-in-2022", "teams-never/campos.svg"],
  ["x-panthera", "Panthera Team Asia", 2022, "#D4AF37", "Asian project, stopped by the pandemic.", "https://www.motorsport.com/f1/news/panthera-asia-2022-entry-target/4789300/"],
  ["x-andretti", "Andretti", 2025, "#C2263C", "Approved by the FIA, refused by F1. Came back as Cadillac in 2026.", "https://www.autosport.com/f1/news/fia-approves-andretti-entry-as-11th-f1-team-from-2025-26/10527930/", "teams-never/andretti.svg"],
  ["x-hitech", "Hitech", 2026, "#3A4046", "Turned down by the FIA in 2023.", "https://www.autosport.com/f1/news/fia-to-reject-three-applications-for-new-f1-teams/10523776/", "teams-never/hitech.svg"],
  ["x-rodin", "Rodin Carlin", 2026, "#5A6168", "Turned down by the FIA in 2023. Promised a seat for a woman.", "https://autos.yahoo.com/rodin-cars-speaks-fia-rejects-155600981.html", "teams-never/rodin.svg"],
  ["x-lkysunz", "LKYSUNZ", 2026, "#B03A78", "Asian bid, turned down by the FIA in 2023.", "https://www.autosport.com/f1/news/fia-to-reject-three-applications-for-new-f1-teams/10523776/", "teams-never/lkysunz.svg"],
];

// Logos for names Eren gave to teams: name in lower case -> file. Any other new name shows as text
export const NAMED_LOGOS = new Map([
  ["red bull sauber", "teams-named/red_bull_sauber.svg"],
  ["aston martin red bull racing", "teams-named/aston_martin_red_bull.svg"],
  ["stewart ford", "teams-named/stewart_ford.svg"],
  ["ford", "teams-named/ford.svg"],
  ["andretti haas", "teams-named/andretti_haas.svg"],
  ["bmw", "teams/bmw_sauber.svg"], // already the badge of BMW alone
  ["lola mastercard", "teams-named/lola_mastercard.webp"],
]);
