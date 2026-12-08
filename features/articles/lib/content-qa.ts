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
      kind: "ISSN в имени автора",
      original: article.author,
      proposal: article.author.replace(suffix, "").trim(),
    });
  function visit(node: TiptapNode, path: string) {
    if (node.type === "image" && !node.attrs?.alt)
      findings.push({
        path,
        kind: "Изображение: проверьте описание",
        original: node.attrs?.src || "",
        proposal:
          "Оставьте описание пустым только для декоративного изображения. Для остальных добавьте описание; сложную схему поясните рядом.",
      });
    if (node.type === "image" && node.attrs?.src === article.coverImage?.src)
      findings.push({
        path,
        kind: "Изображение: повтор обложки",
        original: node.attrs?.src || "",
        proposal:
          "Проверьте, нужна ли копия обложки в тексте, прежде чем удалять изображение.",
      });
    node.marks?.forEach((mark, i) => {
      if (mark.type !== "link" || !mark.attrs?.href) return;
      const href = mark.attrs.href;
      if (!isSafeArticleLink(href)) {
        const email = href.match(/^https?:\/\/([^/\s]+@[^/\s]+\.[^/\s]+)\/?$/);
        findings.push({
          path: `${path}.marks[${i}].attrs.href`,
          kind: "Адрес ссылки",
          original: href,
          proposal: email
            ? `mailto:${email[1]}`
            : "Проверьте источник и укажите точный адрес. Автоматическое исправление не предлагается.",
        });
      }
    });
    node.content?.forEach((child, i) => visit(child, `${path}.content[${i}]`));
  }
  if (article.contentJson && typeof article.contentJson === "object")
    visit(article.contentJson as TiptapNode, "contentJson");
  return findings;
}
