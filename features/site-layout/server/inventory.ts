import { cache } from "react";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { getLookbooks } from "@/features/lookbook/server/lookbook-queries";
import { listDistributionLocations } from "@/features/distribution/server/distribution-queries";
import { sponsors } from "@/features/sponsors/data/sponsors";
import type { LayoutInventory } from "../lib/registry";

export const getLayoutInventory = cache(async (): Promise<LayoutInventory> => {
  const [articles, issues, locations] = await Promise.all([
    listPublishedArticles(),
    getLookbooks(),
    listDistributionLocations(),
  ]);
  return {
    articles,
    issues,
    partnerCount: sponsors.length,
    distributionCount: locations.length,
  };
});
