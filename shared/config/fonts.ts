import localFont from "next/font/local";

export const prata = localFont({
  src: [
    { path: "../../public/fonts/prata.ttf", weight: "400", style: "normal" },
  ],
  variable: "--font-prata",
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
  display: "swap",
  fallback: ["Georgia"],
});
