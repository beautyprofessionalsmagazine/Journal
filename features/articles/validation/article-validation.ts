import { isSafeArticleLink } from "../lib/article-links";
import { type ZodError, z } from "zod";

import { articleViewModeValues } from "@/features/articles/lib/article-views";
import { manualViewsSchema } from "@/features/articles/validation/article-view-validation";
import { getTiptapImages } from "@/features/articles/lib/article-text";
import {
  articleImageAlignValues,
  articleStatusValues,
  type ArticleImageAlign,
  type ArticleInput,
  type ArticleFieldErrors,
  type TiptapDocument,
  type TiptapMark,
  type TiptapNode,
} from "@/features/articles/types/article";
import {
  normalizeCoverImageSettings,
  type CoverImageSettings,
} from "@/features/articles/lib/cover-image-settings";

export const ALLOWED_COVER_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
] as const;

// Cover images upload directly from the browser to Vercel Blob (see the
// cover-upload route), so this cap is the real ceiling rather than Vercel's
// 4.5 MB serverless request-body limit. Enforced on the client before upload
// and re-enforced on the client upload token via `maximumSizeInBytes`.
export const MAX_COVER_IMAGE_SIZE_BYTES = 25 * 1024 * 1024;

// Inline article-body images are a deliberately narrower set than covers: the
// editorial column only ever needs photographic formats, and a tighter cap keeps
// articles that embed several images from ballooning.
export const ALLOWED_ARTICLE_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const MAX_ARTICLE_IMAGE_SIZE_BYTES = 12 * 1024 * 1024;

const IMAGE_EXTENSIONS_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const allowedTiptapNodeTypes = new Set([
  "paragraph",
  "heading",
  "bulletList",
  "orderedList",
  "listItem",
  "blockquote",
  "horizontalRule",
  "hardBreak",
  "image",
  "text",
]);
const allowedTiptapMarkTypes = new Set([
  "bold",
  "italic",
  "underline",
  "strike",
  "link",
]);

const createArticleInputSchema = z
  .object({
    viewCountMode: z.enum(articleViewModeValues).optional(),
    manualViews: manualViewsSchema.optional(),
    title: z.string().trim().min(1, "Введите заголовок."),
    slug: z
      .string()
      .trim()
      .min(1, "Укажите адрес статьи.")
      .transform(normalizeSlug)
      .refine((value) => slugPattern.test(value), {
        message: "Используйте строчные латинские буквы, цифры и дефисы.",
      }),
    category: z.string().trim().min(1, "Укажите категорию."),
    author: z.string().trim().min(1, "Укажите автора."),
    description: z
      .string()
      .trim()
      .nullish()
      .transform((value) => toNullableString(value)),
    coverImage: z
      .string()
      .trim()
      .nullish()
      .transform((value) => toNullableString(value)),
    coverImageAlt: z
      .string()
      .trim()
      .nullish()
      .transform((value) => toNullableString(value)),
    coverImageSettings: z
      .union([
        z.string(),
        z.record(z.string(), z.unknown()),
        z.null(),
        z.undefined(),
      ])
      .transform((value, context) => {
        try {
          return parseCoverImageSettings(value);
        } catch {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Не удалось обработать кадрирование. Повторите попытку.",
          });
          return z.NEVER;
        }
      }),
    tags: z
      .union([z.string(), z.array(z.string()), z.null(), z.undefined()])
      .transform((value) => parseTagsInput(value)),
    status: z.enum(articleStatusValues, {
      message: "Выберите статус статьи.",
    }),
    publishedAt: z
      .union([z.string(), z.date(), z.null(), z.undefined()])
      .optional()
      .transform((value, context) => {
        const parsed = parsePublishedAt(value);

        if (value && !parsed) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Укажите корректную дату публикации.",
          });

          return z.NEVER;
        }

        return parsed;
      }),
    contentJson: z
      .union([
        z.string(),
        z.record(z.string(), z.unknown()),
        z.null(),
        z.undefined(),
      ])
      .optional()
      .transform((value, context) => {
        try {
          return parseContentJson(value);
        } catch (error) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            message:
              error instanceof Error
                ? error.message
                : "Неверный формат содержимого.",
          });

          return z.NEVER;
        }
      }),
  })
  .superRefine((value, context) => {
    if (value.coverImage && !isValidUrl(value.coverImage)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["coverImage"],
        message: "Неверная ссылка на обложку. Загрузите изображение снова.",
      });
    }

    if (value.coverImage && !value.coverImageAlt) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["coverImageAlt"],
        message: "Добавьте описание обложки.",
      });
    }

    if (value.status === "published" && !value.description) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["description"],
        message: "Добавьте описание перед публикацией.",
      });
    }

    if (value.status === "published" && !value.coverImage) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["coverImage"],
        message: "A cover image is required before publishing.",
      });
    }

    if (
      value.status === "published" &&
      value.publishedAt &&
      value.publishedAt.getTime() > Date.now() + 5 * 60_000
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["publishedAt"],
        message:
          "Дата публикации не может быть в будущем. Сохраните статью как черновик.",
      });
    }

    if (!value.contentJson) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contentJson"],
        message: "Добавьте текст статьи.",
      });

      return;
    }

    if (!isTiptapDocument(value.contentJson)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contentJson"],
        message: "Не удалось обработать текст статьи. Повторите попытку.",
      });
    }

    if (
      isTiptapDocument(value.contentJson) &&
      !hasMeaningfulTiptapContent(value.contentJson)
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contentJson"],
        message: "Добавьте текст статьи.",
      });
    }

    if (value.status === "published" && isTiptapDocument(value.contentJson)) {
      const missingAltCount = getTiptapImages(value.contentJson).filter(
        (image) => !image.alt,
      ).length;

      if (missingAltCount > 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["contentJson"],
          message: `Добавьте описание ко всем изображениям перед публикацией (без описания: ${missingAltCount}).`,
        });
      }
    }
  });

export function normalizeSlug(value: string) {
  return (
    value
      .trim()
      .toLowerCase()
      // Apostrophes are dropped, not turned into hyphens: "men's" becomes
      // "mens", not "men-s". Existing slugs are hyphenated already, so
      // normalizing them again changes nothing.
      .replace(/['‘’ʼ`´]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .replace(/-{2,}/g, "-")
  );
}

// Builds the blob pathname for a client-side cover upload. The server adds a
// random suffix to the returned token, so this only needs to be readable and
// safe, not globally unique.
export function buildCoverImagePathname(
  slug: string | null | undefined,
  file: Pick<File, "name" | "type">,
) {
  const baseFromFileName = file.name.replace(/\.[^.]+$/, "");
  const baseName =
    normalizeSlug(slug?.trim() || baseFromFileName) || "article-cover";
  const extension = getImageFileExtension(file);

  return `articles/${baseName}-${Date.now()}.${extension}`;
}

// Body images live under their own prefix so they are easy to tell apart from
// covers in blob storage. As with covers, the server adds a random suffix, so
// this only has to be readable and safe rather than globally unique.
export function buildArticleImagePathname(
  slug: string | null | undefined,
  file: Pick<File, "name" | "type">,
) {
  const baseFromFileName = file.name.replace(/.[^.]+$/, "");
  const baseName = normalizeSlug(slug?.trim() || "") || "article";
  const imageName = normalizeSlug(baseFromFileName) || "image";
  const extension = getImageFileExtension(file);

  return `articles/body/${baseName}-${imageName}-${Date.now()}.${extension}`;
}

function getImageFileExtension(file: Pick<File, "name" | "type">) {
  const extensionFromName = file.name
    .split(".")
    .pop()
    ?.toLowerCase()
    .replace(/[^a-z0-9]/g, "");

  if (extensionFromName) {
    return extensionFromName;
  }

  return IMAGE_EXTENSIONS_BY_TYPE[file.type] ?? "jpg";
}

export function parseTagsInput(value: string | string[] | null | undefined) {
  const source = Array.isArray(value) ? value.join(",") : (value ?? "");

  return Array.from(
    new Set(
      source
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
}

export function parsePublishedAt(value: string | Date | null | undefined) {
  if (!value) {
    return null;
  }

  // The editor explicitly labels these datetime-local fields UTC. ISO values
  // with an offset keep their instant; a bare editor value must not use the
  // browser or deployment server's timezone.
  const normalized =
    typeof value === "string" &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)
      ? `${value}Z`
      : value;
  const parsedDate =
    normalized instanceof Date ? normalized : new Date(normalized);

  if (Number.isNaN(parsedDate.getTime())) {
    return null;
  }

  return parsedDate;
}

export function parseContentJson(value: unknown) {
  if (value == null) {
    return null;
  }

  if (typeof value !== "string") {
    return value;
  }

  const normalizedValue = value.trim();

  if (!normalizedValue) {
    return null;
  }

  return JSON.parse(normalizedValue);
}

function parseCoverImageSettings(value: unknown): CoverImageSettings {
  if (value == null || value === "") {
    return normalizeCoverImageSettings(null);
  }

  return normalizeCoverImageSettings(
    typeof value === "string" ? JSON.parse(value) : value,
  );
}

export function isTiptapDocument(value: unknown): value is TiptapDocument {
  if (!isRecord(value)) {
    return false;
  }

  return (
    value.type === "doc" &&
    Array.isArray(value.content) &&
    !value.content.some((node,i,nodes)=>isRecord(node)&&node.type==="adBreak" && nodes[i-1]?.type==="adBreak") &&
    value.content.every(node=>isRecord(node)&&node.type==="adBreak"
      ? Object.keys(node).length===1
      : isTiptapNode(node))
  );
}

export function hasMeaningfulTiptapContent(document: TiptapDocument) {
  return document.content.some(hasMeaningfulTiptapNode);
}

export function getArticleInputFromFormData(formData: FormData): ArticleInput {
  return {
    title: readString(formData, "title"),
    slug: readString(formData, "slug"),
    category: readString(formData, "category"),
    author: readString(formData, "author"),
    description: readString(formData, "description"),
    coverImage: readString(formData, "coverImage"),
    coverImageAlt: readString(formData, "coverImageAlt"),
    coverImageSettings: readString(formData, "coverImageSettings"),
    tags: readString(formData, "tags"),
    status: readString(formData, "status") as ArticleInput["status"],
    viewCountMode: formData.has("viewCountMode")
      ? (readString(formData, "viewCountMode") as ArticleInput["viewCountMode"])
      : undefined,
    manualViews: formData.has("manualViews")
      ? readString(formData, "manualViews")
      : undefined,
    publishedAt: readString(formData, "publishedAt"),
    contentJson: readString(formData, "contentJson"),
  };
}

export function validateArticleInput(input: ArticleInput) {
  return createArticleInputSchema.safeParse(input);
}

export function getArticleFieldErrors(error: ZodError) {
  const flattened = error.flatten().fieldErrors as Record<
    string,
    string[] | undefined
  >;
  const fieldErrors: ArticleFieldErrors = {};

  for (const [fieldName, messages] of Object.entries(flattened)) {
    const firstMessage = messages?.[0];

    if (firstMessage) {
      fieldErrors[fieldName as keyof ArticleFieldErrors] = firstMessage;
    }
  }

  return fieldErrors;
}

export function validateCoverImageFile(file: Pick<File, "size" | "type">) {
  if (
    !ALLOWED_COVER_IMAGE_TYPES.includes(
      file.type as (typeof ALLOWED_COVER_IMAGE_TYPES)[number],
    )
  ) {
    return "Обложка: JPG, PNG, WebP, AVIF или GIF.";
  }

  if (file.size > MAX_COVER_IMAGE_SIZE_BYTES) {
    return "Изображение слишком большое. Выберите файл до 25 МБ.";
  }

  return null;
}

export function validateArticleImageFile(file: Pick<File, "size" | "type">) {
  if (
    !ALLOWED_ARTICLE_IMAGE_TYPES.includes(
      file.type as (typeof ALLOWED_ARTICLE_IMAGE_TYPES)[number],
    )
  ) {
    return "Используйте JPG, PNG или WebP.";
  }

  if (file.size > MAX_ARTICLE_IMAGE_SIZE_BYTES) {
    return `Изображение слишком большое. Выберите файл до ${Math.round(
      MAX_ARTICLE_IMAGE_SIZE_BYTES / (1024 * 1024),
    )} МБ.`;
  }

  return null;
}

// Inline image sources must be real stored URLs. Rejecting everything else here
// is what keeps base64 payloads and script-bearing URLs out of contentJson.
export function isSafeArticleImageSrc(value: string) {
  return isValidUrl(value.trim());
}

export const isSafeEditorLinkHref = isSafeArticleLink;

function readString(formData: FormData, fieldName: string) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value : "";
}

function toNullableString(value: string | null | undefined) {
  const normalizedValue = value?.trim();

  return normalizedValue ? normalizedValue : null;
}

function hasMeaningfulTiptapNode(node: TiptapNode): boolean {
  if (node.type === "text") {
    return Boolean(node.text?.trim());
  }

  if (node.type === "image") {
    return Boolean(node.attrs?.src);
  }

  if (!Array.isArray(node.content)) {
    return false;
  }

  return node.content.some(hasMeaningfulTiptapNode);
}

function isTiptapNode(value: unknown): value is TiptapNode {
  if (
    !isRecord(value) ||
    typeof value.type !== "string" ||
    !allowedTiptapNodeTypes.has(value.type)
  ) {
    return false;
  }

  if (value.type === "text" && typeof value.text !== "string") {
    return false;
  }

  if (
    value.type === "heading" &&
    (!isRecord(value.attrs) ||
      (value.attrs.level !== 2 && value.attrs.level !== 3))
  ) {
    return false;
  }

  if (
    value.type === "image" &&
    isRecord(value.attrs) &&
    value.attrs.wrap != null &&
    !["none", "left", "right"].includes(String(value.attrs.wrap))
  )
    return false;

  if (value.type === "image" && !isTiptapImageAttrs(value.attrs)) {
    return false;
  }

  if (
    value.content !== undefined &&
    (!Array.isArray(value.content) || !value.content.every(isTiptapNode))
  ) {
    return false;
  }

  if (
    value.marks !== undefined &&
    (!Array.isArray(value.marks) || !value.marks.every(isTiptapMark))
  ) {
    return false;
  }

  return true;
}

function isTiptapImageAttrs(value: unknown) {
  if (
    !isRecord(value) ||
    typeof value.src !== "string" ||
    !isSafeArticleImageSrc(value.src)
  ) {
    return false;
  }

  if (
    value.align != null &&
    !articleImageAlignValues.includes(value.align as ArticleImageAlign)
  ) {
    return false;
  }

  return (
    (value.compact == null || typeof value.compact === "boolean") &&
    isNullableString(value.alt) &&
    isNullableString(value.title) &&
    isNullableDimension(value.width) &&
    isNullableDimension(value.height)
  );
}

function isNullableString(value: unknown) {
  return value == null || typeof value === "string";
}

function isNullableDimension(value: unknown) {
  return (
    value == null ||
    (typeof value === "number" && Number.isFinite(value) && value > 0)
  );
}

function isTiptapMark(value: unknown): value is TiptapMark {
  if (
    !isRecord(value) ||
    typeof value.type !== "string" ||
    !allowedTiptapMarkTypes.has(value.type)
  ) {
    return false;
  }

  if (value.type !== "link") {
    return true;
  }

  return (
    isRecord(value.attrs) &&
    typeof value.attrs.href === "string" &&
    isSafeEditorLinkHref(value.attrs.href)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isValidUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
