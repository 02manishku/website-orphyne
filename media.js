/* ------------------------------------------------------------------
   CONTENT CONFIG — edit this file to put your own work on the page.

   Every item with an empty `src` renders a generated placeholder so
   the layout and motion work out of the box. To use real media:
     1. drop files into  assets/images/  or  assets/videos/
     2. set `src` (and `poster` for videos — a still frame that shows
        while the video loads), e.g.
          { type: 'video', src: 'assets/videos/reel.mp4',
            poster: 'assets/images/reel-poster.jpg', href: '/video/reel' }
   `aspect` (width / height) is only used for placeholders; real files
   report their own size.
------------------------------------------------------------------- */

export const SITE = {
  name: 'Vriddhi',
  tagline: ["IT'S VRIDDHI'S", 'TIME'],
  credit: { label: 'Site by', name: 'Vriddhi', href: '#' },
  links: [
    { label: 'Email', href: 'mailto:hello@example.com' },
    { label: 'Twitter', href: '#' },
    { label: 'Facebook', href: '#' },
    { label: 'Instagram', href: '#' },
  ],
};

/* Clock-dial menu. Angles match the reference layout (degrees on the
   ellipse; 270 = top). `ghostAngle` is where the duplicate sits on the
   hidden lower arc. */
export const MENU = [
  { link: 'about', label: 'About', href: '#about', angle: 185, ghostAngle: 45 },
  { link: 'video', label: 'Video', href: '#video', angle: 218, ghostAngle: 67.5 },
  { link: 'photo', label: 'Photo', href: '#photo', angle: 270, ghostAngle: 90 },
  { link: 'projects', label: 'Projects', href: 'projects.html', angle: 322, ghostAngle: 112.5 },
  { link: 'book', label: 'Book', href: '#book', angle: 355, ghostAngle: 135 },
];

/* The five cards that fan in during the intro. `link` ties each one to
   a dial item; `category` is the word the dial shows while it plays. */
export const INTRO_CARDS = [
  { link: 'about', category: 'Fashion', src: '', aspect: 3 / 4 },
  { link: 'video', category: 'Beauty', src: '', aspect: 4 / 5 },
  { link: 'photo', category: 'Brands', src: '', aspect: 3 / 4 },
  { link: 'projects', category: 'Artist', src: '', aspect: 4 / 5 },
  { link: 'book', category: 'Magazine', src: '', aspect: 0.774 },
];

/* Media on the 3D ring, in order. Images and videos can be mixed. */
export const CAROUSEL_MEDIA = [
  { type: 'image', src: '', aspect: 0.8, title: 'Cover Story', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.56, title: 'Motion 01', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Editorial', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.8, title: 'Motion 02', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Portrait', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Beauty', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Studio', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.8, title: 'Motion 03', href: '#' },
  { type: 'image', src: '', aspect: 0.8, title: 'Campaign', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.8, title: 'Motion 04', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Lookbook', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.56, title: 'Motion 05', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.56, title: 'Motion 06', href: '#' },
  { type: 'image', src: '', aspect: 0.8, title: 'Artist', href: '#' },
  { type: 'image', src: '', aspect: 0.774, title: 'Magazine', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.8, title: 'Motion 07', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.8, title: 'Motion 08', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Fashion', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Still Life', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.57, title: 'Motion 09', href: '#' },
  { type: 'image', src: '', aspect: 0.754, title: 'Archive', href: '#' },
  { type: 'video', src: '', poster: '', aspect: 0.56, title: 'Motion 10', href: '#' },
  { type: 'image', src: '', aspect: 1.5, title: 'Landscape', href: '#' },
  { type: 'image', src: '', aspect: 0.75, title: 'Close Up', href: '#' },
];
