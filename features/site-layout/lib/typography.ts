import type { CSSProperties } from "react";
import { z } from "zod";
export const fontKeys = [
  "bricolage",
  "piazzolla",
  "instrument",
  "prata",
  "garamond",
  "playfair",
  "lora",
  "cormorant",
  "inter",
] as const;
export const fontChoices = [
  { value: "bricolage", label: "Bricolage Grotesque" },
  { value: "piazzolla", label: "Piazzolla" },
  { value: "instrument", label: "Instrument Sans" },
  { value: "prata", label: "Prata" },
  { value: "garamond", label: "EB Garamond" },
  { value: "playfair", label: "Playfair Display" },
  { value: "lora", label: "Lora" },
  { value: "cormorant", label: "Cormorant Garamond" },
  { value: "inter", label: "Inter" },
];
export const typographySchema = z
  .object({
    hero: z.enum(fontKeys),
    display: z.enum(fontKeys),
    heading: z.enum(fontKeys),
    body: z.enum(fontKeys),
    info: z.enum(fontKeys),
  })
  .strict();
export type Typography = z.infer<typeof typographySchema>;
export const defaultTypography: Typography = {
  hero: "bricolage",
  display: "bricolage",
  heading: "piazzolla",
  body: "instrument",
  info: "instrument",
};
export const fontFamilies = {
  bricolage: "var(--font-bricolage), sans-serif",
  piazzolla: "var(--font-piazzolla), Georgia, serif",
  instrument: "var(--font-instrument), sans-serif",
  prata: "var(--font-prata), Georgia, serif",
  garamond: "var(--font-garamond), Georgia, serif",
  playfair: "var(--font-playfair), Georgia, serif",
  lora: "var(--font-lora), Georgia, serif",
  cormorant: "var(--font-cormorant), Georgia, serif",
  inter: "var(--font-inter), sans-serif",
};
export function typographyStyle(
  value: Typography = defaultTypography,
): CSSProperties {
  return Object.fromEntries(
    Object.entries(value).map(([role, font]) => [
      `--journal-font-${role}`,
      fontFamilies[font],
    ]),
  ) as CSSProperties;
}
