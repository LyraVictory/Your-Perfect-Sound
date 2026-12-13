# Your Perfect Sound

A website for finding the music genre that fits you best, or discovering a random one.

There are thousands of music genres, most of which you've probably never heard of. This site has two modes:

- **Diagnostic**: listen to short samples and rate them (hate, dislike, tolerate, like, love). It narrows thousands of genres down to your closest five, and each one can be taken further with **Go deeper**.
- **Discovery**: a random genre every time. Pass, or save it. Swipe the card or use the buttons.

It is a single static page. There is no server and nothing to install to run it.

## Try it

Open `index.html` in a browser. That's the whole site. To put it online, see [Deploying](#deploying).

## How it works

- **Genres and map.** About 6,300 genres from [Every Noise at Once](https://everynoise.com/), each with a position on its map, a 30-second sample clip and a page. After removing sleep and focus sounds, children's music, comedy, spoken word and meditation, 6,228 are used.
- **Diagnostic.** After each rating it estimates your taste across the whole map and picks the next sample, either what you'd most likely love or an area it knows little about. It starts broad and narrows. It ends once the top genre has held for 7 ratings (never before 40, never after 90). "Finish early" appears after 20 ratings. Hate blocks the immediate neighbors of a genre, dislike lowers nearby genres, and broad popular genres can shape the search but never appear as the answer.
- **Similar genres and Go deeper.** "Similar" combines two signals: genres that share many artists (from Every Noise's artist maps) and genres with similar names. Go deeper runs the Diagnostic again over only that genre's subgenres and similar genres, carries over your earlier ratings, and gives a top three.
- **Discovery.** Random but fair: it picks one of 15 kinds of music first, then a genre inside it, so huge families like rap and metal don't dominate. Passing lowers a family's chances, a "less like this" button lowers it more, and one pick in four ignores all of that. Saves never affect what you see.
- **Saved genres** are stored in the visitor's own browser (`localStorage`). The sign-in page is built but **not connected to anything yet** (see `Auth` in `app/src.html`).

## Project layout

```
index.html             The built site. This is what you publish.
app/src.html           The page: markup, styles and interface code
app/build.mjs          Builds index.html from src.html, core/ and data/
app/attach-sim.mjs     Adds each genre's most similar genres (by shared artists)
core/engine.mjs        Diagnostic search, ranking, Go deeper pools, similar genres
core/discovery.mjs     Discovery: kinds of music, learning from passes
core/*.test.mjs        Tests
data/genres.json       Genres, map positions, sample clip links (from Every Noise)
data/similar.json      Most similar genres by shared artists (from Every Noise)
scripts/               Browser scripts used to collect the data
CONTEXT.md             Glossary of the terms used in the code and design
```

## Working on it

You need [Node.js](https://nodejs.org/) 20 or newer.

```
npm run build     # rebuild index.html after changing anything in app/, core/ or data/
npm test          # run the tests
npm run preview   # serve the site locally (optional)
```

Edit `app/src.html` or the files in `core/`, then run `npm run build`. Don't edit `index.html` by hand, because the build overwrites it.

## Refreshing the data

Every Noise at Once is no longer being updated, so you probably won't need to. If you do:

1. Open `https://everynoise.com/engenremap.html`, paste `scripts/genres-from-browser.js` into the browser console, and save the download as `data/genres.json`.
2. On the same page, paste `scripts/similar-from-artists.js`. It takes 10 to 20 minutes. Save the download as `data/similar.json`.
3. Run `npm run build`.

## Deploying

The site is one file, so any static host works.

- **GitHub Pages**: in the repository, go to Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", pick `main` and the `/ (root)` folder, and save. The site appears at `https://<your-username>.github.io/<repository-name>/`.
- **Cloudflare Pages, Netlify or Vercel**: upload the repository, or just `index.html`.

## Known limitations

- **Accounts are not connected.** The sign-in page doesn't sign anyone in, and saves stay in one browser.
- **Sample clips come from Spotify's servers** using old preview links. Spotify can change or remove them, and some may not play.
- **The genre list is frozen**, so genres that appeared after Every Noise stopped updating are missing.
- Similar genres are weaker for very rare genres, which have few artists and short names.

## Credits

Genre names, the genre map, and the sample for each genre come from [Every Noise at Once](https://everynoise.com/) by Glenn McDonald, which is based on Spotify's genre data. Audio is played from Spotify's servers; this site hosts none.

This is an independent project. It isn't affiliated with or endorsed by Every Noise at Once or Spotify. The files in `data/` are collected from Every Noise at Once, so think about whether you're comfortable publishing them before making a repository public.

## License

No license has been chosen yet, which means all rights are reserved by default. If you want other people to be able to reuse the code, add a `LICENSE` file (for example MIT).
