"use client";

import { useState } from "react";
import { bolt } from "../sky/store";

type Rgb = [number, number, number];
// Lengths are the ones in /guides/how-much-cloth-for-shalwar-kameez. Change both together.
const PIECES = [
  { k: "Gents suit", m: 4.5, say: "4 to 4.5 metres", ask: "a gents shalwar kameez" },
  { k: "Gents kameez", m: 2.5, say: "2.25 to 2.5 metres", ask: "a gents kameez" },
  { k: "Gents shalwar", m: 2, say: "about 2 metres", ask: "a gents shalwar" },
  { k: "Waistcoat", m: 1.25, say: "1 to 1.25 metres", ask: "a waistcoat" },
  { k: "Ladies shirt", m: 3, say: "2.5 to 3 metres", ask: "a ladies shirt" },
  { k: "Ladies trouser", m: 2.5, say: "2 to 2.5 metres", ask: "a ladies trouser" },
  { k: "Dupatta", m: 2.5, say: "about 2.5 metres", ask: "a dupatta" },
];
const CLOTHS: { k: string; a: Rgb; b: Rgb; sheen: number; border: number }[] = [
  { k: "Wash & wear", a: [0.7, 0.4, 0.32], b: [0.47, 0.24, 0.24], sheen: 0.05, border: 0 },
  { k: "Boski", a: [0.9, 0.82, 0.62], b: [0.72, 0.58, 0.36], sheen: 0.3, border: 0 },
  { k: "Latha", a: [0.9, 0.91, 0.92], b: [0.68, 0.73, 0.82], sheen: 0.05, border: 0 },
  { k: "Raw silk", a: [0.08, 0.44, 0.34], b: [0.08, 0.2, 0.42], sheen: 0.65, border: 0.08 },
  { k: "Karandi", a: [0.36, 0.24, 0.17], b: [0.2, 0.13, 0.12], sheen: 0.04, border: 0 },
];
const show = (m: number) => `${Number(m.toFixed(2))}`;
const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(v ** 0.87 * 255)).join(" ")})`;

/** Pick a garment or drag to a length, and the thaan on the page rolls out to match. `wa` is a WhatsApp link ending in an open sentence. */
export function LengthPicker({ wa, children }: { wa: string; children: React.ReactNode }) {
  const [piece, setPiece] = useState<number | null>(0);
  const [metres, setMetres] = useState(PIECES[0].m);
  const [cloth, setCloth] = useState(0);
  const c = CLOTHS[cloth], p = piece === null ? null : PIECES[piece];

  const length = (m: number, from: number | null) => { setMetres(m); setPiece(from); bolt.metres = m; };
  const fabric = (i: number) => { setCloth(i); Object.assign(bolt, { a: CLOTHS[i].a, b: CLOTHS[i].b, sheen: CLOTHS[i].sheen, border: CLOTHS[i].border }); };
  const href = wa + encodeURIComponent(`${show(metres)} metres of ${c.k.toLowerCase()}${p ? ` for ${p.ask}` : ""}.`);

  return (
    <div className="pick" style={{ "--m": metres, "--ca": css(c.a), "--cb": css(c.b) } as React.CSSProperties}>
      <fieldset className="pick-what">
        <legend>What are you making?</legend>
        {PIECES.map((x, i) => (
          <label key={x.k}><input type="radio" name="piece" checked={piece === i} onChange={() => length(x.m, i)} /><span>{x.k}</span></label>
        ))}
      </fieldset>

      <div className="bolt">
        <div className="bolt-css" aria-hidden />
      </div>
      <div className="bolt-tape">
        <input
          type="range" min={1} max={7} step={0.25} value={metres} aria-label="Length in metres" aria-valuetext={`${show(metres)} metres`}
          onChange={(e) => length(Number(e.target.value), null)}
        />
        <ol aria-hidden>{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <li key={n}>{n}</li>)}</ol>
      </div>

      <div className="pick-out">
        <p className="pick-m" aria-live="polite"><strong>{show(metres)}</strong> metres<span>{p ? `Most tailors ask for ${p.say}.` : "Cut to exactly this. No minimum length."}</span></p>
        <fieldset className="pick-cloth">
          <legend>In which cloth?</legend>
          {CLOTHS.map((x, i) => (
            <label key={x.k}><input type="radio" name="cloth" checked={cloth === i} onChange={() => fabric(i)} /><span>{x.k}</span></label>
          ))}
        </fieldset>
        <div className="pick-go">
          <a href={href} target="_blank" rel="noopener noreferrer" className="btn btn-main">Ask the price of {show(metres)} m</a>
          {children}
        </div>
      </div>
    </div>
  );
}
