import { ArticlePresentation } from "./ArticleDetailPage";
import { ArticleCard } from "./ArticleCard";
import { PublicSiteLayout } from "@/shared/components/public/PublicSiteLayout";
import { LayoutRenderer } from "@/features/site-layout/components/LayoutRenderer";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import { getLayoutInventory } from "@/features/site-layout/server/inventory";
import type { Article } from "../types/article";
export async function ArticlePreviewContent({
  article,
  context,
}: {
  article: Article;
  context?: string;
}) {
  const inventory = await getLayoutInventory();
  // Only this authenticated preview substitutes the editor's article into published composition.
  const previewArticle = { ...article, status: "published" as const };
  const previewInventory = {
    ...inventory,
    articles: [
      previewArticle,
      ...inventory.articles.filter((a) => a.id !== article.id),
    ],
  };
  const layout = await getPublishedLayout();
  const home = {
    ...layout,
    sections: layout.sections.map((s) =>
      s.type === "coverInterview"
        ? {
            ...s,
            contentSource: {
              ...s.contentSource,
              mode: "selected" as const,
              ids: [article.id],
            },
          }
        : s,
    ),
  };
  return (
    <PublicSiteLayout previewAds={[]}>
      {context === "home" ? (
        <LayoutRenderer layout={home} inventory={previewInventory} />
      ) : context === "category" ? (
        <section className="site-container py-10">
          <h1 className="page-title mb-8">{article.category}</h1>
          <div className="grid gap-8 md:grid-cols-3">
            <ArticleCard article={previewArticle} variant="primary" />
            {inventory.articles
              .filter(
                (a) => a.category === article.category && a.id !== article.id,
              )
              .slice(0, 3)
              .map((a) => (
                <ArticleCard key={a.id} article={a} />
              ))}
          </div>
        </section>
      ) : (
        <ArticlePresentation article={article} preview />
      )}
    </PublicSiteLayout>
  );
}
