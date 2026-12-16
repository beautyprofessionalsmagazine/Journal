"use server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { db } from "@/shared/lib/db";
import { magazineIssues } from "../db/magazine-schema";
import { generateIssuePreview } from "./issue-preview";
const schema = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(1).max(120),
  issuedOn: z.iso.date(),
  fileUrl: z.url().refine((v) => {
    const u = new URL(v);
    return (
      u.protocol === "https:" && u.hostname.endsWith(".blob.vercel-storage.com")
    );
  }),
  fileName: z
    .string()
    .max(255)
    .regex(/\.pdf$/i),
  fileSize: z
    .number()
    .int()
    .positive()
    .max(50 * 1024 * 1024),
});
export async function saveMagazineIssue(input: unknown) {
  if (!(await hasAdminSession())) return { error: "Войдите в панель снова." };
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    return { error: "Проверьте название, дату и PDF до 50 МБ." };
  let stage = "cover preview";
  try {
    const preview = await generateIssuePreview(parsed.data.fileUrl);
    stage = "issue write";
    const [issue] = await db
      .insert(magazineIssues)
      .values({ ...parsed.data, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: magazineIssues.id,
        set: { ...parsed.data, updatedAt: new Date() },
      })
      .returning();
    stage = "cache revalidation";
    revalidatePath("/lookbook");
    revalidatePath("/admin/lookbook");
    revalidatePath("/current-issue");
    revalidatePath("/sitemap.xml");
    return {
      issue: {
        ...issue,
        issueYear: Number(issue.issuedOn.slice(0, 4)),
        issueMonth: Number(issue.issuedOn.slice(5, 7)),
        coverUrl: preview?.coverUrl,
        pageCount: preview?.pageCount,
      },
    };
  } catch (error) {
    // Database errors can include every submitted field in the query parameters.
    const cause = error instanceof Error ? error.cause : undefined;
    console.error("[lookbook] Failed to save magazine issue", {
      stage,
      name: error instanceof Error ? error.name : "UnknownError",
      code: cause && typeof cause === "object" && "code" in cause ? cause.code : undefined,
      workerFailed: error instanceof Error && error.message.includes("Setting up fake worker failed"),
    });
    return {
      error:
        "Не удалось сохранить выпуск. Загруженный PDF остаётся доступен для повторной попытки.",
    };
  }
}
export async function removeMagazineIssue(id: string) {
  if (!(await hasAdminSession())) return { error: "Войдите в панель снова." };
  if (!z.uuid().safeParse(id).success) return { error: "Выпуск не найден." };
  try {
    await db.delete(magazineIssues).where(eq(magazineIssues.id, id));
    revalidatePath("/lookbook");
    revalidatePath("/admin/lookbook");
    revalidatePath("/current-issue");
    revalidatePath("/sitemap.xml");
    return { ok: true };
  } catch {
    return { error: "Не удалось удалить выпуск." };
  }
}
