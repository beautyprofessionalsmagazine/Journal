"use server";
import { z } from "zod";
import { listPublishedArticles } from "@/features/articles/server/article-queries";

/** Public read: never uses the admin inventory or returns draft records. */
export async function loadMoreStories(excluded: string[]) {
  const parsed = z.array(z.uuid()).max(2000).safeParse(excluded);
  if (!parsed.success) return { error: "Please refresh the page and try again." } as const;
  try {
    const articles = await listPublishedArticles({ excludeIds: parsed.data, limit: 7 });
    return { articles: articles.slice(0, 6), hasMore: articles.length > 6 } as const;
  } catch {
    return { error: "Stories could not be loaded. Please try again." } as const;
  }
}
