/* All site content lives here. Edit text, order and credits in this file. */

export const BRAND = {
  name: 'House of Orphyne',
  line: 'Conceptual fashion & film',
  instagram: 'https://www.instagram.com/houseoforphyne/',
  linkedin: 'https://www.linkedin.com/company/house-of-orphyne',
};

export const MANIFESTO =
  'This is not about looking beautiful inside the rules. We make fashion stories that have survived something.';

export const PROJECTS = [
  {
    id: 'aod',
    no: '01',
    title: 'Anatomy of Desire',
    kind: 'Editorial',
    year: '2026',
    theme: 'ink',
    cover: '11',
    blurb: 'A study of want, in black, white and one shade of red. Rosary beads, a silver heel, two people who will not look away.',
    frames: ['6', '1', '2', '3', '4', '5', '7', '8', '9', '10', '11', '13', '16', '21', '14', '17', '18', '22', '23', '24', '20', '25'],
    credits: [
      ['Creative direction', 'Sujal'],
      ['Featuring', 'Purvi, Sujal'],
      ['Photography', 'Pragya'],
      ['Edit', 'Vriddhi'],
    ],
  },
  {
    id: 'atw',
    no: '02',
    title: 'After the White',
    kind: 'A production for Ronak',
    year: '2026',
    theme: 'forest',
    cover: '10',
    blurb: 'Ronak did not want the gown to look pretty or polished. He wanted it to feel like it had survived something. A little weathered, yet airy. So we took it to an old graveyard and let the place become part of the story.',
    frames: ['1', '2', '3', '4', '5', '6', '7', '11', '12', '13', '14'],
    red: ['8', '9'],
    credits: [
      ['Design & creative direction', 'Ronak, Nimish'],
      ['Photography', 'Jasleen'],
      ['Model', 'Richie'],
      ['Edit', 'Vriddhi, Saumya, Kartik'],
    ],
  },
  {
    id: 'sss',
    no: '03',
    title: 'Skin, Sin & System',
    kind: 'Orphyne × Shalini · Summer 2026',
    year: '2026',
    theme: 'grey',
    cover: '2',
    tease: 'main-poster', // home page uses the magazine poster, so the group cover can sit beside the manifesto
    blurb: 'It is about what happens when skin, sin and system stop pretending to be separate.',
    credits: [
      ['Designer', 'Shalini'],
      ['Creative direction', 'Sujal'],
      ['Photography', 'Satakshi'],
      ['Graphics & visuals', 'Jasleen, Nivleen, Vriddhi'],
      ['Models', 'Mahi, Mayurika, Ishdeep, Shalini, Ritika, Karan'],
      ['Production assistant', 'Priyadarshani'],
    ],
    defs: [
      ['Skin', 'is the first thing they grade you on.'],
      ['Sin', 'is what they call it when you stop asking permission.'],
      ['System', 'is the cage with good lighting.'],
    ],
    spreads: [
      { img: '5', name: 'Ishdeep', quote: 'This garment does not reveal the model. This garment reveals the viewer.' },
      { img: '9', img2: '10', name: 'Karan', quote: 'I felt like I had always been holding myself back because I was too scared to face what might come my way.' },
      { img: '12', img2: '13', name: 'Mahi', quote: 'Fashion shouldn’t hide who you are, it should speak for you.' },
      { img: '15', name: 'Chanasya', quote: 'I would pose as what I felt like what I should be. Then what I could be. Then what I am.' },
      { img: '17', img2: '18', name: 'Mayurika', quote: 'Even though it was revealing, I never felt exposed.' },
      { img: 'individuals', name: 'Shalini, designer', quote: 'There is no art without a story.' },
    ],
    posters: ['main-poster', 'introuction-poster', '8', '21'],
    closing: 'We were taught to cover what made us human, so we are uncovering it on purpose. Vulnerability is not a malfunction. It is a defection.',
  },
];

export const NEXT = {
  title: 'Rasm',
  line: 'Our first traditional fashion film.',
  note: 'Coming soon',
};

export const HERO_TRAIL = [
  ['aod', '11'], ['atw', '10'], ['sss', '15'], ['aod', '3'], ['atw', '3'], ['sss', '12'],
  ['aod', '17'], ['atw', '8'], ['sss', '9'], ['aod', '8'], ['atw', '5'], ['sss', 'main-poster'],
];

export const HERO_SLIDES = [['atw', '10'], ['aod', '13'], ['sss', '12'], ['atw', '8'], ['aod', '4']];

/* The magazine beside the manifesto on the home page: its pages, front cover first. */
export const MAGAZINE = [['sss', '2'], ['sss', '10'], ['sss', '13'], ['sss', '18'], ['sss', 'introuction-poster']];

/* What sits to the right of the manifesto on the home page.
   'collage'  = a tilted wall of photos moving in rows (takes the right ~38% of the screen)
   'magazine' = the clickable magazine with turning pages
   Change this one word to switch between them. */
export const MANIFESTO_SIDE = 'collage';
export const COLLAGE = [
  [['aod', '1'], ['atw', '3'], ['sss', '15'], ['aod', '13'], ['atw', '5']],
  [['sss', '12'], ['aod', '4'], ['atw', '7'], ['sss', '9'], ['aod', '17']],
  [['atw', '10'], ['sss', '17'], ['aod', '21'], ['atw', '11'], ['sss', '5']],
  [['aod', '3'], ['sss', '13'], ['atw', '4'], ['aod', '16'], ['atw', '12']],
];
