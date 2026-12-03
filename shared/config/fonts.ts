import localFont from "next/font/local";

export const bodoni = localFont({
  src: [
    { path: "../../public/fonts/bodoni-moda.ttf", weight: "400 900", style: "normal" },
    { path: "../../public/fonts/bodoni-moda-italic.ttf", weight: "400 900", style: "italic" },
  ],
  variable: "--font-bodoni",
  display: "swap",
  fallback: ["Georgia"],
});

export const garamond = localFont({
  src: [
    { path: "../../public/fonts/eb-garamond.ttf", weight: "400 800", style: "normal" },
    { path: "../../public/fonts/eb-garamond-italic.ttf", weight: "400 800", style: "italic" },
  ],
  variable: "--font-garamond",
  display: "swap",
  fallback: ["Georgia"],
});
