import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { inspectAdMedia } from "@/features/advertising/server/media-validation";
import { adAssets, adAssetNames, adAssetEdges } from "@/features/advertising/db/advertising-schema";
import { db } from "@/shared/lib/db";
import { storeMedia } from "@/shared/server/media-storage";
import { MAX_AD_BYTES } from "@/features/advertising/lib/model";
export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  if (!(await hasAdminSession()))
    return Response.json(
      { error: "Sign in to upload campaign media." },
      { status: 401 },
    );
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).host !== request.headers.get("host"))
    return Response.json({ error: "Invalid request origin." }, { status: 403 });
  if (Number(request.headers.get("content-length")) > MAX_AD_BYTES + 65536)
    return Response.json(
      { error: "Maximum upload size is 4 MB." },
      { status: 413 },
    );
  try {
    const data = await request.formData();
    const file = data.get("file");
    if (!(file instanceof File) || file.size > MAX_AD_BYTES)
      throw new Error("Choose a creative under 4 MB.");
    const bytes = Buffer.from(await file.arrayBuffer());
    const media = await inspectAdMedia(bytes);
    const url = await storeMedia(bytes, media.extension, media.mime);
    const fallbackUrl = media.fallback
      ? await storeMedia(media.fallback, "webp", "image/webp")
      : null;
    const [asset] = await db
      .insert(adAssets)
      .values({
        url,
        fallbackUrl,
        mime: media.mime,
        width: media.width,
        height: media.height,
        bytes: bytes.length,
        kind: media.kind,
        duration: media.duration,
      })
      .returning();
    const { edgeLeft, edgeRight } = media;
    try {
      await db.insert(adAssetEdges).values({ assetId: asset.id, edgeLeft, edgeRight });
    } catch (error) {
      // The asset is already saved. The backfill can recover missing metadata.
      const e = error as { cause?: { code?: string }; code?: string };
      if ((e.cause?.code ?? e.code) !== "42P01")
        console.error("Could not store advertising edges for asset", asset.id);
    }
    const uploaded = { ...asset, edgeLeft, edgeRight };
    const name = file.name.replace(/\.[^.]+$/, "").slice(0, 120).trim() || "Материал";
    try {
      await db.insert(adAssetNames).values({ assetId: asset.id, name });
      return Response.json({ asset: { ...uploaded, name } });
    } catch {
      // Uploads remain available when the additive naming migration is pending.
      return Response.json({ asset: uploaded });
    }
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error &&
          /Choose|decode|Use MP4|Video validation|WebVTT/.test(error.message)
            ? error.message
            : "Upload failed. Check media storage setup and retry; the campaign has not changed.",
      },
      { status: 400 },
    );
  }
}
