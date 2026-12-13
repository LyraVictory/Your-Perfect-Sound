// Run this in your browser console while on https://everynoise.com/engenremap.html
// It reads each genre's artist map from Every Noise, works out which genres share artists,
// and downloads similar.json. Takes roughly 10 to 20 minutes. Leave the tab open.

function computeSimilar(byGenre, topN = 15) {
  const names = Object.keys(byGenre), N = names.length;
  const artistGenres = new Map(); // artist -> indexes of the genres they appear in
  names.forEach((n, i) => {
    for (const a of new Set(byGenre[n])) (artistGenres.get(a) || artistGenres.set(a, []).get(a)).push(i);
  });
  // Artists found in few genres say more about similarity than artists found everywhere.
  const w2 = new Map();
  for (const [a, gs] of artistGenres) w2.set(a, Math.log(1 + N / gs.length) ** 2);
  const norm = names.map(n => { let s = 0; for (const a of new Set(byGenre[n])) s += w2.get(a); return Math.sqrt(s) || 1; });
  const dot = names.map(() => new Map());
  for (const [a, gs] of artistGenres) {
    if (gs.length > 150) continue;
    const w = w2.get(a);
    for (let x = 0; x < gs.length; x++) for (let y = x + 1; y < gs.length; y++) {
      const i = gs[x], j = gs[y];
      dot[i].set(j, (dot[i].get(j) || 0) + w); dot[j].set(i, (dot[j].get(i) || 0) + w);
    }
  }
  const out = {};
  names.forEach((n, i) => {
    out[n] = [...dot[i]].map(([j, d]) => [names[j], +(d / (norm[i] * norm[j])).toFixed(3)])
      .sort((a, b) => b[1] - a[1]).slice(0, topN);
  });
  return out;
}

(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const label = d => (d.childNodes[0] ? d.childNodes[0].textContent : '').trim().replace(/[»▸►]\s*$/, '');
  const genres = [...document.querySelectorAll('.canvas > div')].map(d => {
    const a = d.querySelector('a');
    return { name: label(d), page: a ? a.getAttribute('href') : null };
  }).filter(g => g.name && g.page);
  if (!genres.length) return console.error('No genres found. Open https://everynoise.com/engenremap.html first, then run this again.');
  console.log('Genres on this page:', genres.length);

  const parse = html => [...new DOMParser().parseFromString(html, 'text/html').querySelectorAll('.canvas > div')].map(label).filter(Boolean);

  // Check one page first, so we fail early with a useful message.
  const probe = parse(await (await fetch(genres[0].page)).text());
  console.log('Test page "' + genres[0].name + '": found', probe.length, 'artists, for example', probe.slice(0, 5));
  if (probe.length < 5) return console.error('Could not read artists from a genre page. Open one genre page, right-click an artist name, choose Inspect, and send me the highlighted HTML.');

  window.__artists = window.__artists || {}; // kept in this tab, so running the script again resumes
  const todo = genres.filter(g => !window.__artists[g.name]), total = todo.length, failed = [];
  let done = 0;
  const worker = async () => {
    while (todo.length) {
      const g = todo.shift();
      for (let t = 0; t < 3; t++) {
        try {
          const r = await fetch(g.page); if (!r.ok) throw new Error(r.status);
          window.__artists[g.name] = parse(await r.text()); break;
        } catch (e) { if (t === 2) failed.push(g.name); await sleep(1000 * (t + 1)); }
      }
      if (++done % 200 === 0) console.log(done + ' / ' + total + ' genre pages read');
      await sleep(150);
    }
  };
  await Promise.all([worker(), worker(), worker()]);

  const got = Object.keys(window.__artists).length;
  console.log('Read', got, 'genres.', failed.length, 'failed.', failed.slice(0, 5));
  if (got < 100) return console.error('Too few genres read. Send me this console output.');
  console.log('Working out which genres share artists...');
  const similar = computeSimilar(window.__artists, 15);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(similar)], { type: 'application/json' }));
  a.download = 'similar.json'; a.click();
  const sizes = Object.values(window.__artists).map(x => x.length).sort((p, q) => p - q);
  console.log('Done. similar.json downloaded. Artists per genre: median', sizes[sizes.length >> 1], ', smallest', sizes[0], ', largest', sizes[sizes.length - 1]);
})();
