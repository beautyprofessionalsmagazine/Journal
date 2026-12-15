import { invalidAdGaps } from "./ad-gaps";
import {
  isInterview,
  SECTION_REGISTRY,
  type LayoutInventory,
  type SectionConfig,
  type SitePageLayout,
} from "./registry";
import type { Article } from "@/features/articles/types/article";

export type ResolvedSection = {
  config: SectionConfig;
  articles: Article[];
  issue: LayoutInventory["issues"][number] | null;
  available: boolean;
  warnings: string[];
};
const storyTypes = new Set([
  "coverInterview",
  "featureIssue",
  "latestStories",
  "interviews",
]);
export function resolveLayout(
  layout: SitePageLayout,
  inventory: LayoutInventory,
): ResolvedSection[] {
  const published = inventory.articles
    .filter((a) => a.status === "published")
    .toSorted(
      (a, b) =>
        (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0) ||
        a.id.localeCompare(b.id),
    );
  const configs = layout.sections.toSorted((a, b) => a.order - b.order);
  const used = new Set<string>();
  const picks = new Map<string, Article[]>();
  const candidates = (s: SectionConfig) =>
    published.filter(
      (a) =>
        (s.type !== "interviews" || isInterview(a)) &&
        (s.contentSource.mode !== "latestByTopic" ||
          [a.category, ...a.tags].some(
            (t) => t.toLowerCase() === s.contentSource.topic.toLowerCase(),
          )),
    );
  const limit = (s: SectionConfig) =>
    s.type === "featureIssue" ||
    (s.type === "coverInterview" &&
      s.variant !== "lead" &&
      s.variant !== "withAd")
      ? 1
      : s.type === "coverInterview" &&
          s.variant === "lead" &&
          s.contentSource.limit === 4
        ? 5
        : s.contentSource.limit;
  // Explicit placements reserve stories before generic fallbacks, regardless of position.
  for (const s of configs
    .filter((s) => s.enabled && storyTypes.has(s.type))
    .sort(
      (a, b) =>
        Number(b.type === "featureIssue") - Number(a.type === "featureIssue"),
    )) {
    const selected =
      s.contentSource.mode === "selected"
        ? s.contentSource.ids
            .slice(0, limit(s))
            .flatMap((id) => {
              const a = candidates(s).find((a) => a.id === id && !used.has(id));
              if (!a) return [];
              used.add(id);
              return [a];
            })
            .slice(0, limit(s))
        : [];
    picks.set(s.id, selected);
  }
  // Reserve people-led stories before the latest desk can consume them.
  const allocating = configs
    .filter((s) => s.enabled && storyTypes.has(s.type))
    .toSorted(
      (a, b) =>
        Number(b.type === "coverInterview" && b.variant === "lead") -
          Number(a.type === "coverInterview" && a.variant === "lead") ||
        Number(b.type === "interviews") - Number(a.type === "interviews") ||
        a.order - b.order,
    );
  for (const s of allocating) {
    const selected = picks.get(s.id) ?? [];
    for (const a of candidates(s)) {
      if (selected.length >= limit(s)) break;
      if (!used.has(a.id)) {
        selected.push(a);
        used.add(a.id);
      }
    }
    picks.set(s.id, selected);
  }
  const usedIssues = new Set<string>();
  return configs.map((config) => {
    const articles = picks.get(config.id) ?? [];
    let issue: LayoutInventory["issues"][number] | null =
      inventory.issues.find((i) => i.id === config.contentSource.issueId) ??
      inventory.issues[0] ??
      null;
    if (issue && config.enabled && config.type === "featureIssue") {
      if (usedIssues.has(issue.id)) issue = null;
      else usedIssues.add(issue.id);
    }
    const available =
      SECTION_REGISTRY[config.type].available(inventory) &&
      (!storyTypes.has(config.type) ||
        articles.length > 0 ||
        (config.type === "featureIssue" && Boolean(issue)));
    const warnings: string[] = [];
    if (!available)
      warnings.push(
        `Не показано: ${SECTION_REGISTRY[config.type].prerequisite}. Материал может быть размещён в другом разделе.`,
      );
    if (
      config.contentSource.mode === "selected" &&
      config.contentSource.ids.some((id) => !published.some((a) => a.id === id))
    )
      warnings.push(
        "Выбранная статья снята с публикации. При наличии будет показана другая опубликованная статья.",
      );
    if (
      config.contentSource.issueId &&
      !inventory.issues.some((i) => i.id === config.contentSource.issueId)
    )
      warnings.push(
        "Выбранный выпуск недоступен. Показан последний доступный.",
      );
    if (articles.some((a) => !a.coverImage?.src))
      warnings.push(
        "У некоторых статей нет обложки. Они будут показаны без изображения.",
      );
    return { config, articles, issue, available, warnings };
  });
}
export function publicationErrors(
  layout: SitePageLayout,
  inventory: LayoutInventory,
): string[] {
  const sections = resolveLayout(layout, inventory);
  const gaps = invalidAdGaps(
    sections
      .filter((s) => s.config.enabled && s.available)
      .map((s) => s.config),
  );
  return sections
    .filter((s) => s.config.enabled && !s.available)
    .map((s) => `${SECTION_REGISTRY[s.config.type].label}: ${s.warnings[0]}`)
    .concat(
      gaps.map(
        () =>
          "Переместите рекламу между двумя видимыми разделами, не связанными анимацией.",
      ),
    );
}
/** Bootstrapping never enables modules that cannot resolve against the current catalog. */
export function availableDefault(
  layout: SitePageLayout,
  inventory: LayoutInventory,
): SitePageLayout {
  const resolved = resolveLayout(layout, inventory);
  return {
    ...layout,
    sections: resolved.map((s) => ({
      ...s.config,
      enabled: s.config.enabled && s.available,
    })),
  };
}
