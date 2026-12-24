import { lightAt, makeNow } from "./day";
import {
  BOLT_FS, BOLT_VS, CLOUD_FS, CLOUD_VS, HANG_FS, HANG_VS, RIBBON_FS, RIBBON_VS, ROPE_FS, ROPE_VS, SKY_FS, SKY_VS,
} from "./shaders";
import { RIBBON_KEYS, type RibbonPose } from "./poses";

const CAM = 3.4;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => t * t * (3 - 2 * t);
const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> };
/** Cloud shapes in public/sky/clouds.webp: x, y, w, h in the image, then width / height. */
const SHAPES = [
  [0.0, 0.0, 0.28516, 0.30929, 1.866],
  [0.28906, 0.0, 0.21094, 0.29051, 1.469],
  [0.0, 0.31522, 0.5, 0.31324, 3.23],
  [0.0, 0.63439, 0.5, 0.36364, 2.783],
];

/** What the bolt shows. The length picker on the page writes to this. */
export type BoltState = { metres: number; a: [number, number, number]; b: [number, number, number]; sheen: number; border: number };

export type SceneOptions = {
  canvas: HTMLCanvasElement;
  gl: WebGL2RenderingContext;
  atlas: string;
  bolt: BoltState;
  onReady: () => void;
  /** Called when the device can't keep up, so the page can fall back to its CSS version. */
  onGiveUp: () => void;
};

export function startScene({ canvas, gl, atlas, bolt, onReady, onGiveUp }: SceneOptions): () => void {
  /* ── programs ── */
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  const pending: { p: WebGLProgram; out: Prog }[] = [];
  function program(vs: string, fs: string): Prog {
    const p = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    const out: Prog = { p, u: {} };
    pending.push({ p, out });
    return out;
  }
  const sky = program(SKY_VS, SKY_FS), cloud = program(CLOUD_VS, CLOUD_FS), ribbon = program(RIBBON_VS, RIBBON_FS);
  const boltP = program(BOLT_VS, BOLT_FS), hang = program(HANG_VS, HANG_FS), rope = program(ROPE_VS, ROPE_FS);

  function linked() {
    // With the extension this never blocks the page while the driver compiles.
    if (parallel && !pending.every(({ p }) => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR))) return false;
    for (const { p, out } of pending) {
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) as number;
      for (let i = 0; i < n; i++) {
        const name = gl.getActiveUniform(p, i)!.name.replace(/\[0\]$/, "");
        out.u[name] = gl.getUniformLocation(p, name);
      }
    }
    return true;
  }

  /* ── geometry ── */
  function grid(nu: number, nv: number) {
    const vao = gl.createVertexArray()!; gl.bindVertexArray(vao);
    const v = new Float32Array((nu + 1) * (nv + 1) * 2); const ix = new Uint16Array(nu * nv * 6);
    let k = 0;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { v[k++] = i / nu; v[k++] = j / nv; }
    k = 0;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = i * (nv + 1) + j, b = a + nv + 1;
      ix[k++] = a; ix[k++] = b; ix[k++] = a + 1; ix[k++] = a + 1; ix[k++] = b; ix[k++] = b + 1;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { vao, n: ix.length };
  }
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const strip = grid(small ? 170 : 240, small ? 44 : 72);
  const panel = grid(44, 36);

  const full = gl.createVertexArray()!; gl.bindVertexArray(full);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const empty = gl.createVertexArray()!;

  /* ── clouds ── */
  const COUNT = small ? 20 : 30, FLOATS = 13;
  const field = Array.from({ length: COUNT }, (_, i) => {
    const r = (n: number) => { const s = Math.sin((i + 1) * n) * 43758.5453; return s - Math.floor(s); };
    const near = i % 5 === 0;
    return {
      shape: near ? 2 : [0, 3, 1, 2, 3][i % 5], x: r(12.98) * 2 - 1, alt: r(78.23), z: near ? 0.35 + r(3.7) * 0.75 : -0.6 - r(37.7) * 5.4,
      size: 0.75 + r(9.13) * 0.7, seed: r(5.31) * 6.28, flip: r(21.7) > 0.5 ? 1 : -1, rank: near ? 0.35 + r(7.7) * 0.5 : r(4.4) * 0.88, speed: 0.6 + r(8.9) * 0.8,
      x_: 0, y_: 0, w_: 0, h_: 0, a_: 0,
    };
  });
  const data = new Float32Array(COUNT * FLOATS);
  const order = field.map((_, i) => i), depth = new Float32Array(COUNT);
  const cloudVao = gl.createVertexArray()!; gl.bindVertexArray(cloudVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const cloudBuf = gl.createBuffer()!;
  let cloudAttr: [number, number, number][] = [];

  const tex = gl.createTexture()!;
  let texReady = false;
  function upload(t: WebGLTexture, src: TexImageSource, mip = false) {
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  }
  async function decoded(url: string) {
    const img = new Image(); img.decoding = "async"; img.src = url; await img.decode();
    return createImageBitmap ? createImageBitmap(img) : img;
  }
  decoded(atlas).then((b) => { if (!dead) { upload(tex, b); texReady = true; } }).catch(() => stop(true));

  /* ── the page ── */
  const sections: Record<string, { el: HTMLElement; stage: HTMLElement | null; top: number; h: number; run: number }> = {};
  for (const el of document.querySelectorAll<HTMLElement>("[data-scene]")) sections[el.dataset.scene!] = { el, stage: el.querySelector(".stage"), top: 0, h: 0, run: 0 };
  const days: { el: HTMLElement; at: number; y: number }[] = Array.from(document.querySelectorAll<HTMLElement>("[data-day]"), (el) => ({ el, at: Number(el.dataset.day), y: 0 }));

  const track = document.querySelector<HTMLElement>(".line-track");
  const stage = document.querySelector<HTMLElement>(".line-stage");
  const cloths = Array.from(document.querySelectorAll<HTMLElement>(".line-cloth"), (box) => {
    const img = box.querySelector("img")!;
    return { box, img, x: 0, y: 0, w: 0, h: 0, tex: null as WebGLTexture | null, busy: false, show: 0, swing: 0, v: 0, crop: new Float32Array([0, 0, 1, 1]) };
  });
  const tape = document.querySelector<HTMLElement>(".bolt-tape");

  let vw = 1, vh = 1, aspect = 1, shift = 0, dpr = 1, maxDpr = small ? 1.5 : 1.75, tapeX = 0, tapeW = 0, tapeY = 0;
  function measure() {
    vw = canvas.clientWidth; vh = canvas.clientHeight; aspect = vw / vh;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    const w = Math.round(vw * dpr), h = Math.round(vh * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const sy = window.scrollY;
    for (const k in sections) {
      const s = sections[k], r = s.el.getBoundingClientRect();
      s.top = r.top + sy; s.h = r.height; s.run = Math.max(0, r.height - (s.stage ? s.stage.offsetHeight : vh)); // how long its stage stays pinned
    }
    for (const d of days) d.y = d.el.getBoundingClientRect().top + sy;
    if (track && stage) {
      const s = stage.getBoundingClientRect(), t = track.getBoundingClientRect();
      for (const c of cloths) {
        const r = c.box.getBoundingClientRect();
        c.x = r.left - t.left; c.y = r.top - s.top; c.w = r.width; c.h = r.height;
      }
      shift = Math.max(0, track.scrollWidth - vw);
    }
    if (tape) {
      const st = tape.closest<HTMLElement>(".bolt-stage")!.getBoundingClientRect(), r = tape.getBoundingClientRect();
      tapeX = r.left; tapeW = r.width; tapeY = r.top - st.top;
    }
  }
  const pinned = (name: string, y: number) => { const s = sections[name]; return s ? clamp((y - s.top) / Math.max(1, s.run)) : 0; };

  /* ── loop ── */
  const now = makeNow();
  const L = new Float32Array(3), pts = new Float32Array(28), rolls = new Float32Array(7);
  const pose = { amp: 0, folds: 0, len: 1, sheen: 0, border: 0, glow: 0, a: new Float32Array(3), b: new Float32Array(3) };
  let raf = 0, dead = false, ready = false, last = 0, t = 0, y = window.scrollY, vel = 0, fly = 0, metres = 0;
  const boltA = new Float32Array(bolt.a), boltB = new Float32Array(bolt.b);
  let slow = 0, frames = 0, intro = 0;

  function blendPose(a: RibbonPose, b: RibbonPose, k: number, wide: boolean) {
    const pa = wide ? a.wide : a.tall, pb = wide ? b.wide : b.tall;
    for (let i = 0; i < 7; i++) {
      pts[i * 4] = lerp(pa[i][0], pb[i][0], k) * aspect;
      for (let j = 1; j < 4; j++) pts[i * 4 + j] = lerp(pa[i][j], pb[i][j], k);
      rolls[i] = lerp(a.twist[i], b.twist[i], k);
    }
    pose.amp = lerp(a.amp, b.amp, k); pose.folds = lerp(a.folds, b.folds, k); pose.len = lerp(a.len, b.len, k);
    pose.sheen = lerp(a.sheen, b.sheen, k); pose.border = lerp(a.border, b.border, k); pose.glow = lerp(a.glow, b.glow, k);
    for (let i = 0; i < 3; i++) { pose.a[i] = lerp(a.a[i], b.a[i], k); pose.b[i] = lerp(a.b[i], b.b[i], k); }
  }

  function dayAt(yy: number) {
    const m = yy + vh * 0.5;
    if (!days.length || m <= days[0].y) return days[0]?.at ?? 0;
    for (let i = 0; i < days.length - 1; i++) if (m < days[i + 1].y) return lerp(days[i].at, days[i + 1].at, (m - days[i].y) / (days[i + 1].y - days[i].y));
    return days[days.length - 1].at;
  }

  function drawClouds(from: number, to: number) {
    if (!texReady || to <= from) return;
    gl.useProgram(cloud.p); gl.bindVertexArray(cloudVao);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.disable(gl.DEPTH_TEST);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(cloud.u.uTex, 0); gl.uniform1f(cloud.u.uAspect, aspect);
    const dim = 1 - 0.38 * now.night; // white text stays easy to read over the night clouds
    gl.uniform3f(cloud.u.uLit, now.sun[0] * dim, now.sun[1] * dim, now.sun[2] * dim); gl.uniform3fv(cloud.u.uShade, now.shade); gl.uniform3fv(cloud.u.uHaze, now.mid);
    gl.uniform2f(cloud.u.uCl, clamp(now.x * 0.7 + 0.5), t);
    gl.bindBuffer(gl.ARRAY_BUFFER, cloudBuf);
    for (const [loc, size, off] of cloudAttr) gl.vertexAttribPointer(loc, size, gl.FLOAT, false, FLOATS * 4, (from * FLOATS + off) * 4);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, to - from);
  }

  function silk(p: Prog) {
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.uniform3fv(p.u.uL, L); gl.uniform3fv(p.u.uSunCol, now.sun); gl.uniform3fv(p.u.uSkyCol, now.fill);
  }

  function frame(ms: number) {
    raf = requestAnimationFrame(frame);
    if (!ready) {
      try { if (!linked()) return; } catch { stop(true); return; }
      if (!texReady) return;
      gl.bindVertexArray(cloudVao); gl.bindBuffer(gl.ARRAY_BUFFER, cloudBuf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
      cloudAttr = ([["iPos", 3, 0], ["iSize", 2, 3], ["iUv", 4, 5], ["iMisc", 4, 9]] as const).map(([n, s, o]) => {
        const loc = gl.getAttribLocation(cloud.p, n); gl.enableVertexAttribArray(loc); gl.vertexAttribDivisor(loc, 1); return [loc, s, o];
      });
      measure(); ready = true; last = ms; y = window.scrollY; onReady();
    }
    const took = (ms - last) / 1000 || 0.016, dt = Math.min(0.05, took); last = ms; t += dt; intro = Math.min(1, intro + dt / 2.6);

    // Watch the first seconds and whenever frames run long; lower the resolution before giving up.
    // A frame over a second is a tab that was in the background, not a slow device.
    if (took > 0.028 && took < 1) slow += took > 0.07 ? 5 : 1; else slow = Math.max(0, slow - 0.5);
    if (++frames > 5 && slow > 24) {
      slow = 0;
      if (maxDpr > 0.8) { maxDpr = Math.max(0.75, Math.min(dpr, maxDpr) * 0.75); measure(); } else { stop(true); return; }
    }

    const target = window.scrollY, k = 1 - Math.exp(-dt * 11), prev = y;
    y += (target - y) * k; if (Math.abs(target - y) < 0.2) y = target;
    vel = lerp(vel, clamp((y - prev) / dt / vh, -4, 4), 1 - Math.exp(-dt * 8));

    const day = dayAt(y), wide = aspect > 0.95;
    lightAt(day, now);
    const px = 2 / vh;
    gl.viewport(0, 0, canvas.width, canvas.height);

    /* sky */
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(sky.p); gl.bindVertexArray(full);
    gl.uniform3fv(sky.u.uTop, now.top); gl.uniform3fv(sky.u.uMid, now.mid); gl.uniform3fv(sky.u.uLow, now.low); gl.uniform3fv(sky.u.uSunCol, now.sun);
    gl.uniform4f(sky.u.uSun, now.x * aspect, now.y, now.glow, now.night);
    gl.uniform4f(sky.u.uView, aspect, t, y / vh, 2 / canvas.height * 1.4);
    // It climbs out of the frame after the velvet suit, so it never sits behind the questions.
    const moonY = lerp(1.3, wide ? 0.66 : 0.8, ease(span(day, 0.8, 0.88))) + 0.75 * ease(span(day, 0.905, 0.93));
    gl.uniform4f(sky.u.uMoon, aspect * (wide ? 0.84 : 0.74), moonY, span(day, 0.78, 0.88), wide ? 0.1 : 0.062);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    /* light on the cloth */
    const nightL = span(day, 0.76, 0.86);
    L[0] = lerp(now.x * 0.9, 0.5, nightL); L[1] = lerp(Math.max(now.y, 0.12) * 0.9, 0.7, nightL); L[2] = 0.62;
    const ll = Math.hypot(L[0], L[1], L[2]); L[0] /= ll; L[1] /= ll; L[2] /= ll;

    /* clouds: place, sort, upload */
    const dive = pinned("hero", y), cover = coverAt(y), line = sections.line;
    const near = line ? Math.max(1 - span(y, line.top - vh * 0.9, line.top - vh * 0.2), span(day, 0.6, 0.64)) : 1; // none in front of the cloths
    fly = ease(span(dive, 0.05, 0.92)) * 7.5 + (y / vh) * 0.05;
    let n = 0;
    for (let i = 0; i < COUNT; i++) {
      const c = field[i];
      let z = c.z + fly; const lo = -6.2, hi = 2.7, range = hi - lo;
      z = lo + ((((z - lo) % range) + range) % range);
      const persp = CAM / (CAM - z), reach = 1 / persp;
      const s = SHAPES[c.shape], ww = c.size * (c.z > 0 ? 1.9 : 1.75) * (1 + Math.max(0, -z) * 0.12), hh = ww / s[4];
      const spanY = 2 * reach + hh * 1.6, spanX = 2 * aspect * reach + ww * 1.3;
      const cy = (((c.alt * spanY + (y / vh) * (0.5 + 0.35 * persp) * 1.15) % spanY) + spanY) % spanY - spanY / 2;
      const cx = ((((c.x * 0.5 + 0.5) * spanX + t * 0.022 * c.speed + (y / vh) * 0.03 * c.flip) % spanX) + spanX) % spanX - spanX / 2;
      const al = clamp((cover - c.rank) * 9) * span(z, lo, lo + 1.6) * (1 - span(z, 1.5, 2.5));
      depth[i] = al > 0.01 ? z : 1e3;
      // clouds beside the reader part to the sides as the camera flies through
      const part = z > 0.2 ? Math.sign(cx || 1) * span(z, 0.2, 2.4) * (0.4 + aspect * 0.5) * clamp(dive * 6) * (1 - span(dive, 0.96, 1)) : 0;
      c.x_ = cx + part; c.y_ = cy; c.w_ = ww; c.h_ = hh; c.a_ = z > 0.2 ? al * 0.94 * near : al;
    }
    order.sort((a, b) => depth[a] - depth[b]);
    let split = 0;
    for (const i of order) {
      if (depth[i] > 100) break;
      const c = field[i], s = SHAPES[c.shape], o = n * FLOATS, z = depth[i];
      data[o] = c.x_; data[o + 1] = c.y_; data[o + 2] = z; data[o + 3] = c.w_; data[o + 4] = c.h_;
      data[o + 5] = s[0]; data[o + 6] = s[1]; data[o + 7] = s[2]; data[o + 8] = s[3];
      data[o + 9] = c.a_; data[o + 10] = c.seed; data[o + 11] = c.flip; data[o + 12] = clamp(-z / 6.2) * 0.62;
      n++; if (z < 0.2) split = n;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, cloudBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * FLOATS);
    drawClouds(0, split);

    /* the long length of cloth */
    const keys = RIBBON_KEYS; let ki = -1, kk = 0;
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keyY(keys[i].at), b = keyY(keys[i + 1].at);
      if (y >= a && y < b) { ki = i; kk = ease(clamp((y - a) / (b - a))); break; }
    }
    if (ki < 0) { ki = keys.length - 2; kk = y >= keyY(keys[keys.length - 1].at) ? 1 : 0; if (y < keyY(keys[0].at)) { ki = 0; kk = 0; } }
    const ka = keys[ki].pose, kb = keys[ki + 1].pose;
    if (!(ka.hidden && kb.hidden) && !(ka.hidden && kk === 0) && !(kb.hidden && kk === 1)) {
      blendPose(ka, kb, kk, wide);
      gl.useProgram(ribbon.p); gl.bindVertexArray(strip.vao); silk(ribbon);
      if (intro < 1 && y < vh) { // it blows in from beyond the right edge the first time
        const e = Math.pow(1 - intro, 3);
        for (let i = 0; i < 7; i++) { pts[i * 4] += e * (1.6 + i * 0.35) * aspect; pts[i * 4 + 1] += e * (0.5 - i * 0.12); }
      }
      gl.uniform4fv(ribbon.u.uP, pts); gl.uniform1fv(ribbon.u.uR, rolls);
      gl.uniform4f(ribbon.u.uW, aspect, t, pose.amp * (1 + Math.min(0.5, Math.abs(vel) * 0.12)), pose.folds);
      gl.uniform3fv(ribbon.u.uA, pose.a); gl.uniform3fv(ribbon.u.uB, pose.b); gl.uniform3f(ribbon.u.uZari, 0.98, 0.74, 0.34);
      gl.uniform4f(ribbon.u.uLook, pose.sheen, pose.border, pose.len, pose.glow); gl.uniform1f(ribbon.u.uFade, 1);
      gl.drawElements(gl.TRIANGLES, strip.n, gl.UNSIGNED_SHORT, 0);
    }

    drawLine(dt, px);
    drawBolt(dt, px);
    drawClouds(split, n);
  }

  function coverAt(yy: number) {
    // how cloudy each part of the page is; reading sections stay clear
    const list = days; const m = yy + vh * 0.5;
    if (!list.length) return 0.8;
    let i = 0; while (i < list.length - 1 && m >= list[i + 1].y) i++;
    const a = Number(list[i].el.dataset.clouds ?? 0.5), b = Number(list[Math.min(i + 1, list.length - 1)].el.dataset.clouds ?? 0.5);
    const len = (list[i + 1]?.y ?? list[i].y + vh) - list[i].y;
    return lerp(a, b, ease(clamp((m - list[i].y - len + vh * 0.7) / (vh * 0.7))));
  }

  function keyY(at: [string, number]) {
    const s = sections[at[0]]; if (!s) return at[1] < 0 ? -1 : 1e9;
    // 0 to 1 runs through the section's own scroll; outside that, one unit is one screen
    const f = at[1], run = s.run;
    return f < 0 ? s.top + f * vh : f <= 1 ? s.top + f * run : s.top + run + (f - 1) * vh;
  }

  function drawLine(dt: number, px: number) {
    const s = sections.line; if (!s || !track || !cloths.length) return;
    if (y < s.top - vh * 1.4 || y > s.top + s.h + vh * 0.4) return;
    const p = clamp((y - s.top) / Math.max(1, s.run));
    const off = shift * p, dy = y < s.top ? s.top - y : y > s.top + s.run ? s.top + s.run - y : 0;
    track.style.transform = `translate3d(${-off}px,0,0)`;
    // the whole line blows in from the right as the section arrives
    const inn = Math.pow(1 - clamp((y - s.top + vh * 1.05) / (vh * 1.05)), 2) * vw * 0.55;
    const lineY = 1 - (cloths[0].y + dy) * px, trackX = (off - inn) * px;
    gl.useProgram(rope.p); gl.bindVertexArray(empty);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform3fv(rope.u.uSunCol, now.sun); gl.uniform1f(rope.u.uFade, 1);
    gl.uniform4f(rope.u.uRope2, trackX, 0.02, aspect, 0); gl.uniform4f(rope.u.uRope, -aspect * 1.05, aspect * 1.05, lineY + 0.012, Math.max(0.0042, px * 1.3));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 128);

    const rise = (x: number) => 0.02 * (Math.cos((x + trackX) * 2.3) * 0.5 + Math.sin((x + trackX) * 1.1) * 0.5);
    gl.useProgram(hang.p); gl.bindVertexArray(panel.vao); gl.disable(gl.BLEND);
    gl.uniform1f(hang.u.uAspect, aspect); gl.uniform1i(hang.u.uTex, 0); gl.activeTexture(gl.TEXTURE0);
    gl.uniform3fv(hang.u.uL, L); gl.uniform3fv(hang.u.uSunCol, now.sun); gl.uniform3fv(hang.u.uSkyCol, now.fill);
    let started = false;
    const pegs: number[] = [];
    for (let i = 0; i < cloths.length; i++) {
      const c = cloths[i], left = c.x - off + inn;
      if (left > vw * 1.6 || left + c.w < -vw * 0.6) continue;
      if (!c.tex && !c.busy && !started && c.img.complete && c.img.naturalWidth) { started = true; load(c); } // one upload per frame at most
      if (!c.tex) { if (c.img.loading === "lazy") c.img.loading = "eager"; }
      else c.show = Math.min(1, c.show + dt * 3);
      const aim = clamp(-vel * 0.22, -0.5, 0.5);                       // cloth trails behind the scroll, then settles
      c.v += ((aim - c.swing) * 42 - c.v * 5.2) * dt; c.swing += c.v * dt;
      if (left > vw || left + c.w < 0) continue;
      const w = c.w * px, h = c.h * px, cx = (left + c.w / 2) * px - aspect, l = rise(cx - w * 0.46), r = rise(cx + w * 0.46);
      gl.bindTexture(gl.TEXTURE_2D, c.tex ?? tex);
      gl.uniform4f(hang.u.uBox, cx, lineY, w, h); gl.uniform4f(hang.u.uAir, t, 0.85 + 0.25 * Math.sin(t * 0.37 + i), c.swing, i * 1.9);
      gl.uniform2f(hang.u.uSag, l, r); gl.uniform4fv(hang.u.uCrop, c.crop); gl.uniform2f(hang.u.uShow, 1, c.show);
      gl.drawElements(gl.TRIANGLES, panel.n, gl.UNSIGNED_SHORT, 0);
      pegs.push(cx - w * 0.455, lineY + l, cx + w * 0.455, lineY + r);
    }
    gl.useProgram(rope.p); gl.bindVertexArray(empty); gl.enable(gl.BLEND);
    gl.uniform4f(rope.u.uRope2, trackX, 0.02, aspect, 1);
    const pw = 0.0085, ph = 0.034;
    for (let i = 0; i < pegs.length; i += 2) { gl.uniform4f(rope.u.uPeg, pegs[i], pegs[i + 1] - 0.002, pw, ph); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
  }

  function load(c: (typeof cloths)[number]) {
    c.busy = true;
    createImageBitmap(c.img).then((b) => {
      if (dead) return;
      const tx = gl.createTexture()!; upload(tx, b, true); c.tex = tx;
      const want = c.w / c.h, have = b.width / b.height, pos = getComputedStyle(c.img).objectPosition.split(" ").map((v) => parseFloat(v) / 100);
      if (have > want) { const f = want / have; c.crop.set([(1 - f) * (pos[0] ?? 0.5), 0, f, 1]); } else { const f = have / want; c.crop.set([0, (1 - f) * (pos[1] ?? 0.5), 1, f]); }
      b.close();
    }).catch(() => { c.busy = false; });
  }

  function drawBolt(dt: number, px: number) {
    const s = sections.measure; if (!s || !tape) return;
    if (y < s.top - vh * 1.1 || y > s.top + s.h) return;
    const p = clamp((y - s.top + vh * 0.35) / Math.max(1, s.h - vh * 0.75));
    const dy = y < s.top ? s.top - y : y > s.top + s.run ? s.top + s.run - y : 0;
    const aim = bolt.metres * ease(span(p, 0.05, 0.5));
    metres += (aim - metres) * (1 - Math.exp(-dt * 7));
    for (let i = 0; i < 3; i++) { boltA[i] += (bolt.a[i] - boltA[i]) * (1 - Math.exp(-dt * 6)); boltB[i] += (bolt.b[i] - boltB[i]) * (1 - Math.exp(-dt * 6)); }
    const per = (tapeW / 7) * px, tilt = 0.72, width = wideBolt() ? 0.56 : 0.4;
    const x0 = tapeX * px - aspect, yy = 1 - (tapeY + dy) * px + 0.05 + (width * Math.cos(tilt)) / 2;
    gl.useProgram(boltP.p); gl.bindVertexArray(strip.vao); silk(boltP);
    gl.uniform1f(boltP.u.uAspect, aspect);
    gl.uniform4f(boltP.u.uBolt, x0, yy, width, wideBolt() ? 0.1 : 0.075);
    gl.uniform4f(boltP.u.uPull, Math.max(0.02, metres * per), metres * per + 1.6, tilt, t);
    gl.uniform3fv(boltP.u.uA, boltA); gl.uniform3fv(boltP.u.uB, boltB); gl.uniform3f(boltP.u.uZari, 0.98, 0.74, 0.34);
    gl.uniform4f(boltP.u.uLook, bolt.sheen, bolt.border, 1 / width, 0);
    const weave = cloths.find((c) => c.img.src.includes("plain-grey") || c.img.srcset.includes("plain-grey"))?.tex ?? null;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, weave); gl.uniform1i(boltP.u.uTex, 0); gl.uniform1f(boltP.u.uWeave, weave ? 0.9 : 0); gl.uniform1f(boltP.u.uFade, 1);
    gl.drawElements(gl.TRIANGLES, strip.n, gl.UNSIGNED_SHORT, 0);
  }
  const wideBolt = () => aspect > 0.95;

  /* ── lifecycle ── */
  const ro = new ResizeObserver(() => { if (ready) measure(); });
  ro.observe(document.body); ro.observe(canvas);
  const onVis = () => { cancelAnimationFrame(raf); if (!document.hidden && !dead) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const onLost = (e: Event) => { e.preventDefault(); stop(true); };
  document.addEventListener("visibilitychange", onVis);
  canvas.addEventListener("webglcontextlost", onLost);
  raf = requestAnimationFrame(frame);

  function stop(gaveUp = false) {
    if (dead) return; dead = true;
    cancelAnimationFrame(raf); ro.disconnect();
    document.removeEventListener("visibilitychange", onVis); canvas.removeEventListener("webglcontextlost", onLost);
    if (track) track.style.transform = "";
    if (gaveUp) onGiveUp();
    gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return () => stop();
}
