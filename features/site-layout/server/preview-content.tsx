import "server-only";
import {ArticleLayoutPreview} from "../components/ArticleLayoutPreview";
import type {TiptapDocument} from "@/features/articles/types/article";
import { ShoppingPage } from "@/features/shopping/components/ShoppingPage";
import { CategoryPage } from "@/features/categories/components/CategoryPage";
import { ArticlePresentation } from "@/features/articles/components/ArticleDetailPage";
import type { LayoutInventory } from "../lib/registry";
/** Preview the existing route components; no mock pages or duplicate editorial copy. */
export async function NativePreviewContent({
  pageKey,
  inventory,
}: {
  pageKey: string;
  inventory: LayoutInventory;
}) {
  if (pageKey === "home") return null;
  if (pageKey === "article") {
    const article = inventory.articles[0];
    return article ? (
      <ArticlePresentation article={article} preview previewBody={<ArticleLayoutPreview content={article.contentJson as TiptapDocument|null}/>} />
    ) : (
      <p>No published article is available to preview this shared template.</p>
    );
  }
  if (pageKey === "category:shopping") return <ShoppingPage />;
  if (pageKey.startsWith("category:"))
    return <CategoryPage slug={pageKey.slice(9)} />;
  const props = { searchParams: Promise.resolve({}) };
  switch (pageKey) {
    case "about": {
      const { default: Page } = await import("@/app/(public)/about/page");
      return Page();
    }
    case "contacts": {
      const { default: Page } = await import("@/app/(public)/contacts/page");
      return Page();
    }
    case "advertise": {
      const { default: Page } = await import("@/app/(public)/advertise/page");
      return Page();
    }
    case "collaboration": {
      const { default: Page } = await import(
        "@/app/(public)/collaboration/page"
      );
      return Page();
    }
    case "subscribe": {
      const { default: Page } = await import("@/app/(public)/subscribe/page");
      return Page();
    }
    case "where-to-find": {
      const { default: Page } = await import(
        "@/app/(public)/where-to-find/page"
      );
      return Page(props);
    }
    case "current-issue": {
      const { default: Page } = await import(
        "@/app/(public)/current-issue/page"
      );
      return Page();
    }
    case "lookbook": {
      const { default: Page } = await import("@/app/(public)/lookbook/page");
      return Page(props);
    }
    case "archive": {
      const { default: Page } = await import("@/app/(public)/archive/page");
      return Page();
    }
    case "articles": {
      const { default: Page } = await import("@/app/(public)/articles/page");
      return Page(props);
    }
    case "photovogue": {
      const { default: Page } = await import("@/app/(public)/photovogue/page");
      return Page();
    }
    case "video": {
      const { default: Page } = await import("@/app/(public)/video/page");
      return Page();
    }
    case "careers": {
      const { default: Page } = await import("@/app/(public)/careers/page");
      return Page();
    }
    case "privacy-policy": {
      const { default: Page } = await import(
        "@/app/(public)/privacy-policy/page"
      );
      return Page();
    }
    case "user-agreement": {
      const { default: Page } = await import(
        "@/app/(public)/user-agreement/page"
      );
      return Page();
    }
    case "account": {
      const { default: Page } = await import("@/app/account/page");
      return Page();
    }
    default:
      return null;
  }
}
