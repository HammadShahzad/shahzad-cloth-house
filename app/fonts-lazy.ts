import { Cormorant_Garamond, Manrope } from "next/font/google";

/* The same fonts as fonts.ts without the preload, for the 404 page. They download only if that page is shown. */
export const cormorant = Cormorant_Garamond({ subsets: ["latin"], display: "swap", weight: "600", style: "normal", preload: false });
export const cormorantItalic = Cormorant_Garamond({ subsets: ["latin"], display: "swap", weight: "500", style: "italic", preload: false });
export const manrope = Manrope({ subsets: ["latin"], display: "swap", preload: false });
