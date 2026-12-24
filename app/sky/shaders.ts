// GLSL for the home page scene. Everything is drawn into one canvas behind the page.
// World units: the viewport is 2 units tall at z = 0 and the camera sits at z = CAM.

const HEAD = `#version 300 es
precision highp float;
const float CAM = 3.4;
`;

/* ───────── sky ───────── */

export const SKY_VS = `${HEAD}
in vec2 a; out vec2 v;
void main() { v = a; gl_Position = vec4(a, 0.0, 1.0); }`;

export const SKY_FS = `${HEAD}
in vec2 v; out vec4 o;
uniform vec3 uTop, uMid, uLow, uSunCol;
uniform vec4 uSun;   // x, y, glow, night
uniform vec4 uView;  // aspect, time, altitude, pixel size
uniform vec4 uMoon;  // x, y, amount, radius
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float stars(vec2 p, float cells, float lo) {
  vec2 q = p * cells, id = floor(q), f = fract(q) - 0.5;
  float r = hash(id);
  if (r < lo) return 0.0;
  vec2 off = (vec2(hash(id + 7.1), hash(id + 13.7)) - 0.5) * 0.7;
  float s = length(f - off) / cells;
  float tw = 0.62 + 0.38 * sin(uView.y * (0.8 + r * 2.4) + r * 60.0);
  return smoothstep(uView.w * (1.1 + 1.3 * fract(r * 37.0)), 0.0, s) * tw * (0.45 + 0.55 * fract(r * 91.0));
}
void main() {
  vec2 p = vec2(v.x * uView.x, v.y);
  float y = v.y * 0.5 + 0.5;
  vec3 c = mix(uLow, uMid, smoothstep(0.0, 0.58, y));
  c = mix(c, uTop, smoothstep(0.36, 1.06, y));
  float d = length(p - uSun.xy);
  vec3 g = uSunCol * (exp(-d * d * 7.0) * 0.42 + exp(-d * 1.7) * 0.40) * uSun.z;
  c = 1.0 - (1.0 - c) * (1.0 - min(g, 0.96));
  c = mix(c, vec3(1.0, 0.985, 0.94), exp(-pow(d / 0.085, 3.0)) * smoothstep(0.45, 0.8, uSun.z));
  if (uSun.w > 0.01) {
    vec2 s = p + vec2(uView.y * 0.002, uView.z * 0.12);
    float st = stars(s, 7.0, 0.72) + 0.6 * stars(s + 3.3, 16.0, 0.8) + 0.4 * stars(s + 9.1, 32.0, 0.8);
    c += st * uSun.w * vec3(0.92, 0.95, 1.0) * smoothstep(-1.1, 0.4, v.y);
    float R = uMoon.w, px = uView.w * 1.5;
    vec2 m = p - uMoon.xy;
    float a = length(m) - R, b = length(m - R * vec2(0.38, 0.25)) - R * 0.93;
    c += vec3(1.0, 0.95, 0.82) * smoothstep(px, -px, a) * smoothstep(-px, px * 2.0, b) * uMoon.z;
    c += vec3(0.34, 0.40, 0.66) * exp(-length(m) * 0.336 / R) * 0.42 * uMoon.z;
  }
  c += (hash(gl_FragCoord.xy) - 0.5) / 160.0; // hides banding in the gradient
  o = vec4(c, 1.0);
}`;

/* ───────── clouds: lit sprites, drawn in one instanced call ───────── */

export const CLOUD_VS = `${HEAD}
in vec2 a;             // quad corner, -0.5 to 0.5
in vec3 iPos; in vec2 iSize; in vec4 iUv; in vec4 iMisc; // misc: alpha, seed, flip, haze
uniform float uAspect;
out vec2 vUv; out vec2 vQ; flat out vec4 vRect; flat out vec4 vMisc;
void main() {
  vec3 p = iPos + vec3(a * iSize, 0.0);
  gl_Position = vec4(p.x * CAM / uAspect, p.y * CAM, 0.0, CAM - p.z);
  vQ = a + 0.5;
  vec2 q = vec2(iMisc.z > 0.0 ? vQ.x : 1.0 - vQ.x, 1.0 - vQ.y);
  vUv = iUv.xy + q * iUv.zw; vRect = iUv; vMisc = iMisc;
}`;

export const CLOUD_FS = `${HEAD}
in vec2 vUv; in vec2 vQ; flat in vec4 vRect; flat in vec4 vMisc; out vec4 o;
uniform sampler2D uTex;
uniform vec3 uLit, uShade, uHaze;
uniform vec2 uCl; // sun side (0 left, 1 right), time
void main() {
  float s = vMisc.y, t = uCl.y;
  // slow boil, so the shape never quite repeats
  vec2 w = vec2(sin(vQ.y * 9.0 + t * 0.23 + s) + 0.6 * sin(vQ.x * 17.0 - t * 0.31 + s * 2.0),
                cos(vQ.x * 8.0 - t * 0.19 + s * 3.0) + 0.6 * cos(vQ.y * 15.0 + t * 0.27 + s));
  vec2 uv = clamp(vUv + w * 0.006 * vRect.zw, vRect.xy + 0.002, vRect.xy + vRect.zw - 0.002);
  float al = texture(uTex, uv + vec2(0.5, 0.0)).r;
  vec3 l = texture(uTex, uv).rgb;
  float side = vMisc.z > 0.0 ? uCl.x : 1.0 - uCl.x;
  float sun = mix(l.r, l.g, side);
  sun = mix(sun, l.b, 0.35);                     // evens out the darkest pockets
  vec3 lit = mix(uLit, vec3(1.0), 0.5 * min(uLit.b, 1.0)), sh = uShade * (0.74 + 0.34 * l.b);
  float g = pow(clamp(sun * 1.12, 0.0, 1.0), 0.82);
  vec3 c = mix(sh, lit, g);
  c = mix(c, lit, (1.0 - al) * al * 1.1);          // light bleeding through thin edges
  c = mix(c, uHaze, vMisc.w);                    // far clouds fade into the sky
  float k = al * vMisc.x;
  o = vec4(c * k, k);
}`;

/* ───────── cloth: shared lighting for the long length and the bolt ───────── */

const silk = (weave: string) => `
in vec3 vP, vN, vT; in vec2 vUv; in float vH; out vec4 o;
uniform vec3 uA, uB, uZari, uL, uSunCol, uSkyCol;
uniform vec4 uLook;  // sheen, border width, length in widths, glow
uniform float uFade;
float h1(float p) { return fract(sin(p * 127.1) * 43758.5453); }
float n1(float p) { float i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main() {
  vec3 N = normalize(vN), V = normalize(vec3(0.0, 0.0, CAM) - vP), L = normalize(uL);
  float face = dot(N, V) < 0.0 ? -1.0 : 1.0; N *= face;
  vec3 T = normalize(vT), B = normalize(cross(N, T)), H = normalize(L + V);
  float nv = clamp(dot(N, V), 0.0, 1.0), nl = dot(N, L);
  // dhoop chaon (shot) silk: warp and weft are different colours, so the hue turns with the fold
  float turn = smoothstep(0.18, 0.98, nv * 0.72 + 0.34 * dot(N, vec3(0.55, 0.62, 0.1)) + 0.12);
  vec3 base = mix(uB, uA, turn);
  // slubs and weave
  float slub = n1(vUv.y * 210.0 + n1(vUv.x * uLook.z * 3.0) * 2.0) * 0.6 + n1(vUv.x * uLook.z * 95.0) * 0.4;
  slub = mix(0.5, slub, smoothstep(0.1, 0.6, uLook.x));   // plain cloth has an even weave, silk has slubs
  base *= 0.93 + 0.14 * slub;${weave}
  // gold zari along both selvedges
  float e = min(vUv.y, 1.0 - vUv.y), bw = uLook.y;
  float gold = 0.0;
  if (bw > 0.0) {
    float k = e / bw, aa = fwidth(k) * 1.2;
    float stripe = smoothstep(aa, -aa, abs(k - 0.12) - 0.05) + smoothstep(aa, -aa, abs(k - 0.95) - 0.045);
    vec2 q = vec2(fract(vUv.x * uLook.z / bw * 0.62) - 0.5, (k - 0.54) * 0.95);
    float dia = abs(q.x) * 1.15 + abs(q.y) * 1.5;
    float ring = smoothstep(aa * 1.6, -aa * 1.6, abs(dia - 0.36) - 0.075) + smoothstep(aa * 1.6, -aa * 1.6, dia - 0.13);
    gold = clamp(stripe + ring * step(k, 1.0), 0.0, 1.0);
  }
  float ao = mix(0.62, 1.0, smoothstep(-0.8, 0.3, vH * face));
  float wrap = clamp((nl + 0.42) / 1.42, 0.0, 1.0);
  float thru = clamp(-nl, 0.0, 1.0) * 0.55 + pow(clamp(dot(-L, V), 0.0, 1.0), 3.0) * 0.5; // sun through one layer
  vec3 light = uSkyCol * (0.50 + 0.20 * N.y) + uSunCol * wrap * 0.84;
  float ht = dot(H, T), hb = dot(H, B), hn = max(dot(H, N), 0.05);
  float sp = 0.75 * exp(-2.0 * (ht * ht / 0.5 + hb * hb / 0.055) / (1.0 + hn)) + 0.45 * exp(-2.0 * (ht * ht / 0.09 + hb * hb / 0.45) / (1.0 + hn));
  sp *= clamp(nl * 1.6 + 0.35, 0.0, 1.0);
  float rim = pow(1.0 - nv, 3.0);
  vec3 c = base * light * ao;
  c += base * uSunCol * thru * 0.62;
  c += mix(base, uSunCol, 0.42) * sp * uLook.x * (0.7 + 0.6 * slub) * ao;
  c += (uSkyCol * 0.5 + base * 0.5) * rim * 0.28;
  vec3 g = uZari * (light * 0.72 * ao + uSunCol * (sp * 1.5 + 0.16 * n1(vUv.x * uLook.z * 240.0)));
  c = mix(c, g, gold * 0.92);
  c += base * uLook.w;
  c = c / (1.0 + max(max(c.r, max(c.g, c.b)) - 0.92, 0.0)); // soft shoulder instead of clipping
  o = vec4(c * uFade, uFade);
}`;

/** The long length: a strip bent along a smooth curve through seven control points. */
export const RIBBON_VS = `${HEAD}
in vec2 a;              // along the length 0-1, across the width 0-1
uniform vec4 uP[7];     // xyz and width
uniform float uR[7];    // twist
uniform vec4 uW;        // aspect, time, fold depth, folds across
out vec3 vP, vN, vT; out vec2 vUv; out float vH;
void curve(float u, out vec4 q, out vec3 d, out float r) {
  float s = clamp(u, 0.0, 1.0) * 4.0; int i = int(min(floor(s), 3.0)); float t = s - float(i), t2 = t * t, t3 = t2 * t;
  vec4 b = vec4(1.0 - 3.0 * t + 3.0 * t2 - t3, 4.0 - 6.0 * t2 + 3.0 * t3, 1.0 + 3.0 * t + 3.0 * t2 - 3.0 * t3, t3) / 6.0;
  vec4 e = vec4(-1.0 + 2.0 * t - t2, -4.0 * t + 3.0 * t2, 1.0 + 2.0 * t - 3.0 * t2, t2) * 0.5;
  q = uP[i] * b.x + uP[i + 1] * b.y + uP[i + 2] * b.z + uP[i + 3] * b.w;
  d = uP[i].xyz * e.x + uP[i + 1].xyz * e.y + uP[i + 2].xyz * e.z + uP[i + 3].xyz * e.w;
  r = uR[i] * b.x + uR[i + 1] * b.y + uR[i + 2] * b.z + uR[i + 3] * b.w;
}
vec3 surf(vec2 uv, out float h) {
  vec4 q; vec3 d; float r; curve(uv.x, q, d, r);
  vec3 T = normalize(d), S0 = normalize(cross(vec3(0.0, 0.0, 1.0), T)), N0 = cross(T, S0);
  vec3 S = cos(r) * S0 + sin(r) * N0, N = cross(T, S);
  float u = uv.x, v = uv.y - 0.5, t = uW.y, w = q.w;
  // folds gather, slide across the width and die away along the length
  float ph = v * uW.w * (1.0 + 0.22 * sin(u * 4.0 + 0.7)) + 1.6 * sin(v * 5.0 + u * 3.0 + t * 0.12) + 2.6 * sin(u * 3.4 + t * 0.26) + 1.1 * sin(u * 8.3 - t * 0.41);
  float ph2 = v * uW.w * 2.35 - u * 13.0 + 1.9 * sin(u * 6.1 + v * 2.0 - t * 0.37) - t * 0.5;
  float ph3 = v * uW.w * 4.6 + u * 21.0 + 2.2 * sin(u * 9.7 + t * 0.3 + v * 4.0);
  float m1 = 0.56 + 0.44 * sin(u * 7.3 + v * 6.5 - t * 0.2 + 1.5 * sin(u * 3.0)), m2 = 0.5 + 0.5 * sin(u * 5.1 - v * 4.3 + t * 0.27 + 1.3), m3 = 0.5 + 0.5 * sin(u * 12.0 + v * 6.0 - t * 0.33);
  h = sin(ph) * 0.62 * m1 + sin(ph2) * 0.27 * m2 + sin(ph3) * 0.09 * m3;
  float amp = uW.z * w * (0.8 + 1.1 * v * v);
  float swell = sin(u * 8.5 - t * 0.85 + v * 1.9) * 0.6 + sin(u * 15.0 - t * 1.25 - v * 3.0) * 0.28 + sin(u * 27.0 - t * 1.7 + v * 5.0) * 0.07;
  float tuck = cos(ph) * m1 * 0.62 + cos(ph2) * m2 * 0.16;   // cloth is drawn in where it folds, which sharpens the ridges
  return q.xyz + S * (v * w - tuck * amp) + N * (h * amp + swell * uW.z * w * 1.1);
}
void main() {
  float h, k; vec3 p = surf(a, h);
  vec3 pu = surf(a + vec2(0.004, 0.0), k) - surf(a - vec2(0.004, 0.0), k);
  vec3 pv = surf(a + vec2(0.0, 0.012), k) - surf(a - vec2(0.0, 0.012), k);
  vP = p; vT = pu; vN = cross(pu, pv); vUv = a; vH = h;
  gl_Position = vec4(p.x * CAM / uW.x, p.y * CAM, -p.z * 0.6, CAM - p.z);
}`;
export const RIBBON_FS = HEAD + silk("");

/** The bolt (thaan): the same cloth wound on a roll and pulled out to a length. */
export const BOLT_VS = `${HEAD}
in vec2 a;
uniform vec4 uBolt;   // roll centre x, y, cloth width, roll radius
uniform vec4 uPull;   // pulled length, total length, tilt, time
uniform float uAspect;
out vec3 vP, vN, vT; out vec2 vUv; out float vH;
vec3 place(vec3 q) { // q: along, across, above the cloth
  float c = cos(uPull.z), s = sin(uPull.z);
  return vec3(uBolt.x + q.x, uBolt.y + q.y * c + q.z * s, -q.y * s + q.z * c);
}
vec3 surf(vec2 uv, out float h) {
  // most of the mesh goes to the part that is pulled out
  float s = uv.x < 0.6 ? uv.x / 0.6 * uPull.x : uPull.x + (uv.x - 0.6) / 0.4 * (uPull.y - uPull.x);
  float w = uBolt.z, v = uv.y - 0.5, t = uPull.w, R = uBolt.w;
  float rem = s - uPull.x;
  if (rem <= 0.0) {
    float x = -rem, end = x / max(uPull.x, 0.001);
    float loose = smoothstep(0.0, 0.35, x);
    h = sin(x * 8.0 - t * 1.1 + v * 2.2) * 0.45 + sin(x * 21.0 + v * 7.0 - t * 0.7) * 0.22 + sin(v * 13.0 + x * 4.0 + 1.6 * sin(x * 5.0) + t * 0.4) * 0.30;
    float lift = h * 0.013 * loose + 0.05 * loose * end * end * sin(t * 0.8 + v * 3.0);
    return place(vec3(x, v * w * (1.0 + 0.012 * sin(x * 9.0)), lift));
  }
  float turns = rem / R, th = 0.0032, r = max(R - turns * th * 1.6, R * 0.22);
  h = 0.4;
  float an = -turns;
  return place(vec3(r * sin(an), v * w, R - r * cos(an)));
}
void main() {
  float h, k; vec3 p = surf(a, h);
  vec3 pu = surf(a + vec2(0.0012, 0.0), k) - surf(a - vec2(0.0012, 0.0), k);
  vec3 pv = surf(a + vec2(0.0, 0.012), k) - surf(a - vec2(0.0, 0.012), k);
  vP = p; vT = pu; vN = cross(pu, pv); vH = 0.1 + 0.35 * h;
  vUv = vec2(a.x < 0.6 ? a.x / 0.6 * uPull.x : uPull.x + (a.x - 0.6) / 0.4 * (uPull.y - uPull.x), a.y);
  gl_Position = vec4(p.x * CAM / uAspect, p.y * CAM, -p.z * 0.6, CAM - p.z);
}`;
/** The weave is taken from the photo of the grey suiting, so it is the shop's own cloth close up. */
export const BOLT_FS = `${HEAD}uniform sampler2D uTex; uniform float uWeave;` + silk(`
  vec3 w = texture(uTex, fract(vec2(vUv.y * 1.15, vUv.x * 0.92))).rgb;
  base *= mix(1.0, dot(w, vec3(1.0)) / 1.794, uWeave);`);

/* ───────── shop photos hung on the line as cloth ───────── */

export const HANG_VS = `${HEAD}
in vec2 a;             // 0-1 across, 0-1 down
uniform vec4 uBox;     // centre x, top y, width, height
uniform vec4 uAir;     // time, gust, sideways swing, seed
uniform vec2 uSag;     // line height at the left and right peg, relative to top
uniform float uAspect;
out vec3 vP, vN; out vec2 vUv; out float vZ;
vec3 surf(vec2 q) {
  float x = q.x - 0.5, y = q.y, t = uAir.x, s = uAir.w, w = uBox.z, h = uBox.w;
  float fr = y * (0.35 + 0.65 * y);
  float z = 0.105 * sin(x * 5.2 + t * 1.45 + s) + 0.055 * sin(x * 11.5 - t * 2.05 + y * 3.4 + s * 2.3)
          + 0.060 * sin(y * 5.4 - t * 1.9 + s * 1.7 + x * 2.0) + 0.018 * sin(x * 23.0 + y * 9.0 - t * 2.7);
  float drape = sin(x * 16.0 + s + 0.9 * sin(y * 2.2 + t * 0.5 + s)) * 0.020 + sin(x * 29.0 - s * 1.4 + 1.1 * sin(y * 3.1 - t * 0.4)) * 0.0085;
  z = z * fr * uAir.y + drape * (0.55 + 0.75 * y) + 0.012 * cos(x * 31.0 + s) * exp(-y * 3.6) + 0.07 * uAir.y * fr;
  float dip = (1.0 - 4.0 * x * x) * 0.020 * exp(-y * 3.0);
  float top = mix(uSag.x, uSag.y, q.x);
  float lean = uAir.z * fr;
  return vec3(uBox.x + x * w * (1.0 - 0.035 * fr * uAir.y) + lean * h, uBox.y + top - dip - y * h * (1.0 - 0.22 * lean * lean) , z * w * 1.35);
}
void main() {
  vec3 p = surf(a);
  vec3 dx = surf(a + vec2(0.01, 0.0)) - surf(a - vec2(0.01, 0.0));
  vec3 dy = surf(a - vec2(0.0, 0.01)) - surf(a + vec2(0.0, 0.01));
  vP = p; vN = cross(dx, dy); vUv = a; vZ = p.z / uBox.z;
  gl_Position = vec4(p.x * CAM / uAspect, p.y * CAM, -p.z * 0.6, CAM - p.z);
}`;

export const HANG_FS = `${HEAD}
in vec3 vP, vN; in vec2 vUv; in float vZ; out vec4 o;
uniform sampler2D uTex; uniform vec4 uCrop; uniform vec3 uL, uSunCol, uSkyCol; uniform vec2 uShow; // alpha, texture ready
void main() {
  vec3 N = normalize(vN); if (N.z < 0.0) N = -N;
  vec3 L = normalize(uL), V = normalize(vec3(0.0, 0.0, CAM) - vP), H = normalize(L + V);
  vec3 tex = mix(vec3(0.90, 0.93, 0.97), texture(uTex, uCrop.xy + vUv * uCrop.zw).rgb, uShow.y);
  float nl = dot(N, L);
  float k = 0.92 + 0.74 * (nl - L.z) + 0.30 * vZ;           // photo stays true where the cloth is flat
  vec3 c = tex * mix(vec3(1.0), uSunCol, 0.3) * (1.13 - 0.11 * dot(tex, vec3(0.333)));
  vec3 dark = c * c * 0.62 + c * uSkyCol * 0.22;            // folds deepen in the cloth's own colour
  c = mix(dark, c, smoothstep(0.30, 0.98, k)) * (1.0 + 0.55 * clamp(k - 1.0, 0.0, 0.5));
  c += uSunCol * pow(max(dot(N, H), 0.0), 22.0) * 0.08;
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y) * 1.25);
  c *= 1.0 - 0.16 * smoothstep(0.0165, 0.0135, edge) + 0.12 * smoothstep(0.004, 0.0, edge);  // turned hem
  o = vec4(c * uShow.x, uShow.x);
}`;

/* ───────── the line itself and its pegs ───────── */

export const ROPE_VS = `${HEAD}
uniform vec4 uRope;   // left x, right x, y, half thickness
uniform vec4 uRope2;  // track offset, sag, aspect, mode (0 rope, 1 peg)
uniform vec4 uPeg;    // x, y, w, h
out vec2 vQ;
float line(float x) { return uRope2.y * (cos((x + uRope2.x) * 2.3) * 0.5 + sin((x + uRope2.x) * 1.1) * 0.5); }
void main() {
  int i = gl_VertexID; float s = float(i & 1) * 2.0 - 1.0;
  vec3 p;
  if (uRope2.w < 0.5) {
    float f = float(i >> 1) / 63.0, x = mix(uRope.x, uRope.y, f);
    p = vec3(x, uRope.z + line(x) + s * uRope.w, 0.0); vQ = vec2(x * 40.0, s);
  } else {
    float e = float((i >> 1) & 1) * 2.0 - 1.0;
    p = vec3(uPeg.x + s * uPeg.z, uPeg.y + e * uPeg.w, 0.03); vQ = vec2(s, e);
  }
  gl_Position = vec4(p.x * CAM / uRope2.z, p.y * CAM, -p.z * 0.6 - 0.02, CAM - p.z);
}`;

export const ROPE_FS = `${HEAD}
in vec2 vQ; out vec4 o; uniform vec4 uRope2; uniform float uFade; uniform vec3 uSunCol;
void main() {
  vec3 c; float al = 1.0;
  if (uRope2.w < 0.5) {
    float tw = 0.5 + 0.5 * sin(vQ.x * 9.0 + vQ.y * 2.2);
    c = mix(vec3(0.42, 0.31, 0.20), vec3(0.86, 0.74, 0.55), (0.5 + 0.5 * vQ.y) * 0.6 + tw * 0.4);
  } else {
    float gap = smoothstep(0.10, 0.04, abs(vQ.x)) * step(vQ.y, 0.15);
    c = mix(vec3(0.72, 0.52, 0.32), vec3(0.93, 0.78, 0.56), 0.5 - 0.5 * vQ.x) * (1.0 - gap * 0.6);
    c *= 1.0 - 0.35 * smoothstep(0.14, 0.06, abs(vQ.y - 0.32));
    al = smoothstep(1.0, 0.86, max(abs(vQ.x), abs(vQ.y)));
  }
  c *= mix(vec3(1.0), uSunCol, 0.4); al *= uFade;
  o = vec4(c * al, al);
}`;
