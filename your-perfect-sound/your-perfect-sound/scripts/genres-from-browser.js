// Run in your browser console while on https://everynoise.com/engenremap.html
// (Chrome may ask you to type "allow pasting" first.)
// Reads every genre on the map and downloads genres.json: name, position, sample clip link and page.
// Save the file as data/genres.json, then run: npm run build
const out = [...document.querySelectorAll('.canvas > div')].map(d => {
  const a = d.querySelector('a');
  return {
    name: d.childNodes[0].textContent.trim().replace(/[»▸►]\s*$/, ''),
    x: parseInt(d.style.left), y: parseInt(d.style.top),
    preview: d.getAttribute('preview_url'),
    page: a ? a.getAttribute('href') : null,
  };
}).filter(g => g.name && !isNaN(g.x));
const b = new Blob([JSON.stringify(out)], { type: 'application/json' });
const l = document.createElement('a'); l.href = URL.createObjectURL(b); l.download = 'genres.json'; l.click();
console.log(out.length + ' genres, ' + out.filter(g => g.preview).length + ' with a clip link');
