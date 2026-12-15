import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/shared/lib/db";
import { issuePreviews } from "../db/issue-preview-schema";
import { readStoredBlob, storeMedia } from "@/shared/server/media-storage";
import type { Lookbook } from "../types/lookbook";
export async function attachIssuePreviews(
  issues: Lookbook[],
): Promise<Lookbook[]> {
  if (!issues.length) return issues;
  try {
    const rows = await db
      .select()
      .from(issuePreviews)
      .where(
        inArray(
          issuePreviews.sourceUrl,
          issues.map((i) => i.fileUrl),
        ),
      );
    return issues.map((i) => ({
      ...i,
      ...rows.find((p) => p.sourceUrl === i.fileUrl),
    }));
  } catch (error) {
    let e: unknown = error;
    for (let n = 0; n < 5 && e; n++) {
      if (typeof e === "object" && "code" in e && e.code === "42P01")
        return issues;
      e = typeof e === "object" && "cause" in e ? e.cause : null;
    }
    throw error;
  }
}
export async function generateIssuePreview(sourceUrl: string, restore = false) {
  const [existing] = await db
    .select()
    .from(issuePreviews)
    .where(eq(issuePreviews.sourceUrl, sourceUrl))
    .limit(1);
  if (existing && !restore) return existing;
  const bytes = await readStoredBlob(sourceUrl, 50 * 1024 * 1024);
  if (bytes.subarray(0, 5).toString() !== "%PDF-")
    throw new Error("Загрузите корректный PDF.");
  const { createCanvas, DOMMatrix, Path2D, ImageData } =
    await import("@napi-rs/canvas");
  Object.assign(globalThis, { DOMMatrix, Path2D, ImageData });
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: new Uint8Array(bytes),
    useSystemFonts: true,
  });
  const pdf = await task.promise;
  try {
    const page = await pdf.getPage(1);
    const base = page.getViewport({ scale: 1 });
    if (
      !Number.isFinite(base.width) ||
      !Number.isFinite(base.height) ||
      base.width <= 0 ||
      base.height <= 0 ||
      base.height / base.width > 8
    )
      throw new Error("Размеры обложки PDF превышают допустимые ограничения.");
    const viewport = page.getViewport({ scale: 900 / base.width });
    const canvas = createCanvas(
      Math.ceil(viewport.width),
      Math.ceil(viewport.height),
    );
    await page.render({
      canvas: canvas as unknown as HTMLCanvasElement,
      canvasContext: canvas.getContext(
        "2d",
      ) as unknown as CanvasRenderingContext2D,
      viewport,
    }).promise;
    const coverUrl = await storeMedia(
      await canvas.encode("webp", 85),
      "webp",
      "image/webp",
    );
    const [record] = await db
      .insert(issuePreviews)
      .values({
        sourceUrl,
        coverUrl,
        pageCount: pdf.numPages,
        width: canvas.width,
        height: canvas.height,
      })
      .onConflictDoUpdate({
        target: issuePreviews.sourceUrl,
        set: {
          coverUrl,
          pageCount: pdf.numPages,
          width: canvas.width,
          height: canvas.height,
        },
      })
      .returning();
    return record;
  } finally {
    await task.destroy();
  }
}
