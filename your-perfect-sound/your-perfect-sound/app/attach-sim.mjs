// Adds artist-overlap neighbours to each genre: g.sim = [neighbour ids], g.ss = [scores x 1000].
export function attachSim(genres, simByName, keep = 15) {
  const idByName = new Map(genres.map(g => [g.name, g.id]));
  for (const g of genres) {
    const list = (simByName[g.name] || []).map(([n, s]) => [idByName.get(n), s]).filter(([id]) => id != null && id !== g.id).slice(0, keep);
    if (list.length) { g.sim = list.map(p => p[0]); g.ss = list.map(p => Math.round(p[1] * 1000)); }
  }
  return genres;
}
