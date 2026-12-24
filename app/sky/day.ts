// The light through one day at the shop: 0 is mid-morning, 1 is closing time at night.
// app/home.css repeats the same colours for browsers that don't run the canvas.

export type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as Rgb;

type Light = {
  at: number;
  top: Rgb; mid: Rgb; low: Rgb;      // sky, from overhead to horizon
  sun: Rgb; glow: number;            // sunlight and how strongly it blooms
  shade: Rgb;                        // shadow side of the clouds
  fill: Rgb;                         // light from the sky on the cloth
  night: number;                     // stars and moon
  pos: [number, number];             // sun, x in half-widths, y in half-heights
};

const key = (at: number, top: string, mid: string, low: string, sun: string, glow: number, shade: string, fill: string, night: number, pos: [number, number]): Light => ({
  at, top: hex(top), mid: hex(mid), low: hex(low), sun: hex(sun), glow, shade: hex(shade), fill: hex(fill), night, pos,
});

export const DAY: Light[] = [
  key(0.0, "#3F93DE", "#86C4F1", "#DCEFFA", "#FFF4DC", 0.75, "#8FB4DA", "#BFDDF6", 0, [-0.55, 0.86]),
  key(0.28, "#3C97E8", "#7FC4F5", "#E3F3FC", "#FFFAEC", 0.8, "#98BCDF", "#CCE4F8", 0, [-0.1, 1.15]),
  key(0.46, "#5AA6DF", "#A8D3EC", "#F7E9CF", "#FFEFCB", 0.85, "#9DB2CE", "#CFE0EE", 0, [0.4, 0.92]),
  key(0.6, "#7FA9D2", "#F0D3AC", "#F9B877", "#FFD59A", 1.0, "#A896B4", "#E8D3C4", 0, [0.62, 0.42]),
  key(0.7, "#56558F", "#D88573", "#F6A860", "#FFB36B", 1.05, "#7A5F8E", "#C79A9C", 0.05, [0.7, -0.05]),
  key(0.79, "#1F2462", "#453C80", "#A45E78", "#E98C74", 0.45, "#3A3672", "#6E6699", 0.45, [0.72, -0.75]),
  key(0.88, "#0A1033", "#141C52", "#2C3676", "#A9B8F0", 0.0, "#1C2458", "#4A5797", 0.95, [0.6, -1.3]),
  key(1.0, "#070B26", "#0E1542", "#1D2762", "#A3B3EC", 0.0, "#161D4C", "#434F8C", 1, [0.6, -1.3]),
];

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (out: Float32Array, a: Rgb, b: Rgb, t: number) => {
  for (let i = 0; i < 3; i++) out[i] = mix(a[i], b[i], t);
};

export type Now = {
  top: Float32Array; mid: Float32Array; low: Float32Array; sun: Float32Array; shade: Float32Array; fill: Float32Array;
  glow: number; night: number; x: number; y: number;
};
export const makeNow = (): Now => ({
  top: new Float32Array(3), mid: new Float32Array(3), low: new Float32Array(3), sun: new Float32Array(3), shade: new Float32Array(3), fill: new Float32Array(3),
  glow: 0, night: 0, x: 0, y: 0,
});

/** Works out the light at a time of day, writing into `n` so the draw loop allocates nothing. */
export function lightAt(t: number, n: Now) {
  let i = 0;
  while (i < DAY.length - 2 && t > DAY[i + 1].at) i++;
  const a = DAY[i], b = DAY[i + 1];
  const k = Math.min(1, Math.max(0, (t - a.at) / (b.at - a.at)));
  mix3(n.top, a.top, b.top, k); mix3(n.mid, a.mid, b.mid, k); mix3(n.low, a.low, b.low, k);
  mix3(n.sun, a.sun, b.sun, k); mix3(n.shade, a.shade, b.shade, k); mix3(n.fill, a.fill, b.fill, k);
  n.glow = mix(a.glow, b.glow, k); n.night = mix(a.night, b.night, k);
  n.x = mix(a.pos[0], b.pos[0], k); n.y = mix(a.pos[1], b.pos[1], k);
}
