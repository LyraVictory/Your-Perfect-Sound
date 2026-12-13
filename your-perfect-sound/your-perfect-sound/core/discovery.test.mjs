import test from 'node:test';
import assert from 'node:assert/strict';
import { createDiscovery, familyName } from './discovery.mjs';

const mkRng = seed => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const world = () => [
  ...Array.from({ length: 60 }, (_, i) => ({ id: i, name: `country${i} rap` })),
  ...Array.from({ length: 6 }, (_, i) => ({ id: 100 + i, name: `bebop${i} jazz` })),
  ...Array.from({ length: 6 }, (_, i) => ({ id: 200 + i, name: `salsa${i}` })),
];

test('families are named from the genre name', () => {
  assert.equal(familyName('swedish death metal'), 'Metal');
  assert.equal(familyName('thai trap'), 'Rap & hip hop');
  assert.equal(familyName('indie pop'), 'Indie & alternative');
  assert.equal(familyName('christian rock'), 'Gospel & Christian');
});

test('a huge family does not dominate: draws are spread across families', () => {
  const D = createDiscovery(world(), { rng: mkRng(3) });
  let rap = 0; const N = 12;
  for (let i = 0; i < N; i++) if (D.next().family === 'Rap & hip hop') rap++;
  assert.ok(rap <= 6, `rap was ${rap} of ${N} (genre-uniform would be about 10 of 12)`);
});

test('passing lowers a family and "less" lowers it more; saves never matter', () => {
  const g = world(), D = createDiscovery(g, { rng: mkRng(1) });
  const w = () => Object.fromEntries(D.weights());
  assert.equal(w()['Rap & hip hop'], 1);
  D.pass(g[0]); const afterPass = w()['Rap & hip hop'];
  assert.ok(afterPass < 1);
  D.less(g[0]); assert.ok(w()['Rap & hip hop'] < afterPass * 0.5);
  for (let i = 0; i < 20; i++) D.less(g[0]);
  assert.ok(w()['Rap & hip hop'] > 0, 'never reaches zero');
});

test('a wildcard still shows a family that was passed on heavily', () => {
  const g = world(), D = createDiscovery(g, { rng: mkRng(9) });
  for (let i = 0; i < 20; i++) { D.less(g[0]); D.less(g[0]); }
  let wild = 0, rapWild = 0;
  for (let i = 0; i < 200; i++) { const r = D.next(); if (r.wildcard) { wild++; if (r.family === 'Rap & hip hop') rapWild++; } }
  assert.ok(wild > 20 && rapWild > 0);
});

test('never repeats a genre until everything has been shown, and skips saved genres', () => {
  const g = world(), saved = new Set([g[0].name]);
  const D = createDiscovery(g, { rng: mkRng(5), isSaved: n => saved.has(n) });
  const ids = new Set();
  for (let i = 0; i < g.length - 1; i++) { const r = D.next().genre; assert.ok(!ids.has(r.id)); assert.notEqual(r.name, g[0].name); ids.add(r.id); }
});
