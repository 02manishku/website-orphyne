# Vriddhi — home page

A rebuild of the meech213.com home page: the 3D ring of curved photo and video panels, the five-card intro, and the clock-dial menu.

## Run it

The textures need an HTTP server, so opening the file directly won't work:

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173. The intro plays once per browser session. To see it again, clear the session storage or open a new tab.

## Add your media

Edit `media.js`:

- `CAROUSEL_MEDIA` lists the ring items. Set `src`, and for videos also `poster`. For example `assets/images/look-01.jpg` or `assets/videos/reel.mp4`. Any item with an empty `src` shows a generated placeholder.
- `INTRO_CARDS` lists the five intro cards and the category words the dial shows during the intro.
- `SITE` holds the name, tagline, social links and footer credit. `MENU` holds the dial links.

Videos should be MP4 (H.264), muted-friendly, and ideally under about 10 MB each.

## Files

- `index.html` is the markup.
- `styles.css` holds the layout and dial styles.
- `main.js` runs the Three.js ring, the intro choreography and the dial.
- `media.js` is the content config.
