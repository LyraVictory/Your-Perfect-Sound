// Your Perfect Sound: core logic v2. Pure functions, no DOM, no network.
// Genre shape: { id?, name, x, y, preview?, playlist?, description? }
// File order is assumed to be popularity order (Every Noise lists broad genres first).
export const WEIGHTS = { love: 3, like: 1.5, tolerate: 0, dislike: -1, hate: -3 };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Typical gap between a genre and its nearest neighbour; every radius scales from it.
const cache = new WeakMap();
export function spacing(genres) {
  if (cache.has(genres)) return cache.get(genres);
  const nn = genres.map(a => {
    let m = Infinity;
    for (const b of genres) if (b !== a) m = Math.min(m, dist(a, b));
    return m;
  }).sort((p, q) => p - q);
  const s = nn[nn.length >> 1] || 1;
  cache.set(genres, s);
  return s;
}

// Name similarity: genre names become word and word-pair features, rarer features count more
// ("folk pop" or "swedish" says more than "pop"), and two names are compared by cosine similarity.
const featCache = new WeakMap();
function features(genres) {
  if (featCache.has(genres)) return featCache.get(genres);
  const toks = n => {
    const w = n.toLowerCase().split(/[^a-z0-9\u00c0-\u024f&]+/).filter(Boolean);
    return [...w, ...w.slice(1).map((x, i) => w[i] + ' ' + x)];
  };
  const heads = genres.map(g => g.name.toLowerCase().split(/[^a-z0-9\u00c0-\u024f&]+/).filter(Boolean).pop() || '');
  const sets = genres.map(g => new Set(toks(g.name))), df = new Map();
  sets.forEach(s => s.forEach(k => df.set(k, (df.get(k) || 0) + 1)));
  const f = sets.map((s, i) => {
    const m = new Map(); let n2 = 0;
    s.forEach(k => { const w = Math.log(1 + genres.length / df.get(k)); m.set(k, w); n2 += w * w; });
    return { m, norm: Math.sqrt(n2) || 1, head: heads[i] };
  });
  // A first or last word is a strong signal only if genres sharing it sit close together on the map
  // ("metal", "christian" do; "music", "japanese" don't). Position is used only to judge the word.
  const words = genres.map(g => g.name.toLowerCase().split(/[^a-z0-9\u00c0-\u024f&]+/).filter(Boolean));
  const fw = words.map(w => w[0] || ''), lw = words.map(w => w[w.length - 1] || '');
  const grp = ws => { const m = new Map(); ws.forEach((w, i) => { if (w) (m.get(w) || m.set(w, []).get(w)).push(i); }); return m; };
  const groups = { first: grp(fw), last: grp(lw) };
  let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pairs = Array.from({ length: 3000 }, () => dist(genres[Math.floor(rnd() * genres.length)], genres[Math.floor(rnd() * genres.length)])).sort((a, b) => a - b);
  const base = pairs[pairs.length >> 1] || 1;
  const cohesion = m => {
    const out = new Map();
    for (const [w, idx] of m) {
      if (idx.length < 2) continue;
      const cx = idx.reduce((s, i) => s + genres[i].x, 0) / idx.length, cy = idx.reduce((s, i) => s + genres[i].y, 0) / idx.length;
      const ds = idx.map(i => Math.hypot(genres[i].x - cx, genres[i].y - cy)).sort((a, b) => a - b);
      out.set(w, 1 - ds[ds.length >> 1] / base);
    }
    return out;
  };
  const res = { f, fw, lw, words, groups, coh: { first: cohesion(groups.first), last: cohesion(groups.last) } };
  featCache.set(genres, res);
  return res;
}

export function createSession(genres, o = {}) {
  genres.forEach((g, i) => { if (g.id == null) g.id = i; });
  const byId = new Map(genres.map(g => [g.id, g]));
  const rank = new Map(genres.map((g, i) => [g.id, i]));
  const S = spacing(genres), FT = features(genres), F = FT.f;
  // Candidates for "similar genres": genres sharing the first word or the last word, whichever of the two
  // is the stronger signal for this genre (nearly tied: both). Ranked by how much of the name they share.
  const similarTo = g => {
    const i = rank.get(g.id), fw = FT.fw[i], lw = FT.lw[i];
    // The last word usually names the kind of music and the first is often a modifier, so it gets a small head start.
    const sF = FT.coh.first.get(fw), sL = FT.coh.last.has(lw) ? FT.coh.last.get(lw) + 0.1 : undefined;
    const gF = FT.groups.first.get(fw) || [], gL = FT.groups.last.get(lw) || [];
    let idx;
    if (sF == null && sL == null) idx = [...gF, ...gL];
    else if (sL == null) idx = gF;
    else if (sF == null) idx = gL;
    else if (Math.abs(sF - sL) < 0.12) idx = [...gF, ...gL];
    else idx = sF > sL ? gF : gL;
    return [...new Set(idx)].filter(j => j !== i).map(j => genres[j]);
  };
  // Related genres: artist-overlap neighbours (g.sim, from Every Noise's artist maps) blended with name similarity.
  // Either signal alone is patchy, so a genre scores on the sum; sparse genres lean on names, well-known ones on artists.
  const related = g => {
    const cand = new Map();
    (g.sim || []).forEach((id, k) => { const x = byId.get(id); if (x && x.id !== g.id) cand.set(x.id, { x, a: (g.ss ? g.ss[k] : 0) / 1000 }); });
    for (const x of similarTo(g)) if (x.id !== g.id && !cand.has(x.id)) cand.set(x.id, { x, a: 0 });
    return [...cand.values()].map(m => ({ x: m.x, h: m.a + 0.5 * nameSim(g, m.x) })).sort((p, q) => q.h - p.h);
  };
  const nameSim = (a, b) => {
    const A = F[rank.get(a.id)], B = F[rank.get(b.id)];
    let dot = 0;
    for (const [k, w] of A.m) if (B.m.has(k)) dot += w * w;
    return dot / (A.norm * B.norm);
  };
  const c = { stableToEnd: 7, finishEarlyAt: 20, minRated: 40, maxRated: 90, tourN: 20, tourSep: 20 * S, refineR: 2.5 * S, refineN: 8,
    hateR: 1.5 * S, sigma: 3 * S, wide: 12 * S, clusterR: 6 * S, bridges: 3, shortlist: 5, similarN: 6,
    broad: Math.min(150, Math.floor(genres.length * 0.025)), exclude: [], prior: null, priorW: 0, ...o };
  const ex = new Set(c.exclude), prior = c.prior || new Map();
  const rating = new Map(), order = [];
  let phase = 'explore', lastTop = null, stable = 0, bridgeQ = [], forced = [], seeds = 0;
  const refinedFor = new Set(), tourQ = [];
  for (const g of genres) { if (tourQ.length >= c.tourN) break; if (tourQ.every(q => dist(q, g) >= c.tourSep)) tourQ.push(g); }

  const isBroad = g => rank.get(g.id) < c.broad;
  const hated = () => order.filter(i => rating.get(i) === 'hate').map(i => byId.get(i));
  const blockedBy = (g, H) => H.some(h => dist(g, h) <= c.hateR);
  const evidence = () => [...rating].filter(([, r]) => r in WEIGHTS).map(([i, r]) => ({ g: byId.get(i), w: WEIGHTS[r] }));
  const score = (g, ev) => ev.reduce((s, e) => s + e.w * Math.exp(-dist(g, e.g) / c.sigma), 0);

  // Next sample: best guess of what they'd love, plus a bonus for areas we know little about.
  // The "wide" scale shrinks as ratings come in, so the search goes from continents to neighbourhoods.
  function pickNext() {
    const H = hated(), ev = evidence(), n = order.length;
    const f = forced.find(i => !rating.has(i)); if (f != null) return byId.get(f);
    if (n < c.tourN) { const q = tourQ.find(g => !rating.has(g.id) && !blockedBy(g, H)); if (q) return q; }
    const sg = Math.max(c.sigma, c.wide * Math.pow(0.93, n)), beta = Math.max(0.4, 2 * Math.pow(0.95, n));
    let best = null, bs = -Infinity;
    for (const g of genres) {
      if (rating.has(g.id) || blockedBy(g, H)) continue;
      let num = 0, den = 0;
      for (const e of ev) { const k = Math.exp(-dist(g, e.g) / sg); num += e.w * k; den += k; }
      const pop = 1 / (1 + rank.get(g.id) / 150);
      const v = num / (den + 0.5) + beta * (1 / (1 + den)) * (0.3 + 0.7 * pop) + c.priorW * (prior.get(g.id) || 0);
      if (v > bs) { bs = v; best = g; }
    }
    return best;
  }

  // Results: broad genres can anchor taste but are never the answer; blocked and rejected genres are out.
  function ranked() {
    const H = hated(), ev = evidence();
    return genres.filter(g => {
      const r = rating.get(g.id);
      return !isBroad(g) && !ex.has(g.id) && (r ? (r === 'love' || r === 'like' || r === 'tolerate') : !blockedBy(g, H));
    }).map(g => ({ g, s: score(g, ev) + c.priorW * (prior.get(g.id) || 0) })).sort((a, b) => b.s - a.s);
  }

  function clusters(minM = 2) {
    let cs = [];
    for (const i of order) {
      const r = rating.get(i); if (r !== 'love' && r !== 'like') continue;
      const g = byId.get(i), hit = cs.filter(k => k.m.some(m => dist(m, g) <= c.clusterR));
      cs = cs.filter(k => !hit.includes(k));
      const m = [g, ...hit.flatMap(k => k.m)];
      cs.push({ m, x: m.reduce((a, q) => a + q.x, 0) / m.length, y: m.reduce((a, q) => a + q.y, 0) / m.length,
        w: m.reduce((a, q) => a + WEIGHTS[rating.get(q.id)], 0) });
    }
    return cs.filter(k => k.m.length >= minM).sort((a, b) => b.w - a.w).slice(0, 3);
  }
  function startBridges() {
    const cs = clusters(), H = hated(), used = new Set();
    phase = 'bridge';
    for (let a = 0; a < cs.length; a++) for (let b = a + 1; b < cs.length; b++) {
      const mid = { x: (cs[a].x + cs[b].x) / 2, y: (cs[a].y + cs[b].y) / 2 };
      const best = genres.filter(g => !rating.has(g.id) && !blockedBy(g, H) && !isBroad(g) && !used.has(g.id))
        .sort((p, q) => dist(p, mid) - dist(q, mid))[0];
      if (best) { used.add(best.id); bridgeQ.push(best.id); }
    }
    bridgeQ = bridgeQ.slice(0, c.bridges);
    if (!bridgeQ.length) phase = 'done';
  }
  // Before finishing, sample the closest unheard neighbours of the top genre and of each other interest,
  // so the answer is at least as good as everything right next to it.
  function queueRefinement() {
    const r = ranked().filter(x => x.s > 0); if (!r.length) return false;
    const leader = r[0].g, targets = [leader];
    for (const k of clusters(1)) if (dist(k, leader) > c.clusterR) {
      const b = r.find(x => dist(x.g, k) <= c.clusterR * 1.5); if (b) targets.push(b.g);
    }
    const H = hated();
    for (const tg of targets) {
      if (refinedFor.has(tg.id)) continue;
      refinedFor.add(tg.id);
      const R = genres.filter(g => !rating.has(g.id) && !blockedBy(g, H) && !isBroad(g) && dist(g, tg) <= c.refineR)
        .sort((a, b) => dist(a, tg) - dist(b, tg)).slice(0, c.refineN).map(g => g.id);
      if (R.length) { forced = R; return true; }
    }
    return false;
  }
  function advance(wasRating) {
    if (phase === 'explore' && wasRating) {
      const top = ranked()[0], id = top && top.s > 0 ? top.g.id : null;
      if (id !== null && id === lastTop) stable++; else { stable = 0; lastTop = id; }
      const n = order.length - seeds, positive = order.some(i => ['love', 'like'].includes(rating.get(i)));
      if (n >= c.maxRated || (n >= 50 && !positive)) startBridges();
      else if (stable >= c.stableToEnd && n >= c.minRated && positive) { if (queueRefinement()) stable = 0; else startBridges(); }
    } else if (phase === 'bridge' && bridgeQ.every(i => rating.has(i))) phase = 'done';
  }

  return {
    next() {
      if (phase === 'explore') { const g = pickNext(); if (g) return g; startBridges(); }
      if (phase === 'bridge') return byId.get(bridgeQ.find(i => !rating.has(i))) || (phase = 'done', null);
      return null;
    },
    rate(id, r) { if (!(r in WEIGHTS)) throw new Error('bad rating'); rating.set(id, r); order.push(id); advance(true); },
    // Genres the user says they already like (picked before listening). They count as 'like' but not as samples heard.
    seed(ids) { this.seedRatings(ids.map(id => [id, 'like'])); },
    // Ratings carried in from earlier (picked genres, or an earlier session). Not counted as samples heard.
    seedRatings(entries) {
      for (const [id, r] of entries) if (r in WEIGHTS && byId.has(id) && !rating.has(id)) { rating.set(id, r); order.push(id); seeds++; }
    },
    ratings() { return [...rating].filter(([, r]) => r in WEIGHTS); },
    // Genres to search when going deeper on one genre: its subgenres (names that contain its name),
    // then genres similar by name, padded with map neighbours if that is too few. The genre itself is included.
    deeperPool(id, max = 100, minPool = 12) {
      const g = byId.get(id), gw = FT.words[rank.get(id)], W = FT.words;
      const has = w => { for (let i = 0; i + gw.length <= w.length; i++) if (gw.every((q, k) => w[i + k] === q)) return true; return false; };
      const ok = x => x.id !== id && !isBroad(x);
      const sub = genres.filter(x => ok(x) && has(W[rank.get(x.id)]));
      const rel = related(g).filter(m => ok(m.x));
      const out = [], seen = new Set(), pr = new Map();
      const add = (x, p) => { if (!seen.has(x.id)) { seen.add(x.id); out.push(x); pr.set(x.id, p); } };
      sub.forEach(x => add(x, 1));
      rel.filter(m => m.h >= 0.12).forEach(m => add(m.x, Math.min(0.95, 0.25 + m.h)));
      // Too few: relax the name match first, and only then borrow the nearest genres on the map.
      rel.filter(m => m.h >= 0.06).forEach(m => { if (out.length < minPool) add(m.x, 0.25 + m.h); });
      genres.filter(ok).sort((a, b) => dist(a, g) - dist(b, g)).slice(0, 8).forEach(x => { if (out.length < 8) add(x, 0.1); });
      const keep = new Set(out.slice(0, max).map(x => x.id)); keep.add(id);
      const pool = genres.filter(x => keep.has(x.id));
      pool.prior = pr; // how closely each genre relates to the one we are going deeper on (1 = a subgenre)
      return pool;
    },
    skip(id) { rating.set(id, 'skip'); },
    finishEarly() { if (order.length - seeds < c.finishEarlyAt) return false; phase = 'done'; return true; },
    state: () => ({ stage: phase === 'explore' && order.length < c.tourN ? 'opening' : phase,
      rated: order.length - seeds, finishEarlyAvailable: order.length - seeds >= c.finishEarlyAt, stable }),
    shortlist() {
      // Greedy pick that discounts genres close to ones already chosen, so separate tastes can all appear.
      const r = ranked().filter(x => x.s > 0).slice(0, 300), out = [];
      while (out.length < c.shortlist && r.length) {
        let bi = 0, bv = -Infinity;
        r.forEach((x, i) => {
          const pen = out.length ? Math.max(...out.map(o => Math.exp(-dist(x.g, o.g) / (4 * S)))) : 0;
          const v = x.s * (1 - 0.7 * pen); if (v > bv) { bv = v; bi = i; }
        });
        out.push(r.splice(bi, 1)[0]);
      }
      const shown = new Set(out.map(o => o.g.id)), H = hated();
      return out.map(({ g, s }) => ({
        genre: g, score: s, rating: rating.get(g.id) || null,
        similar: (() => {
          const okx = m => !shown.has(m.x.id) && !isBroad(m.x) && !ex.has(m.x.id) && !blockedBy(m.x, H)
            && !['dislike', 'hate', 'skip'].includes(rating.get(m.x.id));
          const all = related(g).filter(okx);
          let pick = all.filter(m => m.h >= 0.1).slice(0, c.similarN);
          if (pick.length < 3) pick = all.filter(m => m.h >= 0.05).slice(0, Math.min(3, c.similarN));
          return pick.map(m => { shown.add(m.x.id); return { genre: m.x, rating: rating.get(m.x.id) || null }; });
        })(),
        because: order.filter(i => i !== g.id && ['love', 'like'].includes(rating.get(i)))
          .map(i => ({ n: byId.get(i).name, k: WEIGHTS[rating.get(i)] * Math.exp(-dist(g, byId.get(i)) / c.sigma) }))
          .filter(x => x.k > 0.15).sort((a, b) => b.k - a.k).slice(0, 3).map(x => x.n),
      }));
    },
  };
}
