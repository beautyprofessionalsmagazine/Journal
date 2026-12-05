import { getCategorySettings } from "@/features/categories/server/category-settings";
import { cache } from "react";
import { getPublishedArticleFilterOptions } from "@/features/articles/server/article-queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { categoryConfigs } from "@/features/categories/data/categories";
import { configureNavigation, navigationPages, type NavigationConfiguration } from "@/shared/config/navigation";
import type {
  NavigationKey,
  PublicNavigationItem,
} from "@/shared/config/navigation";

export const getPublicNavigation = cache(
  async (hidden: NavigationKey[] = [], config?: NavigationConfiguration, catalog = false): Promise<PublicNavigationItem[]> => {
    const [options, archive, categories] = await Promise.all([
      getPublishedArticleFilterOptions(),
      getLookbookArchive(),
      getCategorySettings(),
    ]);
    const items: (PublicNavigationItem & { key: NavigationKey })[] = [];
    if (archive.lookbooks.length)
      items.push({
        key: "magazine",
        name: "Magazine",
        href: "/current-issue",
        children: [{ name: "All editions", href: "/lookbook" }],
      });
    if (options.categories.length)
      items.push({
        key: "stories",
        name: "Stories",
        href: "/articles",
        children: [
          ...categories
            .filter((c) => options.categories.includes(c.name))
            .map((c) => {
              const href =
                categoryConfigs.find((config) => config.name === c.name)
                  ?.href || `/articles?category=${encodeURIComponent(c.name)}`;
              return {
                name: c.name,
                href,
                children: c.subcategories
                  .filter((tag) => options.categoryTags[c.name]?.includes(tag))
                  .map((tag) => ({
                    name: tag,
                    href: `/articles?category=${encodeURIComponent(c.name)}&tag=${encodeURIComponent(tag)}`,
                  })),
              };
            }),
          { name: "Story archive", href: "/archive" },
        ],
      });
    items.push(
      { key: "about", name: "About", href: "/about" },
      { key: "print", name: "Printed copies", href: "/subscribe" },
    );
    const all: PublicNavigationItem[] = [...items];
    for (const page of navigationPages) {
      if (all.some(item => item.href === page.href)) continue;
      if (["/current-issue", "/lookbook"].includes(page.href) && !archive.lookbooks.length) continue;
      if (["/articles", "/archive"].includes(page.href) && !options.categories.length) continue;
      all.push(page);
    }
    return catalog ? all : configureNavigation(all, config || {hiddenNavigation:hidden});
  },
);
