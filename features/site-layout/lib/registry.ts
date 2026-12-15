import type { WideCover } from "@/features/articles/lib/cover-image-settings";
import { typographySchema } from "./typography";
import { z } from "zod";
import { pageKeySchema, pageDefinition } from "./pages";
import { approvedNavigationKeys, navigationPages } from "@/shared/config/navigation";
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
  "adPlacement",
] as const;
export type SectionType = (typeof sectionTypes)[number];
export type LayoutInventory = {
  wideCovers?: Record<string, WideCover>;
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
  adPlacement: {
    label: "Рекламное место", description: "Отдельная позиция для активной кампании.",
    component: "adPlacement", variants: ["adBreak"], repeatable: true, fields: [],
    available: () => true, prerequisite: "Активная подходящая кампания",
  },
  pageContent: {
    label: "Содержимое страницы",
    description: "Существующее содержимое и функции страницы.",
    component: "pageContent",
    variants: ["original", "reading"],
    repeatable: false,
    fields: [],
    available: () => true,
    prerequisite: "Существующая страница сайта",
  },
  hero: {
    label: "Вступление журнала",
    description: "Полноширинная иллюстрация и главный заголовок бренда.",
    component: "hero",
    variants: ["compact", "signature", "poster"],
    repeatable: false,
    fields: ["copy", "issue"],
    available: () => true,
    prerequisite: "Информация об издании; выпуск необязателен",
  },
  coverInterview: {
    label: "Главный материал",
    description:
      "Главная история в центре и подборки по сторонам; также разворот и портрет.",
    component: "coverInterview",
    variants: ["lead", "spread", "portrait", "withAd"],
    repeatable: true,
    fields: ["copy", "articles", "topic", "limit"],
    available: articlesAvailable,
    prerequisite: "Одна опубликованная статья",
  },
  featureIssue: {
    label: "Материал и выпуск",
    description: "A full-width story or a feature paired with a published edition.",
    component: "featureIssue",
    variants: ["split", "issuePair", "coverLead", "shelf", "withAd"],
    repeatable: false,
    fields: ["copy", "articles", "issue", "topic"],
    available: (i) => articlesAvailable(i) || i.issues.length > 0,
    prerequisite: "A published story or PDF edition",
  },
  latestStories: {
    label: "Последние статьи",
    description: "Асимметричная подборка статей.",
    component: "latestStories",
    variants: [
      "grid",
      "twoColumn",
      "editorial",
      "list",
      "alternating",
      "rail",
      "staggered",
      "withAd",
    ],
    repeatable: true,
    fields: ["copy", "articles", "topic", "limit"],
    available: articlesAvailable,
    prerequisite: "Одна опубликованная статья",
  },
  interviews: {
    label: "Интервью и герои",
    description: "Материалы с тегом Interview или Profile.",
    component: "interviews",
    variants: ["list", "portraits", "dialogue", "withAd"],
    repeatable: true,
    fields: ["copy", "articles", "topic", "limit"],
    available: (i) =>
      i.articles.some((a) => a.status === "published" && isInterview(a)),
    prerequisite: "Опубликованная статья с тегом Interview или Profile",
  },
  aboutMagazine: {
    label: "О журнале",
    description: "Информация об издании и редакции.",
    component: "aboutMagazine",
    variants: ["columns", "statement", "illustrated"],
    repeatable: false,
    fields: ["copy"],
    available: () => true,
    prerequisite: "Информация об издании",
  },
  advertiseCTA: {
    label: "Реклама и сотрудничество",
    description: "Связь с редакцией по вопросам рекламы и публикаций.",
    component: "advertiseCTA",
    variants: ["band", "letterSplit", "invitation"],
    repeatable: false,
    fields: ["copy"],
    available: () => true,
    prerequisite: "Контакт редакции",
  },
  events: {
    label: "События",
    description: "Доступно после подключения событий.",
    component: "events",
    variants: ["program"],
    repeatable: false,
    fields: ["copy"],
    available: () => false,
    prerequisite: "Источник событий не подключён",
  },
  partners: {
    label: "Партнёры",
    description: "Имена, логотипы и описания партнёров.",
    component: "partners",
    variants: ["logos", "partnerRows", "partnerSpotlight"],
    repeatable: false,
    fields: ["copy"],
    available: (i) => i.partnerCount > 0,
    prerequisite: "Данные партнёров",
  },
  professionalTopics: {
    label: "Профессиональные темы",
    description: "Категории с опубликованными статьями.",
    component: "professionalTopics",
    variants: ["index", "deskGallery", "deskPairs", "deskRows"],
    repeatable: false,
    fields: ["copy"],
    available: articlesAvailable,
    prerequisite: "Опубликованные статьи с категориями",
  },
  distribution: {
    label: "Распространение журнала",
    description: "Реальные адреса или заявка на распространение.",
    component: "distribution",
    variants: ["status", "printBanner", "printMinimal"],
    repeatable: false,
    fields: ["copy"],
    available: () => true,
    prerequisite: "Приём заявок на печатный журнал",
  },
};

const plainText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine(
      (s) => !/[<>\u0000-\u0008]/.test(s),
      "Используйте обычный текст без HTML.",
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
        message: "Недоступный макет раздела.",
      });
    if (s.appearance.surface === "nudeGradient" && s.type !== "hero")
      ctx.addIssue({
        code: "custom",
        path: ["appearance"],
        message: "Градиент доступен только для вступления.",
      });
    if (new Set(s.contentSource.ids).size !== s.contentSource.ids.length)
      ctx.addIssue({
        code: "custom",
        path: ["contentSource", "ids"],
        message: "Статья не должна повторяться в подборке.",
      });
    if (s.contentSource.mode === "latestByTopic" && !s.contentSource.topic)
      ctx.addIssue({
        code: "custom",
        path: ["contentSource", "topic"],
        message: "Выберите тему подборки.",
      });
  });
export type SectionConfig = z.infer<typeof sectionSchema>;
export const layoutSchema = z
  .object({
    pageKey: pageKeySchema,
    schemaVersion: z.literal(1),
    sections: z.array(sectionSchema).min(1).max(40),
    typography: typographySchema.optional(),
    headerAd: z.boolean().optional(),
    articleAdCount: z.number().int().min(0).max(2147483647).optional(),
    listingAd: z.boolean().optional(),
    automaticAds: z.boolean().optional(),
    hiddenNavigation: z.array(z.enum(approvedNavigationKeys)).max(4),
    navigationRoutes: z.array(z.string().refine(path => navigationPages.some(page => page.href === path))).max(20).optional(),
    hiddenCategoryPaths: z.array(z.string().max(500).refine(path => path.startsWith("/category/") || path.startsWith("/articles?category="))).max(300).optional(),
  })
  .strict()
  .superRefine((layout, ctx) => {
    if (
      layout.pageKey !== "home" &&
      !layout.sections.some((s) => s.type === "pageContent" && s.enabled)
    )
      ctx.addIssue({
        code: "custom",
        message: "Исходное содержимое страницы должно оставаться видимым.",
      });
    if (layout.sections.some((s) => !sectionAllowed(layout.pageKey, s.type) || (s.variant === "withAd" && layout.pageKey !== "home")))
      ctx.addIssue({
        code: "custom",
        message: "Раздел недоступен для этой страницы.",
      });
    const ids = new Set<string>(),
      orders = new Set<number>(),
      singleton = new Set<string>();
    for (const s of layout.sections) {
      if (ids.has(s.id) || orders.has(s.order))
        ctx.addIssue({
          code: "custom",
          message: "Разделы и их позиции не должны повторяться.",
        });
      if (!SECTION_REGISTRY[s.type].repeatable && singleton.has(s.type))
        ctx.addIssue({
          code: "custom",
          message: `${SECTION_REGISTRY[s.type].label}: раздел может появляться только один раз.`,
        });
      ids.add(s.id);
      orders.add(s.order);
      singleton.add(s.type);
    }
    if (!layout.sections.some((s) => s.enabled))
      ctx.addIssue({
        code: "custom",
        message: "Включите хотя бы один раздел.",
      });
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
          : ["advertiseCTA"].includes(type)
            ? "plum"
            : ["aboutMagazine", "interviews", "distribution"].includes(type)
              ? "blush"
              : "pearl",
    },
    contentSource: {
      mode: "latest",
      ids: [],
      topic: "",
      limit: type === "coverInterview" ? 5 : type === "interviews" ? 3 : 4,
    },
  };
}
export const DEFAULT_LAYOUT: SitePageLayout = {
  pageKey: "home",
  schemaVersion: 1,
  hiddenNavigation: [],
  sections: sectionTypes
    .filter((t) => t !== "events" && t !== "pageContent" && t !== "adPlacement")
    .map((type, i) => createSection(type, i))
    .sort(
      (a, b) =>
        [
          "hero",
          "aboutMagazine",
          "coverInterview",
          "latestStories",
          "professionalTopics",
          "interviews",
          "featureIssue",
          "partners",
          "distribution",
          "advertiseCTA",
        ].indexOf(a.type) -
        [
          "hero",
          "aboutMagazine",
          "coverInterview",
          "latestStories",
          "professionalTopics",
          "interviews",
          "featureIssue",
          "partners",
          "distribution",
          "advertiseCTA",
        ].indexOf(b.type),
    )
    .map((section, order) => ({ ...section, order })),
};

export function sectionName(s: SectionConfig) {
  return s.name || SECTION_REGISTRY[s.type].label;
}
export function sectionAllowed(pageKey: string, type: SectionType) {
  return pageKey === "home" ? type !== "pageContent" : type !== "hero" && (type !== "adPlacement" || ["articles","article"].includes(pageKey) || pageKey.startsWith("category:"));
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
    | "reading"
    | "alternating"
    | "rail"
    | "staggered";
};
export const LAYOUT_VARIANTS: Record<string, LayoutVariant> = {
  withAd: { label: "Подборка с рекламой внутри", composition: "grid" },
  adBreak: { label: "Отдельный рекламный блок", composition: "text" },
  poster: { label: "Типографический плакат", composition: "text" },
  coverLead: { label: "Обложка и материал", composition: "portrait" },
  shelf: { label: "Журнальная полка", composition: "two" },
  dialogue: { label: "Диалог в двух колонках", composition: "two" },
  statement: { label: "Центрированное высказывание", composition: "reading" },
  illustrated: { label: "Иллюстрированный манифест", composition: "portrait" },
  letterSplit: { label: "Письмо в две колонки", composition: "split" },
  invitation: { label: "Широкое приглашение", composition: "text" },
  partnerRows: { label: "Открытые строки партнёров", composition: "list" },
  partnerSpotlight: { label: "Главный партнёр и подборка", composition: "editorial" },
  deskPairs: { label: "Направления в две колонки", composition: "two" },
  deskRows: { label: "Иллюстрированный указатель", composition: "list" },
  printBanner: { label: "Обложки над текстом", composition: "grid" },
  printMinimal: { label: "Компактная печатная полоса", composition: "reading" },
  alternating: { label: "Чередующийся разворот", composition: "alternating" },
  rail: { label: "Горизонтальная подборка", composition: "rail" },
  staggered: { label: "Колонки со смещением", composition: "staggered" },
  compact: { label: "Иллюстрированное вступление", composition: "split" },
  signature: { label: "Текст рядом с иллюстрацией", composition: "split" },
  lead: { label: "Главная история между подборками", composition: "lead" },
  spread: { label: "Редакционный разворот", composition: "split" },
  portrait: { label: "Вертикальный материал", composition: "portrait" },
  split: { label: "Журнальная панорама", composition: "lead" },
  issuePair: { label: "Статья и выпуск", composition: "split" },
  grid: { label: "Четыре колонки", composition: "grid" },
  twoColumn: { label: "Две колонки", composition: "two" },
  editorial: { label: "Главный материал и сетка", composition: "editorial" },
  list: { label: "Список статей", composition: "list" },
  portraits: { label: "Портретная галерея", composition: "portrait" },
  columns: { label: "Философия и Folded Silk", composition: "split" },
  band: { label: "Рекламное приглашение", composition: "text" },
  program: { label: "Программа событий", composition: "list" },
  logos: { label: "Сетка логотипов", composition: "grid" },
  index: { label: "Направления во всю ширину", composition: "grid" },
  deskGallery: { label: "Четыре иллюстрированных направления", composition: "list" },
  status: { label: "Печатные выпуски на Velvet", composition: "text" },
  original: { label: "Исходная композиция страницы", composition: "text" },
  reading: { label: "Центрированная полоса", composition: "reading" },
};
