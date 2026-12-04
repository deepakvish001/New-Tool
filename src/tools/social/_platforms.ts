/** Platform image sizes and safe areas (all values in output pixels). */
export interface Guide {
  kind: 'safe' | 'cover';
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
}
export interface PlatformSize {
  id: string;
  group: string;
  label: string;
  w: number;
  h: number;
  guides: Guide[];
  /** Area where template text is placed (x, y, w, h). Defaults to the whole canvas. */
  content?: [number, number, number, number];
}

export const SIZES: PlatformSize[] = [
  { id: 'ig-square', group: 'Instagram', label: 'Instagram post (square)', w: 1080, h: 1080, guides: [{ kind: 'safe', x: 135, y: 0, w: 810, h: 1080, label: 'Profile grid shows this 3:4 area' }] },
  { id: 'ig-portrait', group: 'Instagram', label: 'Instagram post (portrait 4:5)', w: 1080, h: 1350, guides: [{ kind: 'safe', x: 34, y: 0, w: 1012, h: 1350, label: 'Profile grid crop (3:4)' }] },
  {
    id: 'ig-story',
    group: 'Instagram',
    label: 'Instagram story / Reels',
    w: 1080,
    h: 1920,
    guides: [
      { kind: 'cover', x: 0, y: 0, w: 1080, h: 250, label: 'Profile name & progress bar' },
      { kind: 'cover', x: 0, y: 1640, w: 1080, h: 280, label: 'Reply bar & buttons' },
      { kind: 'safe', x: 60, y: 250, w: 960, h: 1390, label: 'Safe zone' },
    ],
    content: [60, 250, 960, 1390],
  },
  { id: 'x-post', group: 'X (Twitter)', label: 'X post image', w: 1600, h: 900, guides: [{ kind: 'safe', x: 0, y: 0, w: 1600, h: 900, label: '' }] },
  {
    id: 'x-header',
    group: 'X (Twitter)',
    label: 'X header',
    w: 1500,
    h: 500,
    guides: [
      { kind: 'cover', x: 40, y: 320, w: 330, h: 180, label: 'Profile photo overlaps' },
      { kind: 'safe', x: 0, y: 60, w: 1500, h: 380, label: 'Visible on all screens' },
    ],
    content: [220, 60, 1060, 380],
  },
  { id: 'li-post', group: 'LinkedIn', label: 'LinkedIn post / link image', w: 1200, h: 627, guides: [] },
  { id: 'li-square', group: 'LinkedIn', label: 'LinkedIn square post', w: 1080, h: 1080, guides: [] },
  {
    id: 'li-banner',
    group: 'LinkedIn',
    label: 'LinkedIn profile banner',
    w: 1584,
    h: 396,
    guides: [
      { kind: 'cover', x: 40, y: 170, w: 400, h: 226, label: 'Profile photo overlaps' },
      { kind: 'safe', x: 476, y: 30, w: 1068, h: 336, label: 'Keep text here' },
    ],
    content: [476, 30, 1068, 336],
  },
  { id: 'yt-thumb', group: 'YouTube', label: 'YouTube thumbnail', w: 1280, h: 720, guides: [{ kind: 'cover', x: 1090, y: 640, w: 170, h: 64, label: 'Video length' }] },
  {
    id: 'yt-banner',
    group: 'YouTube',
    label: 'YouTube channel banner',
    w: 2560,
    h: 1440,
    guides: [
      { kind: 'safe', x: 0, y: 508, w: 2560, h: 423, label: 'Desktop (max width)' },
      { kind: 'safe', x: 352, y: 508, w: 1855, h: 423, label: 'Tablet' },
      { kind: 'safe', x: 507, y: 508, w: 1546, h: 423, label: 'Safe on every device' },
    ],
    content: [507, 508, 1546, 423],
  },
  {
    id: 'og',
    group: 'Web',
    label: 'Open Graph / link preview',
    w: 1200,
    h: 630,
    guides: [
      { kind: 'safe', x: 285, y: 0, w: 630, h: 630, label: 'Square crop in some apps' },
      { kind: 'safe', x: 0, y: 15, w: 1200, h: 600, label: '2:1 crop' },
    ],
  },
  { id: 'fb-post', group: 'Facebook', label: 'Facebook post', w: 1200, h: 630, guides: [] },
  { id: 'fb-cover', group: 'Facebook', label: 'Facebook page cover', w: 1640, h: 624, guides: [{ kind: 'safe', x: 160, y: 0, w: 1320, h: 624, label: 'Visible on mobile' }] },
  { id: 'pin', group: 'Pinterest', label: 'Pinterest pin (2:3)', w: 1000, h: 1500, guides: [] },
  {
    id: 'tiktok',
    group: 'TikTok',
    label: 'TikTok video cover',
    w: 1080,
    h: 1920,
    guides: [
      { kind: 'cover', x: 0, y: 1500, w: 1080, h: 420, label: 'Caption & sound' },
      { kind: 'cover', x: 940, y: 700, w: 140, h: 800, label: 'Buttons' },
      { kind: 'safe', x: 60, y: 150, w: 860, h: 1330, label: 'Safe zone' },
    ],
    content: [60, 150, 860, 1330],
  },
  { id: 'threads', group: 'Threads', label: 'Threads post (4:5)', w: 1080, h: 1350, guides: [] },
  { id: 'twitch', group: 'Other', label: 'Twitch profile banner', w: 1200, h: 480, guides: [] },
];
export const sizeById = (id: string) => SIZES.find((s) => s.id === id) ?? SIZES[0];

/** Character limits used by the counter, thread splitter and hashtag tools. */
export interface Limit {
  id: string;
  name: string;
  limit: number;
  count: 'chars' | 'x' | 'graphemes' | 'bytes';
  note?: string;
  /** Text is cut with "more" after this many characters in feeds. */
  fold?: number;
  hashtags?: number;
}
export const LIMITS: Limit[] = [
  { id: 'x', name: 'X (Twitter) post', limit: 280, count: 'x', note: 'Links count as 23; most emoji and CJK characters count as 2.' },
  { id: 'x-premium', name: 'X Premium long post', limit: 25000, count: 'x' },
  { id: 'threads', name: 'Threads', limit: 500, count: 'chars' },
  { id: 'bluesky', name: 'Bluesky', limit: 300, count: 'graphemes' },
  { id: 'mastodon', name: 'Mastodon (default)', limit: 500, count: 'chars', note: 'Links count as 23 characters.' },
  { id: 'instagram', name: 'Instagram caption', limit: 2200, count: 'chars', fold: 125, hashtags: 30 },
  { id: 'facebook', name: 'Facebook post', limit: 63206, count: 'chars', fold: 477 },
  { id: 'linkedin', name: 'LinkedIn post', limit: 3000, count: 'chars', fold: 210 },
  { id: 'linkedin-headline', name: 'LinkedIn headline', limit: 220, count: 'chars' },
  { id: 'tiktok', name: 'TikTok caption', limit: 4000, count: 'chars' },
  { id: 'youtube-title', name: 'YouTube title', limit: 100, count: 'chars', fold: 70 },
  { id: 'youtube-desc', name: 'YouTube description', limit: 5000, count: 'chars', fold: 157 },
  { id: 'pinterest', name: 'Pinterest description', limit: 500, count: 'chars' },
  { id: 'seo-title', name: 'SEO title tag', limit: 60, count: 'chars', note: 'Google shows about 50–60 characters (≈600px).' },
  { id: 'seo-desc', name: 'Meta description', limit: 160, count: 'chars', note: 'Google shows about 150–160 characters on desktop.' },
  { id: 'og-title', name: 'Open Graph title', limit: 90, count: 'chars' },
];
