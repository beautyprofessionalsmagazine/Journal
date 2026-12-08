import type { Article } from "../types/article";
export type ArticleLayoutVariant =
  "portraitInterview" | "landscapeFeature" | "textFirstExpert";
/** Existing editorial tags are authoritative. Unclassified stories remain features. */
export function getArticleLayout(
  article: Pick<Article, "tags" | "coverImage">,
): ArticleLayoutVariant {
  if (
    article.tags.some((t) =>
      /^(interview|interviews|profile|profiles|cover story)$/i.test(t),
    )
  )
    return "portraitInterview";
  if (
    !article.coverImage ||
    article.tags.some((t) =>
      /^(expert article|technique|methodology|science|professional experience)$/i.test(
        t,
      ),
    )
  )
    return "textFirstExpert";
  return "landscapeFeature";
}
