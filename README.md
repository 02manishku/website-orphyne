# Orphyne

A React (Vite) single-page app with a Node.js (Express) server.

- **Home** (`/`) is a dark, glitchy landing page modelled on gobold.live. It has 3D hanging screens, a globe, a video band, a snake game, lidar team scans, a FAQ, a pinned services column, a project grid and a contact intake form.
- **Projects** (`/projects`) is the 3D media ring with the five-card intro and the clock-dial menu.
- **Page transition:** moving between pages plays a 10-band transition, after almirakho.com. The bands slice the current page shut from the top down. The next page then mounts underneath, and once its images are ready the bands open toward their bottoms, revealing it through widening slits.

## Run it

```bash
npm install
npm run dev
```

`npm run dev` starts two things together: the Vite dev server at http://localhost:5173 and the API at http://localhost:3001. Vite proxies `/api` calls to the API.

For production:

```bash
npm run build
npm start
```

`npm start` runs Express on `PORT`, or 3000 if `PORT` isn't set. It serves the built app from `dist/` and the API from the same origin.

## API

- `POST /api/brief` saves a brief from the home-page intake form to `server/data/briefs.jsonl` (that file is git-ignored). It takes JSON `{ choices[], name, email, company, budget, timeline, message }`. `email` is required. It has a honeypot field and a small rate limit.
- `GET /api/health` returns `{ ok: true }`.

## Structure

```
index.html              Vite entry (fonts, #root)
src/main.jsx            React root + router
src/App.jsx             routes
src/transition/         PageTransition (band overlay), 9-strip hover helper
src/pages/              HomePage, ProjectsPage, useScene (runs scene modules)
src/home/               home scene modules: chrome (HUD/loader), lib, sections/*
src/projects/           projects scene + media.js (content config)
server/index.js         Express API + production static server
public/assets/          your images and videos
```

Each scene module exports `init(rootEl)`, which returns a `dispose()` function. React calls `dispose()` when you leave the page, so the WebGL scenes, loops, audio and listeners are all cleaned up between navigations.

## Content

- The text for each home section lives in a `CONTENT` object at the top of its module in `src/home/sections/`.
- Media slots are in `MEDIA` objects. Put files in `public/assets/` and reference them as `/assets/...`.
- Projects page content is in `src/projects/media.js`.
- Brand name, tagline and email are in `src/home/lib.js` under `BRAND`.
