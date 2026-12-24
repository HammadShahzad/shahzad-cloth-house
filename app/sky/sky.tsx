"use client";

import { useEffect, useRef } from "react";
import { bolt } from "./store";

/**
 * The moving sky, clouds and cloth behind the home page.
 *
 * The page is complete without it: the HTML and CSS paint a still sky first, and this starts once the
 * page has loaded and the browser is idle (or at the first scroll). It never runs for people who ask for
 * less motion or less data, or on devices without a working graphics chip.
 */
export function Sky() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current, root = document.documentElement;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const still = saver || matchMedia("(prefers-reduced-motion: reduce)").matches;
    let stop: (() => void) | null = null, gone = false, started = false;

    async function begin() {
      if (started || gone) return;
      started = true; off();
      const gl = canvas?.getContext("webgl2", { alpha: false, antialias: true, failIfMajorPerformanceCaveat: true });
      if (!canvas || !gl) return;
      // Asking the graphics driver anything waits for it to start, so give it a moment instead of holding up the page.
      await new Promise((r) => setTimeout(r, 120));
      if (gone) return;
      // Without a graphics chip the browser draws on the processor and the whole page would stutter: keep the still sky.
      const info = gl.getExtension("WEBGL_debug_renderer_info");
      if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))) {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return;
      }
      const { startScene } = await import("./scene");
      if (gone) return;
      stop = startScene({
        canvas, gl, bolt,
        atlas: Math.min(innerWidth, innerHeight) < 700 ? "/sky/clouds-sm.webp" : "/sky/clouds.webp",
        onReady: () => root.classList.add("sky-on"),
        onGiveUp: () => root.classList.remove("sky-on"),
      });
    }
    const idle = () => ("requestIdleCallback" in window ? requestIdleCallback(begin, { timeout: 1500 }) : setTimeout(begin, 300));
    const wake = ["scroll", "pointerdown", "touchstart", "keydown"] as const;
    const off = () => { wake.forEach((e) => removeEventListener(e, begin)); removeEventListener("load", idle); };
    if (!still) {
      wake.forEach((e) => addEventListener(e, begin, { passive: true, once: true }));
      if (document.readyState === "complete") idle(); else addEventListener("load", idle, { once: true });
    }

    /* the still-page clouds drift, and light runs along the delivery threads, only while they are on screen */
    const seen = new IntersectionObserver((list) => list.forEach((e) => e.target.toggleAttribute("data-seen", e.isIntersecting)));
    document.querySelectorAll(".puffs, .dusk, .send svg").forEach((el) => seen.observe(el));

    /* header: slides away going down, comes back going up, and turns light over the night */
    const bar = document.querySelector<HTMLElement>(".bar"), night = document.querySelector<HTMLElement>(".sky .night");
    let was = scrollY, tick = 0, dark = Infinity;
    const size = new ResizeObserver(() => { dark = night ? night.getBoundingClientRect().top + scrollY - 200 : Infinity; });
    size.observe(document.body);
    const head = () => {
      tick = 0; const y = scrollY; if (!bar) return;
      if (Math.abs(y - was) > 6) { bar.toggleAttribute("data-away", y > was && y > 120); was = y; }
      bar.toggleAttribute("data-solid", y > innerHeight * 0.3); bar.toggleAttribute("data-night", y > dark);
    };
    const onScroll = () => { tick ||= requestAnimationFrame(head); };
    addEventListener("scroll", onScroll, { passive: true }); head();

    /* tabbing along the line of cloths scrolls the page to the one in focus */
    const track = document.querySelector<HTMLElement>(".line-track");
    const onFocus = (e: FocusEvent) => {
      const li = (e.target as HTMLElement).closest("li"), box = track?.closest<HTMLElement>("section"), stage = track?.parentElement;
      if (!li || !track || !box || !stage || getComputedStyle(stage).position !== "sticky" || !(e.target as HTMLElement).matches(":focus-visible")) return;
      const p = Math.min(1, Math.max(0, (li.offsetLeft - innerWidth * 0.3) / (track.scrollWidth - innerWidth)));
      scrollTo({ top: box.getBoundingClientRect().top + scrollY + p * (box.offsetHeight - stage.offsetHeight), behavior: "instant" });
    };
    track?.addEventListener("focusin", onFocus);

    return () => { gone = true; seen.disconnect(); size.disconnect(); cancelAnimationFrame(tick); removeEventListener("scroll", onScroll); track?.removeEventListener("focusin", onFocus); off(); stop?.(); root.classList.remove("sky-on"); };
  }, []);

  return <canvas ref={ref} className="sky-canvas" aria-hidden />;
}
