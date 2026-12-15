"use server";

import { generateIssuePreview } from "./issue-preview";
import { del } from "@vercel/blob";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { lookbookTable } from "@/features/lookbook/db/lookbook-schema";
import {
  getLookbookIssueLabel,
  isValidLookbookIssue,
  MAX_LOOKBOOK_SIZE_BYTES,
} from "@/features/lookbook/lib/lookbook-issue";
import {
  getLookbookArchive,
  getLookbookIssue,
  isUndefinedColumnError,
} from "@/features/lookbook/server/lookbook-queries";
import type { LookbookActionResult } from "@/features/lookbook/types/lookbook";
import { db } from "@/shared/lib/db";

const MIGRATION_REQUIRED_MESSAGE =
  "Для архива выпусков требуется миграция базы данных.";

type SaveLookbookInput = {
  issueYear: number;
  issueMonth: number;
  fileUrl: string;
  fileName: string;
  fileSize: number;
};

export async function saveLookbookAction(
  input: SaveLookbookInput,
): Promise<LookbookActionResult> {
  if (!(await hasAdminSession())) {
    redirect("/admin/login");
  }

  const validationError = validateLookbookInput(input);

  if (validationError) {
    return { status: "error", message: validationError };
  }

  const issueLabel = getLookbookIssueLabel(input);

  try {
    const preview = await generateIssuePreview(input.fileUrl);
    const previous = await getLookbookIssue(input.issueYear, input.issueMonth);
    const [lookbook] = await db
      .insert(lookbookTable)
      .values({ id: crypto.randomUUID(), ...input, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: [lookbookTable.issueYear, lookbookTable.issueMonth],
        set: {
          fileUrl: input.fileUrl,
          fileName: input.fileName,
          fileSize: input.fileSize,
          updatedAt: new Date(),
        },
      })
      .returning();

    if (previous?.fileUrl && previous.fileUrl !== lookbook.fileUrl) {
      await deleteStoredPdf(previous.fileUrl);
    }

    revalidatePath("/lookbook");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/lookbook");

    return {
      status: "success",
      message: previous
        ? `${issueLabel} Lookbook replaced.`
        : `${issueLabel} Lookbook published.`,
      lookbook: { ...lookbook, coverUrl:preview.coverUrl, pageCount:preview.pageCount },
    };
  } catch (error) {
    console.error("[lookbook] Failed to save Lookbook.", error);
    return {
      status: "error",
      message: isUndefinedColumnError(error)
        ? MIGRATION_REQUIRED_MESSAGE
        : "Не удалось сохранить выпуск. Загруженный PDF доступен для повторной попытки.",
    };
  }
}

type LookbookIssueInput = {
  issueYear: number;
  issueMonth: number;
};

export async function removeLookbookAction(
  input: LookbookIssueInput,
): Promise<LookbookActionResult> {
  if (!(await hasAdminSession())) {
    redirect("/admin/login");
  }

  if (!isValidLookbookIssue(input.issueYear, input.issueMonth)) {
    return { status: "error", message: "Укажите дату выпуска." };
  }

  try {
    const current = await getLookbookIssue(input.issueYear, input.issueMonth);

    if (!current) {
      return {
        status: "error",
        message: "Выпуск не найден.",
      };
    }

    await db
      .delete(lookbookTable)
      .where(
        and(
          eq(lookbookTable.issueYear, input.issueYear),
          eq(lookbookTable.issueMonth, input.issueMonth),
        ),
      );
    await deleteStoredPdf(current.fileUrl);
    revalidatePath("/lookbook");
    revalidatePath("/sitemap.xml");
    revalidatePath("/admin/lookbook");

    return {
      status: "success",
      message: `${getLookbookIssueLabel(current)} Lookbook removed.`,
    };
  } catch (error) {
    console.error("[lookbook] Failed to remove Lookbook.", error);
    return {
      status: "error",
      message: isUndefinedColumnError(error)
        ? MIGRATION_REQUIRED_MESSAGE
        : "Не удалось удалить выпуск. Повторите попытку.",
    };
  }
}

export async function discardLookbookUploadAction(fileUrl: string) {
  if (!(await hasAdminSession())) {
    redirect("/admin/login");
  }

  if (!isSafeLookbookUrl(fileUrl)) {
    return {
      status: "error" as const,
      message: "Неверная ссылка на PDF.",
    };
  }

  try {
    // A save may have reached the database even if the editor lost its response.
    const archive = await getLookbookArchive();
    if (
      archive.status !== "ready" ||
      archive.lookbooks.some((i) => i.fileUrl === fileUrl)
    ) {
      return {
        status: "error" as const,
        message: "Не удалось подтвердить, что PDF не опубликован. Обновите страницу.",
      };
    }
    await del(fileUrl);
    return { status: "success" as const, message: "Загрузка отменена." };
  } catch (error) {
    console.error("[lookbook] Failed to discard unpublished PDF.", error);
    return {
      status: "error" as const,
      message: "Не удалось отменить загрузку. Повторите попытку.",
    };
  }
}

function validateLookbookInput(input: SaveLookbookInput) {
  if (!isValidLookbookIssue(input.issueYear, input.issueMonth)) {
    return "Укажите дату выпуска.";
  }

  if (!isSafeLookbookUrl(input.fileUrl)) {
    return "Неверная ссылка на PDF. Загрузите файл снова.";
  }

  if (!input.fileName.toLowerCase().endsWith(".pdf")) {
    return "Выберите PDF.";
  }

  if (!Number.isInteger(input.fileSize) || input.fileSize <= 0) {
    return "PDF пуст или повреждён.";
  }

  if (input.fileSize > MAX_LOOKBOOK_SIZE_BYTES) {
    return "Выберите PDF размером до 50 МБ.";
  }

  return null;
}

function isSafeLookbookUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

async function deleteStoredPdf(url: string) {
  try {
    await del(url);
  } catch (error) {
    console.error("[lookbook] Failed to delete replaced PDF from Blob.", error);
  }
}

export async function generateSavedIssuePreviewAction(sourceUrl: string) {
  if (!(await hasAdminSession()))
    return {
      status: "error" as const,
      message: "Войдите для предпросмотра.",
    };
  if (!isSafeLookbookUrl(sourceUrl))
    return { status: "error" as const, message: "Выберите выпуск." };
  try {
    await generateIssuePreview(sourceUrl);
    for (const route of ["/", "/lookbook", "/current-issue", "/admin/lookbook"])
      revalidatePath(route);
    return { status: "success" as const, message: "Обложка готова." };
  } catch {
    return {
      status: "error" as const,
      message:
        "Не удалось подготовить обложку. Проверьте хранилище и повторите попытку.",
    };
  }
}
