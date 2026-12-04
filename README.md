# House of Orphyne

Portfolio site for House of Orphyne — conceptual fashion & film.

Built with Vite, GSAP and Lenis. No backend.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Where things live

- `src/data.js` — all text, project order, credits, which photos appear where
- `src/main.js` — page templates, routing, animations
- `src/style.css` — styles
- `public/img/` — web-sized photos (`<project>/<name>-<width>.webp`)
- `public/brand/` — the Orphyne wordmark and its O, as vectors

Pages: `/` (home), `/work/aod`, `/work/atw`, `/work/sss`. Any other address shows a 404 page.

## Deploying

Any static host works. Every address must serve `index.html` (single-page app);
`vercel.json` already does this for Vercel.
