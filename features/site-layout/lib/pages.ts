import { z } from "zod";
import { categoryConfigs } from "@/features/categories/data/categories";

/** Only real routes. Templates share one record, never one per article. */
export const PAGE_REGISTRY = [
  { key: "home", label: "Homepage", path: "/", kind: "Page" },
  ...[
    ["about", "About"],
    ["contacts", "Contacts"],
    ["advertise", "Advertise"],
    ["collaboration", "Collaboration"],
    ["subscribe", "Printed copy requests"],
    ["where-to-find", "Where to find"],
    ["current-issue", "Current issue"],
    ["lookbook", "Magazine editions"],
    ["archive", "Archive"],
    ["articles", "Stories"],
    ["photovogue", "PhotoVogue"],
    ["video", "Video"],
    ["careers", "Careers"],
    ["privacy-policy", "Privacy policy"],
    ["user-agreement", "User agreement"],
    ["account", "Account"],
  ].map(([key, label]) => ({ key, label, path: `/${key}`, kind: "Page" })),
  ...categoryConfigs.map((c) => ({
    key: `category:${c.slug}`,
    label: c.name,
    path: c.href,
    kind: "Category",
  })),
  {
    key: "article",
    label: "Article detail",
    path: "/articles/[slug]",
    kind: "Shared template",
  },
] as const;
export type PageDefinition = (typeof PAGE_REGISTRY)[number];
export const pageKeySchema = z
  .string()
  .refine(
    (key) => PAGE_REGISTRY.some((p) => p.key === key),
    "Unknown public page.",
  );
export function pageDefinition(key: string) {
  return PAGE_REGISTRY.find((p) => p.key === key) ?? PAGE_REGISTRY[0];
}
export function pageKeyForPath(path: string): string | undefined {
  if (/^\/articles\/[^/]+\/?$/.test(path)) return "article";
  return PAGE_REGISTRY.find((p) => p.path === (path.replace(/\/$/, "") || "/"))
    ?.key;
}
