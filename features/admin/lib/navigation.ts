import {
  advertisingUrl,
  editorUrl,
} from "@/features/advertising/lib/dashboard";
export const adminSections = [
  { href: "/admin", label: "Overview", ru: "Обзор", icon: "overview" },
  { href: "/admin/articles", label: "Articles", ru: "Статьи", icon: "articles" },
  { href: "/admin/advertising", label: "Advertising", ru: "Реклама", icon: "advertising" },
  { href: "/admin/lookbook", label: "Magazine", ru: "Журнал", icon: "editions" },
  { href: "/admin/site-layout", label: "Site Layout", ru: "Макет сайта", icon: "layout" },
  { href: "/admin/subscriptions", label: "Subscriptions", ru: "Подписки", icon: "people" },
  { href: "/admin/distributors", label: "Distributors", ru: "Дистрибьюторы", icon: "map" },
  { href: "/admin/analytics", label: "Analytics", ru: "Аналитика", icon: "analytics" },
] as const;
export function sectionIsActive(path: string, href: string) {
  return path === href || (href !== "/admin" && path.startsWith(`${href}/`));
}
export type WorkspaceAction = { href: string; label: string; icon: string };
export function workspaceActions(
  section: string,
  current: string,
  ru = false,
): WorkspaceAction[] {
  const query = new URLSearchParams(current);
  const url = (base: string, patch: Record<string, string>) => {
    if (section === "advertising")
      return advertisingUrl(Object.fromEntries(query), {
        ...patch,
        page: undefined,
      });
    const next = new URLSearchParams();
    const keys =
      section === "articles"
        ? ["q", "category", "view", "sort", "status", "tab"]
        : ["q", "sort", "priority", "status", "days", "date", "slot"];
    for (const key of keys) if (query.has(key)) next.set(key, query.get(key)!);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return `${base}?${next}`;
  };
  if (section === "articles") {
    const base = {
      sort: query.get("sort") || "updated",
      view: query.get("view") || "list",
      tab: "articles",
    };
    return [
      {
        label: ru ? "Все статьи" : "All articles",
        href: url("/admin/articles", { ...base, status: "" }),
        icon: "articles",
      },
      {
        label: ru ? "Черновики" : "Drafts",
        href: url("/admin/articles", { ...base, status: "draft" }),
        icon: "draft",
      },
      {
        label: ru ? "Опубликованные" : "Published",
        href: url("/admin/articles", { ...base, status: "published" }),
        icon: "check",
      },
      {
        label: ru ? "Статистика статей" : "Article statistics",
        href: url("/admin/articles", {
          tab: "statistics",
          sort: "views",
          view: "list",
        }),
        icon: "analytics",
      },
      {
        label: ru ? "Создать статью" : "Create article",
        href: "/admin/articles/create",
        icon: "plus",
      },
    ];
  }
  if (section === "advertising")
    return [
      ...[
        ["campaigns", "Campaigns", "Кампании", "advertising"],
        ["assets", "Media Library", "Медиатека", "image"],
        ["placements", "Placements", "Размещения", "layout"],
        ["calendar", "Calendar", "Календарь", "calendar"],
        [
          "analytics",
          "Advertising statistics",
          "Статистика рекламы",
          "analytics",
        ],
      ].map(([tab, label, russian, icon]) => ({
        label: ru ? russian : label,
        href: url("/admin/advertising", { tab }),
        icon,
      })),
      {
        label: ru ? "Создать кампанию" : "Create campaign",
        href: editorUrl("new", "/admin/advertising"),
        icon: "plus",
      },
    ];
  if (section === "layout") return [
    {label: ru ? "Макет страниц" : "Page layouts", href: "/admin/site-layout?view=layout", icon: "layout"},
    {label: ru ? "Типографика" : "Typography", href: "/admin/site-layout?view=typography", icon: "type"},
    {label: ru ? "Навигация" : "Navigation", href: "/admin/site-layout?view=navigation", icon: "navigation"},
    {label: ru ? "Главная страница" : "Homepage", href: "/admin/site-layout?page=home", icon: "overview"},
    {label: ru ? "Страница статьи" : "Article page", href: "/admin/site-layout?page=article", icon: "draft"},
  ];
  if (section === "analytics") return [
    ["", "Посещаемость", "Site traffic", "analytics"],
    ["/articles", "Статьи", "Articles", "articles"],
    ["/advertising", "Реклама", "Advertising", "advertising"],
    ["/subscriptions", "Подписки", "Subscriptions", "people"],
    ["/distribution", "Распространение", "Distribution", "map"],
    ["/editions", "Выпуски", "Editions", "editions"],
  ].map(([path,russian,label,icon])=>({href:`/admin/analytics${path}?days=${[7,30,90].includes(Number(query.get("days")))?query.get("days"):30}`, label:ru?russian:label,icon}));
  return [];
}
