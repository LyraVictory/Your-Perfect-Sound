import test from 'node:test';
import assert from 'node:assert/strict';
import { createSession } from './engine.mjs';

// Four clusters of 10 genres, 10px apart inside a cluster, 1000px between clusters.
const world = () => [[0, 0], [1000, 0], [0, 1000], [1000, 1000]].flatMap(([cx, cy], k) =>
  Array.from({ length: 10 }, (_, i) => ({ id: k * 10 + i, name: `c${k}-g${i}`, x: cx + i * 10, y: cy, k })));

test('hate blocks immediate neighbours of unrated genres, never rated ones', () => {
  const s = createSession(world(), { shortlist: 40 });
  s.rate(6, 'love'); s.rate(5, 'hate');
  const ids = s.shortlist().map(x => x.genre.id);
  assert.ok(ids.includes(6), 'rated love next to a hated genre stays');
  assert.ok(!ids.includes(4), 'unrated neighbour of hated genre is blocked');
  assert.ok(ids.includes(8), 'genres beyond the radius survive');
});

test('skip gives no signal and never reappears', () => {
  const s = createSession(world(), { opening: 4 });
  s.skip(5);
  assert.equal(s.shortlist().find(x => x.genre.id === 5), undefined);
  assert.equal(s.state().rated, 0);
});

test('finish early only after 20 ratings', () => {
  const s = createSession(world(), { opening: 4 });
  for (let i = 0; i < 19; i++) s.rate(i, 'tolerate');
  assert.equal(s.finishEarly(), false);
  s.rate(19, 'tolerate');
  assert.equal(s.finishEarly(), true);
  assert.equal(s.next(), null);
});

test('a simulated user who loves cluster 0 ends with it on top and the session terminates', () => {
  const s = createSession(world(), { minRated: 10 });
  let steps = 0;
  for (let g; (g = s.next()) && steps < 200; steps++) s.rate(g.id, g.k === 0 ? 'love' : 'dislike');
  assert.ok(steps < 200, 'terminates');
  assert.equal(s.state().stage, 'done');
  assert.equal(s.shortlist()[0].genre.k, 0);
});

test('broad genres can anchor taste but never appear in the shortlist', () => {
  const s = createSession(world(), { broad: 3, shortlist: 40 });
  s.rate(1, 'love'); s.rate(12, 'love'); s.rate(15, 'like');
  const ids = s.shortlist().map(x => x.genre.id);
  assert.ok(!ids.includes(1), 'loved broad genre is not the result');
  assert.ok(ids.includes(12));
});

test('does not end before the minimum number of ratings', () => {
  const s = createSession(world(), { minRated: 25 });
  let n = 0;
  for (let g; (g = s.next()) && n < 24; n++) s.rate(g.id, g.k === 0 ? 'love' : 'dislike');
  assert.notEqual(s.state().stage, 'done');
});

test('two separate tastes can both appear in the shortlist', () => {
  const s = createSession(world(), { broad: 0 });
  s.rate(3, 'love'); s.rate(4, 'love'); s.rate(5, 'love'); s.rate(13, 'love'); s.rate(14, 'love');
  const ks = s.shortlist().slice(0, 4).map(x => x.genre.k);
  assert.ok(ks.includes(0) && ks.includes(1), 'both clusters show up near the top');
});

test('seeded likes shape the search but do not count as heard samples', () => {
  const s = createSession(world(), { broad: 0 });
  s.seed([3, 4, 13]);
  assert.equal(s.state().rated, 0);
  assert.ok(s.shortlist().length > 0);
});

test('shortlist has five entries, each with similar genres not already listed', () => {
  const s = createSession(world(), { broad: 0 });
  [3, 4, 5, 13, 14, 23].forEach(i => s.rate(i, 'love'));
  const sl = s.shortlist(), top = new Set(sl.map(x => x.genre.id));
  assert.ok(sl.length <= 5);
  for (const r of sl) for (const x of r.similar) assert.ok(!top.has(x.genre.id));
  assert.ok(sl.some(r => r.similar.length > 0));
});

test('similar genres come from names, not map position', () => {
  const far = (name, i) => ({ name, x: i * 1e6, y: 0 });
  const gs = ['swedish folk pop', 'finnish folk pop', 'swedish pop', 'death metal', 'folk punk'].map(far);
  const s = createSession(gs, { broad: 0, shortlist: 1 });
  s.rate(0, 'love');
  const r = s.shortlist()[0];
  const names = r.similar.map(x => x.genre.name);
  assert.equal(r.genre.name, 'swedish folk pop');
  assert.ok(names.includes('finnish folk pop') && names.includes('swedish pop'));
  assert.ok(!names.includes('death metal'));
});

test('going deeper: pool holds subgenres of the genre, and the genre itself never wins', () => {
  const far = (name, i) => ({ name, x: i * 1e5, y: 0 });
  const gs = ['death metal', 'melodic death metal', 'brazilian death metal', 'folk pop', 'jazz'].map(far);
  const s = createSession(gs, { broad: 0 });
  const names = s.deeperPool(0).map(x => x.name);
  assert.ok(names.includes('melodic death metal') && names.includes('brazilian death metal') && names.includes('death metal'));
  const pool = s.deeperPool(0), d = createSession(pool, { broad: 0, exclude: [0], shortlist: 3 });
  d.seedRatings([[0, 'love'], [1, 'love']]);
  assert.equal(d.state().rated, 0);
  assert.ok(d.shortlist().every(r => r.genre.id !== 0));
});

test('going deeper: the most related genres are sampled first and earlier results are excluded', () => {
  const far = (name, i) => ({ name, x: i * 1e5, y: 0 });
  const gs = ['jazz', 'death metal', 'folk pop', 'melodic death metal', 'brazilian death metal', 'bebop'].map(far);
  const s = createSession(gs, { broad: 0 }), pool = s.deeperPool(1);
  const d = createSession(pool, { broad: 0, tourN: 0, prior: pool.prior, priorW: 1.5, exclude: [1, 3], shortlist: 3 });
  d.seedRatings([[1, 'love']]);
  assert.ok(['melodic death metal', 'brazilian death metal'].includes(d.next().name), 'a subgenre comes first');
  d.rate(4, 'love');
  assert.ok(d.shortlist().every(r => ![1, 3].includes(r.genre.id)));
});
