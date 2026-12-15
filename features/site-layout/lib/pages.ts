import { z } from "zod";
import { categoryConfigs } from "@/features/categories/data/categories";

/** Only real routes. Templates share one record, never one per article. */
export const PAGE_REGISTRY = [
  { key: "home", label: "Главная", path: "/", kind: "Страница" },
  ...[
    ["about", "О журнале"],
    ["contacts", "Контакты"],
    ["advertise", "Рекламодателям"],
    ["collaboration", "Сотрудничество"],
    ["subscribe", "Заявки на печатный журнал"],
    ["where-to-find", "Где найти"],
    ["current-issue", "Текущий выпуск"],
    ["lookbook", "Выпуски журнала"],
    ["archive", "Архив"],
    ["articles", "Статьи"],
    ["photovogue", "PhotoVogue"],
    ["video", "Видео"],
    ["careers", "Карьера"],
    ["privacy-policy", "Конфиденциальность"],
    ["user-agreement", "Пользовательское соглашение"],
    ["account", "Аккаунт"],
  ].map(([key, label]) => ({ key, label, path: `/${key}`, kind: "Страница" })),
  ...categoryConfigs.map((c) => ({
    key: `category:${c.slug}`,
    label: c.name,
    path: c.href,
    kind: "Категория",
  })),
  {
    key: "article",
    label: "Страница статьи",
    path: "/articles/[slug]",
    kind: "Общий шаблон",
  },
] as const;
export type PageDefinition = (typeof PAGE_REGISTRY)[number];
export const pageKeySchema = z
  .string()
  .refine(
    (key) => PAGE_REGISTRY.some((p) => p.key === key),
    "Неизвестная страница.",
  );
export function pageDefinition(key: string) {
  return PAGE_REGISTRY.find((p) => p.key === key) ?? PAGE_REGISTRY[0];
}
export function pageKeyForPath(path: string): string | undefined {
  if (/^\/articles\/[^/]+\/?$/.test(path)) return "article";
  return PAGE_REGISTRY.find((p) => p.path === (path.replace(/\/$/, "") || "/"))
    ?.key;
}

// Retain historical page keys for reading published layouts and revisions.
export const editablePages = PAGE_REGISTRY.filter(p =>
 ["home","article","articles"].includes(p.key) || p.key.startsWith("category:")
).map(p=>({...p,label:p.key==="articles"?"Статьи · все":p.kind==="Категория"?"Статьи · "+p.label:p.label}));
export const editablePageKey=pageKeySchema.refine(key=>editablePages.some(p=>p.key===key));
