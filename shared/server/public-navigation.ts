import { cache } from "react";
import { getPublishedArticleFilterOptions } from "@/features/articles/server/article-queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { categoryConfigs } from "@/features/categories/data/categories";
import type {
  NavigationKey,
  PublicNavigationItem,
} from "@/shared/config/navigation";

export const getPublicNavigation = cache(
  async (hidden: NavigationKey[] = []): Promise<PublicNavigationItem[]> => {
    const [options, archive] = await Promise.all([
      getPublishedArticleFilterOptions(),
      getLookbookArchive(),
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
          ...categoryConfigs
            .filter((c) => options.categories.includes(c.name))
            .map((c) => ({ name: c.name, href: c.href })),
          { name: "Story archive", href: "/archive" },
        ],
      });
    items.push(
      { key: "about", name: "About", href: "/about" },
      { key: "print", name: "Printed copies", href: "/subscribe" },
    );
    return items.filter((item) => !hidden.includes(item.key));
  },
);
