import type { Article, TiptapNode } from "../types/article";
import { isSafeArticleLink } from "./article-links";
import { SITE } from "@/shared/seo/site";
export type ContentFinding = {
  path: string;
  kind: string;
  original: string;
  proposal: string;
};
/** Read-only proposals. Never log the report: links can contain private email addresses. */
export function reviewArticle(article: Article) {
  const findings: ContentFinding[] = [];
  const suffix = new RegExp(`\\s*\\|\\s*ISSN\\s*${SITE.issn}\\s*$`, "i");
  if (suffix.test(article.author))
    findings.push({
      path: "author",
      kind: "Publication identifier in byline",
      original: article.author,
      proposal: article.author.replace(suffix, "").trim(),
    });
  function visit(node: TiptapNode, path: string) {
    if (node.type === "image" && !node.attrs?.alt)
      findings.push({
        path,
        kind: "Image purpose requires review",
        original: node.attrs?.src || "",
        proposal:
          "Keep empty alt only for a decorative or redundant image. Describe informative imagery; add a nearby text equivalent for complex figures.",
      });
    if (node.type === "image" && node.attrs?.src === article.coverImage?.src)
      findings.push({
        path,
        kind: "Repeated cover image",
        original: node.attrs?.src || "",
        proposal:
          "Review whether the body image has a distinct purpose before removing either image.",
      });
    node.marks?.forEach((mark, i) => {
      if (mark.type !== "link" || !mark.attrs?.href) return;
      const href = mark.attrs.href;
      if (!isSafeArticleLink(href)) {
        const email = href.match(/^https?:\/\/([^/\s]+@[^/\s]+\.[^/\s]+)\/?$/);
        findings.push({
          path: `${path}.marks[${i}].attrs.href`,
          kind: "Link destination",
          original: href,
          proposal: email
            ? `mailto:${email[1]}`
            : "Verify the original citation and enter its exact destination; no automatic correction proposed.",
        });
      }
    });
    node.content?.forEach((child, i) => visit(child, `${path}.content[${i}]`));
  }
  if (article.contentJson && typeof article.contentJson === "object")
    visit(article.contentJson as TiptapNode, "contentJson");
  return findings;
}
