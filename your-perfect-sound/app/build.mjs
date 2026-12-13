// node app/build.mjs -> writes index.html at the repo root (one self-contained file). Works from any folder.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { attachSim } from './attach-sim.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const at = (...p) => path.join(here, ...p);
const engine = fs.readFileSync(at('../core/engine.mjs'), 'utf8').replace(/^export /gm, '');
const disc = fs.readFileSync(at('../core/discovery.mjs'), 'utf8').replace(/^export /gm, '');
const groups = {
  'rock': [0, 0, ['classic rock', 'hard rock', 'indie rock', 'garage rock', 'punk']],
  'metal': [900, 0, ['heavy metal', 'death metal', 'doom metal', 'thrash metal']],
  'electronic': [1800, 0, ['house', 'techno', 'trance', 'ambient', 'dubstep']],
  'hip hop': [0, 700, ['boom bap', 'trap', 'conscious hip hop', 'cloud rap']],
  'pop': [900, 700, ['synthpop', 'dance pop', 'dream pop', 'indie pop']],
  'jazz': [1800, 700, ['bebop', 'cool jazz', 'smooth jazz', 'jazz fusion']],
  'folk': [0, 1400, ['indie folk', 'bluegrass', 'singer-songwriter', 'celtic']],
  'country': [900, 1400, ['outlaw country', 'country pop', 'honky tonk', 'americana']],
  'classical': [1800, 1400, ['baroque', 'romantic era', 'minimalism', 'opera']],
  'r&b': [0, 2100, ['soul', 'neo soul', 'funk', 'motown']],
  'reggae': [900, 2100, ['roots reggae', 'dancehall', 'ska', 'dub']],
  'latin': [1800, 2100, ['salsa', 'bossa nova', 'reggaeton', 'tango']],
};
const demo = [];
for (const [head, [cx, cy, subs]] of Object.entries(groups))
  [head, ...subs].forEach((name, i) => demo.push({ name, x: cx + Math.round(60 * Math.cos(i * 2.4)), y: cy + Math.round(60 * Math.sin(i * 2.4)) }));
// Not "finding your sound" material: sleep and focus sounds, children's music, comedy, spoken word, meditation.
const EXCLUDE = /white noise|pink noise|brown noise|black noise|color noise|green noise|\basmr\b|\bsleep\b|meditation|relaxation|nature sounds?|binaural|brain waves|rain sounds?|\bkids?\b|children|nursery|kindermusik|lullaby|spoken word|comedy|stand-up|podcast|audiobook|sermon|kundalini|study beats|focus beats/i;
const EXCLUDE_NAMES = new Set(['comedienne', 'comedia', 'parody', 'humour francais', 'german literature', 'hoerspiel', 'kleine hoerspiel',
  'kabarett', 'dutch cabaret', 'vlaamse cabaret', 'quran', 'bible', 'islamic recitation', 'reading', 'poetry', 'slam poetry',
  'beat poetry', 'persian poetry', 'experimental poetry', 'vintage radio show']);
const real = fs.existsSync(at('../data/genres.json'))
  ? JSON.parse(fs.readFileSync(at('../data/genres.json'), 'utf8')).filter(g => !EXCLUDE.test(g.name) && !EXCLUDE_NAMES.has(g.name)).map((g, i) => ({ ...g, id: i })) : null;
if (real) console.log('genres kept:', real.length);
const CAND = ['pop','rock','hip hop','rap','r&b','soul','funk','jazz','blues','country','folk','singer-songwriter','indie pop','indie rock','alternative rock','punk','metal','classic rock','edm','house','techno','ambient','classical','opera','soundtrack','broadway','show tunes','gospel','christian music','worship','reggae','latin pop','k-pop','j-pop','bossa nova','salsa','afrobeats','disco','new wave','shoegaze','emo','dream pop','synthpop','bluegrass','celtic','flamenco','tango','reggaeton','dancehall','ska','grunge','psychedelic rock','progressive rock','new age','video game music','anime'];
const nameSet = new Set((real || demo).map(g => g.name));
if (real && fs.existsSync(at('../data/similar.json'))) attachSim(real, JSON.parse(fs.readFileSync(at('../data/similar.json'), 'utf8')));
const html = fs.readFileSync(at('src.html'), 'utf8')
  .replace('//ENGINE//', () => engine).replace('//DISCOVERY//', () => disc).replace('//DEMO//', () => JSON.stringify(real || demo.map((g, i) => ({ id: i, ...g }))))
  .replace('//ISDEMO//', () => String(!real))
  .replace('//PICKNAMES//', () => JSON.stringify(CAND.filter(n => nameSet.has(n))));
fs.writeFileSync(at('../index.html'), html);
console.log('built', html.length, 'bytes,', demo.length, 'demo genres');
