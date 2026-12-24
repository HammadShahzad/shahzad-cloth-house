import { Cormorant_Garamond, Manrope } from "next/font/google";

/*
 * Fonts for the inner pages. Each page imports this file, instead of the layout, so the home page, which has
 * its own font, doesn't download them. globals.css names the families directly.
 * Not for not-found.tsx: Next.js adds that file to every page, home included, so it uses fonts-lazy.ts.
 */

// Headings use Cormorant at one weight, upright and italic. Two files instead of a whole family.
export const cormorant = Cormorant_Garamond({ subsets: ["latin"], display: "swap", weight: "600", style: "normal" });
export const cormorantItalic = Cormorant_Garamond({ subsets: ["latin"], display: "swap", weight: "500", style: "italic", preload: false });
export const manrope = Manrope({ subsets: ["latin"], display: "swap" });
