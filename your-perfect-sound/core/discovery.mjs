// Discovery: random genres that are fair across kinds of music and quietly learn from passes.
// Genre shape: { id, name, ... }
// Families are named kinds of music, matched on the genre name; the first match wins, so list specific ones first.
export const FAMILIES = [
  ['Rap & hip hop', /\b(rap|hip hop|trap|drill|grime|boom bap|crunk|phonk)\b/],
  ['Metal', /metal|deathcore|grindcore|djent|doom|sludge|thrash|stoner/],
  ['Punk & hardcore', /punk|hardcore|emo\b|screamo|\bska\b|crust|\boi\b/],
  ['Gospel & Christian', /gospel|christian|worship|\bccm\b|praise/],
  ['Jazz, blues, soul & funk', /\b(jazz|blues|soul|funk|r&b|rnb|motown|bebop|swing|boogie)\b/],
  ['Electronic', /\b(house|techno|trance|edm|electro\w*|dubstep|drum and bass|jungle|breakbeat|idm|synthwave|vaporwave|ambient|downtempo|chillwave|hardstyle|rave|eurodance|italo|bass music|electronica|glitch|idm)\b/],
  ['Folk, country & roots', /\b(folk|country|bluegrass|americana|singer-songwriter|celtic|western|honky tonk|appalachian|cowboy|polka|zydeco|cajun)\b/],
  ['Classical & orchestral', /classical|baroque|opera|orchestra|symphon|choir|chamber|piano|string quartet|concerto|renaissance|medieval|gregorian|early music/],
  ['Latin & Caribbean', /latin|latino|salsa|reggaeton|cumbia|bachata|bossa|samba|tango|mariachi|mexican|musica|banda|corrido|merengue|flamenco|reggae|dancehall|\bdub\b|calypso|soca|sertanejo|pagode|mpb|brasil|brazil|colombian|cuban|argentine/],
  ['Soundtracks & theater', /soundtrack|\bost\b|broadway|musical|theat|show tunes|\bfilm|anime|video game|cinematic|\bgame\b/],
  ['Indie & alternative', /indie|alternative|shoegaze|post-rock|dream pop|lo-fi|bedroom|new wave|grunge|britpop|slowcore|math rock/],
  ['Rock', /\brock\b|psychedelic|garage|surf|rockabilly|\bhard\b|progressive|stoner/],
  ['Pop', /\bpop\b|idol|schlager|chanson|boy band|girl group|synthpop|electropop|mandopop|cantopop/],
  ['World & regional', /african|afro|arab|turkish|indian|bollywood|filmi|persian|thai|vietnamese|indonesian|chinese|japanese|korean|hawaiian|polynesian|gamelan|raga|carnatic|hindustani|qawwali|nordic|balkan|klezmer|fado|\brai\b|highlife|soukous|gnawa|desi|bhangra|russian|polish|swedish|finnish|greek|hebrew|israeli|kurdish|tibetan|mongolian/],
  ['Other', null],
];
export const familyName = name => FAMILIES[famIndex(name)][0];
function famIndex(name) {
  const n = name.toLowerCase();
  for (let i = 0; i < FAMILIES.length - 1; i++) if (FAMILIES[i][1].test(n)) return i;
  return FAMILIES.length - 1;
}

export function createDiscovery(genres, o = {}) {
  const rng = o.rng || Math.random, isSaved = o.isSaved || (() => false);
  const famOf = new Map(genres.map(g => [g.id, famIndex(g.name)]));
  const byFam = FAMILIES.map(() => []);
  genres.forEach(g => byFam[famOf.get(g.id)].push(g));
  const mult = FAMILIES.map(() => 1), seen = new Set();
  const left = i => byFam[i].filter(g => !seen.has(g.id) && !isSaved(g.name));
  const bump = (g, f, floor) => { const i = famOf.get(g.id); mult[i] = Math.max(floor, mult[i] * f); };
  return {
    // One draw in four is a wildcard that ignores what was passed on, so nothing is ever hidden for good.
    next() {
      for (let attempt = 0; attempt < 2; attempt++) {
        const wild = rng() < 0.25;
        const w = FAMILIES.map((_, i) => (left(i).length ? (wild ? 1 : mult[i]) : 0));
        const total = w.reduce((a, b) => a + b, 0);
        if (total > 0) {
          let r = rng() * total, f = 0;
          while (f < w.length - 1 && r >= w[f]) { r -= w[f]; f++; }
          const list = left(f);
          if (list.length) {
            const genre = list[Math.floor(rng() * list.length)];
            seen.add(genre.id);
            return { genre, family: FAMILIES[f][0], wildcard: wild };
          }
        }
        seen.clear(); // everything has been shown once: start another round
      }
      const genre = genres[Math.floor(rng() * genres.length)];
      return { genre, family: FAMILIES[famOf.get(genre.id)][0], wildcard: false };
    },
    pass(g) { bump(g, 0.45, 0.06); },
    less(g) { bump(g, 0.15, 0.03); },
    weights: () => FAMILIES.map((f, i) => [f[0], +mult[i].toFixed(2)]),
  };
}
