"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ZodError } from "zod";

import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { articlesTable } from "@/features/articles/db/article-schema";
import {
  getArticleById,
  getArticleBySlug,
} from "@/features/articles/server/article-queries";
import { revalidateArticleSurfaces } from "@/features/articles/server/article-revalidation";
import { generateCoverImageVariants } from "@/features/articles/server/cover-image-generation";
import { createCoverImageData } from "@/features/articles/lib/cover-image-settings";
import type {
  Article,
  ArticleFieldErrors,
  ArticleFormState,
  ArticleInput,
} from "@/features/articles/types/article";
import {
  getArticleFieldErrors,
  getArticleInputFromFormData,
  normalizeSlug,
  validateArticleInput,
} from "@/features/articles/validation/article-validation";
import { db } from "@/shared/lib/db";

class ArticleActionError extends Error {
  constructor(
    message: string,
    readonly fieldErrors: ArticleFieldErrors = {},
  ) {
    super(message);
    this.name = "ArticleActionError";
  }
}

export async function createArticle(input: ArticleInput): Promise<Article> {
  if (!(await hasAdminSession())) redirect("/admin/login");

  const parsedInput = validateArticleInput(input);

  if (!parsedInput.success) {
    throw new ArticleActionError(
      "Please fix the highlighted fields and try again.",
      getArticleFieldErrors(parsedInput.error),
    );
  }

  const articleInput = parsedInput.data;
  const normalizedSlug = normalizeSlug(articleInput.slug);
  const existingArticle = await getArticleBySlug(normalizedSlug);

  if (existingArticle) {
    throw new ArticleActionError("That slug is already in use.", {
      slug: "This slug is already in use.",
    });
  }

  const publishedAt =
    articleInput.status === "published"
      ? (articleInput.publishedAt ?? new Date())
      : null;
  const coverImageData = articleInput.coverImage
    ? await generateCoverVariantsOrThrow(
        articleInput.coverImage,
        normalizedSlug,
        articleInput.coverImageSettings,
      )
    : null;

  try {
    const [article] = await db
      .insert(articlesTable)
      .values({
        title: articleInput.title,
        slug: normalizedSlug,
        category: articleInput.category,
        author: articleInput.author,
        description: articleInput.description ?? null,
        coverImage: articleInput.coverImage
          ? createCoverImageData(
              articleInput.coverImage,
              articleInput.coverImageAlt ?? "",
              coverImageData!,
            )
          : null,
        tags: articleInput.tags,
        status: articleInput.status,
        publishedAt,
        views: 0,
        manualViews: articleInput.manualViews ?? 0,
        viewCountMode: articleInput.viewCountMode ?? "actual",
        contentJson: articleInput.contentJson,
      })
      .returning();

    return article;
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new ArticleActionError("That slug is already in use.", {
        slug: "This slug is already in use.",
      });
    }

    throw new ArticleActionError(
      "Unable to save the article to the database. Please try again.",
    );
  }
}

export async function createArticleAction(
  _previousState: ArticleFormState,
  formData: FormData,
): Promise<ArticleFormState> {
  if (!(await hasAdminSession())) {
    redirect("/admin/login");
  }

  let article: Article;

  try {
    article = await createArticle(getArticleInputFromFormData(formData));
  } catch (error) {
    if (error instanceof ArticleActionError) {
      return {
        status: "error",
        message: error.message,
        fieldErrors: error.fieldErrors,
      };
    }

    if (error instanceof ZodError) {
      return {
        status: "error",
        message: "Please fix the highlighted fields and try again.",
        fieldErrors: getArticleFieldErrors(error),
      };
    }

    return {
      status: "error",
      message: "Unable to create the article right now. Please try again.",
      fieldErrors: {},
    };
  }

  // Creating a published article must refresh the public home, listings,
  // sitemap and feed too; previously only the admin pages were revalidated.
  revalidateArticleSurfaces(article.slug);
  revalidatePath("/admin/articles");
  revalidatePath("/admin/articles/create");
  revalidatePath(`/admin/articles/${article.id}/edit`);
  redirect(`/admin/articles/${article.id}/edit`);
}

export async function updateArticle(
  id: string,
  input: ArticleInput,
): Promise<Article> {
  if (!(await hasAdminSession())) redirect("/admin/login");

  const parsedInput = validateArticleInput(input);

  if (!parsedInput.success) {
    throw new ArticleActionError(
      "Please fix the highlighted fields and try again.",
      getArticleFieldErrors(parsedInput.error),
    );
  }

  const currentArticle = await getArticleById(id);

  if (!currentArticle) {
    throw new ArticleActionError("This article no longer exists.");
  }

  const articleInput = parsedInput.data;
  const normalizedSlug = normalizeSlug(articleInput.slug);
  const slugOwner = await getArticleBySlug(normalizedSlug);

  if (slugOwner && slugOwner.id !== id) {
    throw new ArticleActionError("That slug is already in use.", {
      slug: "This slug is already in use.",
    });
  }

  const publishedAt =
    articleInput.status === "published"
      ? (articleInput.publishedAt ?? currentArticle.publishedAt ?? new Date())
      : null;
  const coverImageData = articleInput.coverImage
    ? await generateCoverVariantsOrThrow(
        articleInput.coverImage,
        normalizedSlug,
        articleInput.coverImageSettings,
      )
    : null;

  try {
    const [article] = await db
      .update(articlesTable)
      .set({
        title: articleInput.title,
        slug: normalizedSlug,
        category: articleInput.category,
        author: articleInput.author,
        description: articleInput.description ?? null,
        coverImage: articleInput.coverImage
          ? createCoverImageData(
              articleInput.coverImage,
              articleInput.coverImageAlt ?? "",
              coverImageData!,
            )
          : null,
        tags: articleInput.tags,
        status: articleInput.status,
        publishedAt,
        contentJson: articleInput.contentJson,
        updatedAt: new Date(),
        // Never write the actual counter from an editor's stale form snapshot.
        manualViews: articleInput.manualViews,
        viewCountMode: articleInput.viewCountMode,
      })
      .where(eq(articlesTable.id, id))
      .returning();

    if (!article) {
      throw new ArticleActionError("This article no longer exists.");
    }

    return article;
  } catch (error) {
    if (error instanceof ArticleActionError) {
      throw error;
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new ArticleActionError("That slug is already in use.", {
        slug: "This slug is already in use.",
      });
    }

    throw new ArticleActionError(
      "Unable to update the article in the database. Please try again.",
    );
  }
}

export async function updateArticleAction(
  id: string,
  _previousState: ArticleFormState,
  formData: FormData,
): Promise<ArticleFormState> {
  if (!(await hasAdminSession())) {
    redirect("/admin/login");
  }

  let article: Article;
  // The slug the article had before this edit, so a slug change can also
  // refresh the old URL.
  const previousSlug = (await getArticleById(id))?.slug;

  try {
    article = await updateArticle(id, getArticleInputFromFormData(formData));
  } catch (error) {
    if (error instanceof ArticleActionError) {
      return {
        status: "error",
        message: error.message,
        fieldErrors: error.fieldErrors,
      };
    }

    if (error instanceof ZodError) {
      return {
        status: "error",
        message: "Please fix the highlighted fields and try again.",
        fieldErrors: getArticleFieldErrors(error),
      };
    }

    return {
      status: "error",
      message: "Unable to update the article right now. Please try again.",
      fieldErrors: {},
    };
  }

  revalidateArticleSurfaces(article.slug, previousSlug);
  revalidatePath("/admin");
  revalidatePath("/admin/articles");
  revalidatePath(`/admin/articles/${article.id}/edit`);
  const returnTo = formData.get("returnTo");
  const suffix =
    typeof returnTo === "string" && returnTo.startsWith("/admin/articles?")
      ? `&returnTo=${encodeURIComponent(returnTo)}`
      : "";
  redirect(`/admin/articles/${article.id}/edit?saved=1${suffix}`);
}

async function generateCoverVariantsOrThrow(
  sourceUrl: string,
  slug: string,
  settings: NonNullable<ArticleInput["coverImageSettings"]>,
) {
  try {
    return await generateCoverImageVariants({
      settings: typeof settings === "string" ? JSON.parse(settings) : settings,
      slug,
      sourceUrl,
    });
  } catch (error) {
    // The editor only ever sees the friendly message below, so without this the
    // real cause never reaches the deployment logs. A native sharp load failure
    // and a corrupt upload look identical from the browser.
    console.error("Cover variant generation failed", {
      slug,
      sourceUrl,
      error,
    });
    throw new ArticleActionError(
      "The cover crops could not be generated. Your original upload is safe; try applying the crop again.",
      {
        coverImageSettings:
          "Crop generation failed. Reopen the crop editor and try again.",
      },
    );
  }
}
