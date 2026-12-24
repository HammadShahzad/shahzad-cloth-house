// Where the long length of cloth flies at each point of the page.
// Seven points along it: x in half-widths of the screen, y in half-heights, z toward the reader, then the cloth's width.

type P7 = [number, number, number, number][];
type C = [number, number, number];
export type RibbonPose = {
  wide: P7; tall: P7; twist: number[];
  amp: number; folds: number; len: number; sheen: number; border: number; glow: number; a: C; b: C; hidden?: boolean;
};

const c = (h: string): C => [1, 3, 5].map((i) => (parseInt(h.slice(i, i + 2), 16) / 255) ** 1.15) as C;

const saffron = { a: c("#F26A1E"), b: c("#C2185B") };   // the orange of the shop's own bag, shot with rose
const royal = { a: c("#2F49C9"), b: c("#8A1E7A") };     // and its blue
const maroon = { a: c("#C2342B"), b: c("#E08A2E") };

const hero: RibbonPose = {
  wide: [[0.0, 2.9, -2.4, 0.5], [0.24, 1.85, -1.6, 0.56], [0.66, 0.86, -0.7, 0.66], [1.02, 0.18, 0.0, 0.74], [0.44, -0.36, 0.25, 0.8], [0.5, -1.5, 0.45, 0.8], [1.3, -2.6, 0.5, 0.8]],
  tall: [[-0.6, 2.9, -2.4, 0.4], [-0.1, 1.95, -1.6, 0.42], [0.95, 1.12, -0.7, 0.46], [0.9, 0.66, -0.1, 0.46], [-0.65, 0.62, 0.1, 0.44], [-2.1, 0.5, 0.2, 0.42], [-3.4, 0.2, 0.2, 0.42]],
  twist: [0.4, 0.5, 0.2, -0.5, -0.1, 0.6, 0.4],
  amp: 0.056, folds: 34, len: 9, sheen: 0.42, border: 0.06, glow: 0, ...saffron,
};
// flying through the clouds with the cloth streaming past on one side
const dive: RibbonPose = {
  ...hero,
  wide: [[0.7, 5.2, -6, 0.6], [0.95, 3.2, -4, 0.66], [1.2, 1.1, -2, 0.74], [1.14, -0.25, -0.8, 0.74], [0.62, -1.04, 0.1, 0.66], [-0.5, -1.5, 0.7, 0.6], [-1.8, -1.6, 1.0, 0.6]],
  tall: [[0.7, 5.2, -6, 0.4], [1.0, 3.4, -4, 0.44], [1.5, 1.4, -2, 0.46], [1.1, 0.95, -0.8, 0.4], [-0.1, 0.92, 0.0, 0.36], [-1.4, 1.2, 0.3, 0.34], [-2.8, 1.5, 0.5, 0.34]],
  twist: [0, 0.4, 0.7, 0.2, -0.4, -0.6, 0],
};
const away: RibbonPose = {
  ...hero, hidden: true,
  wide: [[2.6, 1.9, -2, 0.5], [1.6, 2.2, -1.2, 0.5], [0.6, 2.0, -0.6, 0.5], [-0.4, 2.1, -0.3, 0.5], [-1.2, 2.0, 0, 0.5], [-2.0, 2.2, 0.2, 0.5], [-3.0, 2.0, 0.3, 0.5]],
  tall: [[2.6, 1.9, -2, 0.4], [1.6, 2.2, -1.2, 0.4], [0.6, 2.0, -0.6, 0.4], [-0.4, 2.1, -0.3, 0.4], [-1.2, 2.0, 0, 0.4], [-2.0, 2.2, 0.2, 0.4], [-3.0, 2.0, 0.3, 0.4]],
};
const below: RibbonPose = {
  ...hero, hidden: true, ...maroon,
  wide: [[2.4, -2.2, -1, 0.7], [1.6, -2.1, -0.8, 0.7], [0.9, -2.2, -0.5, 0.7], [0.2, -2.2, -0.3, 0.7], [-0.6, -2.2, 0, 0.7], [-1.4, -2.2, 0.2, 0.7], [-2.2, -2.2, 0.3, 0.7]],
  tall: [[2.4, -2.2, -1, 0.45], [1.6, -2.1, -0.8, 0.45], [0.9, -2.2, -0.5, 0.45], [0.2, -2.2, -0.3, 0.45], [-0.6, -2.2, 0, 0.45], [-1.4, -2.2, 0.2, 0.45], [-2.2, -2.2, 0.3, 0.45]],
};
// golden hour: a low, slow drape behind the portrait
const story: RibbonPose = {
  ...hero, ...maroon, amp: 0.056, folds: 32, sheen: 0.5, len: 9,
  wide: [[-1.9, 3.0, -1.6, 0.8], [-1.6, 1.95, -1.2, 0.84], [-1.2, 0.8, -0.9, 0.86], [-0.72, -0.05, -0.8, 0.84], [-0.42, -0.8, -0.8, 0.8], [-0.3, -2.1, -1.0, 0.8], [-0.1, -3.2, -1.4, 0.8]],
  tall: [[-2.6, 2.6, -1.6, 0.5], [-1.9, 1.7, -1.4, 0.5], [-0.6, 0.95, -1.2, 0.52], [0.7, 0.62, -1.1, 0.52], [1.9, 0.66, -1.1, 0.5], [3.2, 1.1, -1.2, 0.5], [4.4, 1.6, -1.4, 0.5]],
  twist: [0.2, 0.5, 0.1, -0.3, 0.2, 0.6, 0.2],
};
const gone: RibbonPose = { ...story, hidden: true, wide: story.wide.map(([x, y, z, w]) => [x - 0.6, y + 2.4, z, w]), tall: story.tall.map(([x, y, z, w]) => [x - 0.4, y + 2.2, z, w]) };
// on a phone the words need the whole width, so the cloth lifts away sooner
const lift: RibbonPose = { ...story, tall: gone.tall };
// night: it comes home and settles over the shop
const nightAway: RibbonPose = { ...away, ...royal, sheen: 0.8, glow: 0.05 };
const home: RibbonPose = {
  ...hero, ...royal, amp: 0.062, folds: 34, sheen: 0.95, border: 0.085, glow: 0.10, len: 10,
  wide: [[3.2, 2.2, -1.8, 0.6], [2.2, 1.35, -1.2, 0.62], [0.9, 0.98, -0.8, 0.6], [-0.2, 0.76, -0.6, 0.56], [-0.95, 0.94, -0.6, 0.56], [-1.9, 0.6, -0.8, 0.54], [-2.8, 0.2, -1, 0.54]],
  tall: [[3.4, 2.0, -1.8, 0.4], [2.3, 1.3, -1.2, 0.4], [0.8, 0.92, -0.9, 0.36], [-0.3, 0.84, -0.8, 0.34], [-0.95, 0.94, -0.8, 0.34], [-1.6, 0.8, -0.9, 0.34], [-2.4, 0.5, -1, 0.34]],
  twist: [0.4, 0.2, -0.3, 0.2, 0.5, 0.1, 0],
};

/** [section, how far through its scroll] and the pose to reach there. Section names are the page's data-scene values. */
export const RIBBON_KEYS: { at: [string, number]; pose: RibbonPose }[] = [
  { at: ["hero", 0.0], pose: hero },
  { at: ["hero", 0.08], pose: hero },
  { at: ["hero", 0.6], pose: dive },
  { at: ["hero", 0.82], pose: dive },
  { at: ["hero", 1.0], pose: away },
  { at: ["story", -0.9], pose: below },
  { at: ["story", 0.05], pose: story },
  { at: ["story", 0.4], pose: lift },
  { at: ["story", 0.7], pose: lift },
  { at: ["story", 1.6], pose: gone },
  { at: ["visit", -0.9], pose: nightAway },
  { at: ["visit", 0.0], pose: home },
  { at: ["visit", 3.0], pose: home },
];
