import localFont from "next/font/local";

export const prata = localFont({
  src: [
    { path: "../../public/fonts/prata.ttf", weight: "400", style: "normal" },
  ],
  variable: "--font-prata",
  preload: false,
  display: "swap",
  fallback: ["Georgia"],
});

export const garamond = localFont({
  src: [
    {
      path: "../../public/fonts/eb-garamond.ttf",
      weight: "400 800",
      style: "normal",
    },
    {
      path: "../../public/fonts/eb-garamond-italic.ttf",
      weight: "400 800",
      style: "italic",
    },
  ],
  variable: "--font-garamond",
  preload: false,
  display: "swap",
  fallback: ["Georgia"],
});

export const playfair = localFont({
  src: "../../public/fonts/playfair-display.ttf",
  variable: "--font-playfair",
  weight: "400 900",
  display: "swap",
  preload: false,
});
export const lora = localFont({
  src: "../../public/fonts/lora.ttf",
  variable: "--font-lora",
  weight: "400 700",
  display: "swap",
  preload: false,
});
export const cormorant = localFont({
  src: "../../public/fonts/cormorant-garamond.ttf",
  variable: "--font-cormorant",
  weight: "300 700",
  display: "swap",
  preload: false,
});
export const inter = localFont({
  src: "../../public/fonts/inter.ttf",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  preload: false,
});

export const bricolage = localFont({
  src: "../../public/fonts/bricolagegrotesque.ttf",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
  fallback: ["sans-serif"],
  preload: true,
});

export const piazzolla = localFont({
  src: [
    { path: "../../public/fonts/piazzolla.ttf", style: "normal" },
    { path: "../../public/fonts/piazzolla-italic.ttf", style: "italic" },
  ],
  variable: "--font-piazzolla",
  weight: "100 900",
  display: "swap",
  fallback: ["Georgia"],
  preload: true,
});

export const instrument = localFont({
  src: [
    { path: "../../public/fonts/instrumentsans.ttf", style: "normal" },
    { path: "../../public/fonts/instrumentsans-italic.ttf", style: "italic" },
  ],
  variable: "--font-instrument",
  weight: "400 700",
  display: "swap",
  fallback: ["sans-serif"],
  preload: true,
});

export const unbounded = localFont({
  src: "../../public/fonts/unbounded.ttf",
  variable: "--font-unbounded",
  weight: "200 900",
  display: "swap",
  fallback: ["sans-serif"],
  preload: false,
});
