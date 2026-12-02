import { z } from "zod";
import { pageKeySchema, pageDefinition } from "./pages";
import { approvedNavigationKeys } from "@/shared/config/navigation";
import type { Article } from "@/features/articles/types/article";
import type { Lookbook } from "@/features/lookbook/types/lookbook";

export const sectionTypes = [
  "hero",
  "coverInterview",
  "featureIssue",
  "latestStories",
  "interviews",
  "aboutMagazine",
  "advertiseCTA",
  "events",
  "partners",
  "professionalTopics",
  "distribution",
  "pageContent",
] as const;
export type SectionType = (typeof sectionTypes)[number];
export type LayoutInventory = {
  articles: Article[];
  issues: Lookbook[];
  partnerCount: number;
  distributionCount: number;
};
export type SectionDefinition = {
  label: string;
  description: string;
  component: SectionType;
  variants: readonly string[];
  repeatable: boolean;
  fields: readonly ("copy" | "articles" | "issue" | "topic" | "limit")[];
  available: (inventory: LayoutInventory) => boolean;
  prerequisite: string;
};
const articlesAvailable = (i: LayoutInventory) =>
  i.articles.some((a) => a.status === "published");
export const isInterview = (a: Article) =>
  a.tags.some((t) =>
    /^(interview|interviews|profile|profiles|cover story)$/i.test(t),
  );
export const SECTION_REGISTRY: Record<SectionType, SectionDefinition> = {
  pageContent: {
    label: "Page content",
    description:
      "The existing page, including its editorial content and workflows.",
    component: "pageContent",
    variants: ["original", "reading"],
    repeatable: false,
    fields: [],
    available: () => true,
    prerequisite: "Existing public route",
  },
  hero: {
    label: "Magazine introduction",
    description: "Warm introduction and a real edition cover.",
    component: "hero",
    variants: ["compact", "signature"],
    repeatable: false,
    fields: ["copy", "issue"],
    available: () => true,
    prerequisite: "Publication identity; issue optional",
  },
  coverInterview: {
    label: "Editorial feature",
    description: "A lead story and supporting list, or a single feature.",
    component: "coverInterview",
    variants: ["lead", "spread", "portrait"],
    repeatable: true,
    fields: ["copy", "articles", "topic", "limit"],
    available: articlesAvailable,
    prerequisite: "One published story",
  },
  featureIssue: {
    label: "Feature and current issue",
    description: "A feature beside a real PDF edition.",
    component: "featureIssue",
    variants: ["split"],
    repeatable: false,
    fields: ["copy", "articles", "issue", "topic"],
    available: (i) => articlesAvailable(i) || i.issues.length > 0,
    prerequisite: "A published story or PDF edition",
  },
  latestStories: {
    label: "Latest stories",
    description: "An asymmetrical reading sequence.",
    component: "latestStories",
    variants: ["grid", "twoColumn", "editorial", "list"],
    repeatable: true,
    fields: ["copy", "articles", "topic", "limit"],
    available: articlesAvailable,
    prerequisite: "One published story",
  },
  interviews: {
    label: "Interviews and people",
    description: "Portrait-led stories tagged Interview or Profile.",
    component: "interviews",
    variants: ["list", "portraits"],
    repeatable: true,
    fields: ["copy", "articles", "topic", "limit"],
    available: (i) =>
      i.articles.some((a) => a.status === "published" && isInterview(a)),
    prerequisite: "A published story tagged Interview or Profile",
  },
  aboutMagazine: {
    label: "About the magazine",
    description: "Publication identity and editorial scope.",
    component: "aboutMagazine",
    variants: ["columns"],
    repeatable: false,
    fields: ["copy"],
    available: () => true,
    prerequisite: "Publication identity",
  },
  advertiseCTA: {
    label: "Advertise and get featured",
    description:
      "Contact the publication about editorial and advertising opportunities.",
    component: "advertiseCTA",
    variants: ["band"],
    repeatable: false,
    fields: ["copy"],
    available: () => true,
    prerequisite: "Verified publication contact",
  },
  events: {
    label: "Events",
    description: "Reserved for a verified event service.",
    component: "events",
    variants: ["program"],
    repeatable: false,
    fields: ["copy"],
    available: () => false,
    prerequisite: "No published event source is connected",
  },
  partners: {
    label: "Partners",
    description: "Existing partner names, logos and descriptions.",
    component: "partners",
    variants: ["logos"],
    repeatable: false,
    fields: ["copy"],
    available: (i) => i.partnerCount > 0,
    prerequisite: "Verified partner data",
  },
  professionalTopics: {
    label: "Professional topics",
    description: "Populated editorial categories.",
    component: "professionalTopics",
    variants: ["index"],
    repeatable: false,
    fields: ["copy"],
    available: articlesAvailable,
    prerequisite: "Published articles with categories",
  },
  distribution: {
    label: "Print distribution",
    description: "Real locations or an honest print-partner request.",
    component: "distribution",
    variants: ["status"],
    repeatable: false,
    fields: ["copy"],
    available: () => true,
    prerequisite: "Existing print request workflow",
  },
};

const plainText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (s) => !/[<>\u0000-\u0008]/.test(s),
      "Use plain text without HTML.",
    );
export const approvedCtaPaths = [
  "/articles",
  "/archive",
  "/current-issue",
  "/lookbook",
  "/about",
  "/contacts",
  "/advertise",
  "/subscribe",
  "/where-to-find",
] as const;
export const sectionSchema = z
  .object({
    name: plainText(80).optional(),
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/),
    type: z.enum(sectionTypes),
    enabled: z.boolean(),
    order: z.number().int().min(0).max(39),
    variant: z.string().max(30),
    copy: z
      .object({
        eyebrow: plainText(70).optional(),
        title: plainText(180).optional(),
        description: plainText(600).optional(),
        ctaLabel: plainText(60).optional(),
        ctaHref: z.enum(approvedCtaPaths).optional(),
      })
      .strict(),
    appearance: z
      .object({ surface: z.enum(["pearl", "blush", "plum", "nudeGradient"]) })
      .strict(),
    contentSource: z
      .object({
        mode: z.enum(["selected", "latestByTopic", "latest"]),
        ids: z.array(z.uuid()).max(12),
        topic: plainText(100),
        limit: z.number().int().min(1).max(12),
        issueId: z.uuid().optional(),
      })
      .strict(),
  })
  .strict()
  .superRefine((s, ctx) => {
    if (!SECTION_REGISTRY[s.type].variants.includes(s.variant))
      ctx.addIssue({
        code: "custom",
        path: ["variant"],
        message: "Unsupported section variant.",
      });
    if (s.appearance.surface === "nudeGradient" && s.type !== "hero")
      ctx.addIssue({
        code: "custom",
        path: ["appearance"],
        message: "The nude gradient is reserved for the introduction.",
      });
    if (new Set(s.contentSource.ids).size !== s.contentSource.ids.length)
      ctx.addIssue({
        code: "custom",
        path: ["contentSource", "ids"],
        message: "Article selections must be unique.",
      });
    if (s.contentSource.mode === "latestByTopic" && !s.contentSource.topic)
      ctx.addIssue({
        code: "custom",
        path: ["contentSource", "topic"],
        message: "Choose a topic for topic filtering.",
      });
  });
export type SectionConfig = z.infer<typeof sectionSchema>;
export const layoutSchema = z
  .object({
    pageKey: pageKeySchema,
    schemaVersion: z.literal(1),
    sections: z.array(sectionSchema).min(1).max(40),
    hiddenNavigation: z.array(z.enum(approvedNavigationKeys)).max(4),
  })
  .strict()
  .superRefine((layout, ctx) => {
    if (
      layout.pageKey !== "home" &&
      !layout.sections.some((s) => s.type === "pageContent" && s.enabled)
    )
      ctx.addIssue({
        code: "custom",
        message: "Keep the original page content visible.",
      });
    if (layout.sections.some((s) => !sectionAllowed(layout.pageKey, s.type)))
      ctx.addIssue({
        code: "custom",
        message: "This section is not compatible with the selected page.",
      });
    const ids = new Set<string>(),
      orders = new Set<number>(),
      singleton = new Set<string>();
    for (const s of layout.sections) {
      if (ids.has(s.id) || orders.has(s.order))
        ctx.addIssue({
          code: "custom",
          message: "Section IDs and positions must be unique.",
        });
      if (!SECTION_REGISTRY[s.type].repeatable && singleton.has(s.type))
        ctx.addIssue({
          code: "custom",
          message: `${SECTION_REGISTRY[s.type].label} may appear only once.`,
        });
      ids.add(s.id);
      orders.add(s.order);
      singleton.add(s.type);
    }
    if (!layout.sections.some((s) => s.enabled))
      ctx.addIssue({ code: "custom", message: "Enable at least one section." });
  });
export type SitePageLayout = z.infer<typeof layoutSchema>;

export function createSection(
  type: SectionType,
  order: number,
  id = `${type}-${order}`,
): SectionConfig {
  return {
    id,
    name: SECTION_REGISTRY[type].label,
    type,
    order,
    enabled: type !== "events",
    variant: SECTION_REGISTRY[type].variants[0],
    copy: {},
    appearance: {
      surface:
        type === "hero"
          ? "nudeGradient"
          : ["coverInterview", "advertiseCTA"].includes(type)
            ? "plum"
            : "pearl",
    },
    contentSource: {
      mode: "latest",
      ids: [],
      topic: "",
      limit: type === "interviews" ? 3 : 4,
    },
  };
}
export const DEFAULT_LAYOUT: SitePageLayout = {
  pageKey: "home",
  schemaVersion: 1,
  hiddenNavigation: [],
  sections: sectionTypes
    .filter((t) => t !== "events" && t !== "pageContent")
    .map((type, i) => createSection(type, i))
    .sort(
      (a, b) =>
        [
          "hero",
          "coverInterview",
          "professionalTopics",
          "latestStories",
          "interviews",
          "featureIssue",
          "aboutMagazine",
          "advertiseCTA",
          "partners",
          "distribution",
        ].indexOf(a.type) -
        [
          "hero",
          "coverInterview",
          "professionalTopics",
          "latestStories",
          "interviews",
          "featureIssue",
          "aboutMagazine",
          "advertiseCTA",
          "partners",
          "distribution",
        ].indexOf(b.type),
    )
    .map((section, order) => ({ ...section, order })),
};

export function sectionName(s: SectionConfig) {
  return s.name || SECTION_REGISTRY[s.type].label;
}
export function sectionAllowed(pageKey: string, type: SectionType) {
  return pageKey === "home" ? type !== "pageContent" : type !== "hero";
}
export function defaultLayout(pageKey = "home"): SitePageLayout {
  if (pageKey === "home") return structuredClone(DEFAULT_LAYOUT);
  pageKeySchema.parse(pageKey);
  return {
    pageKey,
    schemaVersion: 1,
    hiddenNavigation: [],
    sections: [
      {
        ...createSection("pageContent", 0, "page-content"),
        name: pageDefinition(pageKey).label,
      },
    ],
  };
}
export type LayoutVariant = {
  label: string;
  composition:
    | "split"
    | "lead"
    | "portrait"
    | "grid"
    | "two"
    | "list"
    | "editorial"
    | "text"
    | "reading";
};
export const LAYOUT_VARIANTS: Record<string, LayoutVariant> = {
  compact: { label: "Compact introduction", composition: "split" },
  signature: { label: "Signature introduction", composition: "split" },
  lead: { label: "Lead story and supporting rail", composition: "lead" },
  spread: { label: "Editorial spread", composition: "split" },
  portrait: { label: "Portrait feature", composition: "portrait" },
  split: { label: "Story and edition", composition: "split" },
  grid: { label: "Three-column grid", composition: "grid" },
  twoColumn: { label: "Two-column grid", composition: "two" },
  editorial: { label: "Featured story and grid", composition: "editorial" },
  list: { label: "Editorial list", composition: "list" },
  portraits: { label: "Portrait gallery", composition: "portrait" },
  columns: { label: "Text and publication facts", composition: "split" },
  band: { label: "Statement and action", composition: "text" },
  program: { label: "Event program", composition: "list" },
  logos: { label: "Partner logo grid", composition: "grid" },
  index: { label: "Topic index", composition: "list" },
  status: { label: "Distribution statement", composition: "text" },
  original: { label: "Original page composition", composition: "text" },
  reading: { label: "Centered reading frame", composition: "reading" },
};
