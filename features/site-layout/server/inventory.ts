import { db } from "@/shared/lib/db";
import { articleWideCovers } from "@/features/articles/db/wide-cover-schema";
import { articlesTable } from "@/features/articles/db/article-schema";
import { eq } from "drizzle-orm";
import { cache } from "react";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { getLookbooks } from "@/features/lookbook/server/lookbook-queries";
import { listDistributionLocations } from "@/features/distribution/server/distribution-queries";
import { sponsors } from "@/features/sponsors/data/sponsors";
import type { LayoutInventory } from "../lib/registry";

export const getLayoutInventory = cache(async (): Promise<LayoutInventory> => {
  const [articles, issues, locations, wideCovers] = await Promise.all([
    listPublishedArticles(),
    getLookbooks(),
    listDistributionLocations(),
    readWideCovers(),
  ]);
  return {
    articles,
    wideCovers,
    issues,
    partnerCount: sponsors.length,
    distributionCount: locations.length,
  };
});

async function readWideCovers() {
  try {
    const rows = await db
      .select({
        id: articleWideCovers.articleId,
        cover: articleWideCovers.cover,
      })
      .from(articleWideCovers)
      .innerJoin(
        articlesTable,
        eq(articlesTable.id, articleWideCovers.articleId),
      )
      .where(eq(articlesTable.status, "published"));
    return Object.fromEntries(rows.map(({ id, cover }) => [id, cover]));
  } catch (error) {
    // Existing layouts keep their normal covers during a rolling deployment.
    if ((error as { cause?: { code?: string } }).cause?.code === "42P01")
      return undefined;
    throw error;
  }
}
