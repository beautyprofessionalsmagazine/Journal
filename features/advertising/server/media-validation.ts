import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import sharp from "sharp";
import ffmpeg from "ffmpeg-static";
import ffprobe from "ffprobe-static";
import { banners, MAX_AD_BYTES } from "../lib/model";
import { sampleAssetEdges, unknownEdges } from "./asset-edges";
const exec = promisify(execFile);
export async function inspectAdMedia(bytes: Buffer) {
  if (!bytes.length || bytes.length > MAX_AD_BYTES)
    throw new Error("Choose a file between 1 byte and 4 MB.");
  if (bytes.subarray(0, 6).toString() === "WEBVTT") {
    const text = bytes.toString("utf8");
    if (
      text.includes("\0") ||
      /<(?:script|iframe|style)|-->\s*(?:javascript|https?):/i.test(text) ||
      !text.match(
        /\d{2}:\d{2}(?::\d{2})?\.\d{3}\s+-->\s+\d{2}:\d{2}(?::\d{2})?\.\d{3}/,
      )
    )
      throw new Error("Provide a valid synchronized WebVTT caption file.");
    return {
      ...unknownEdges,
      kind: "captions" as const,
      mime: "text/vtt",
      extension: "vtt",
      width: 0,
      height: 0,
      duration: null,
      fallback: null,
    };
  }
  const isAvif =
    bytes.subarray(4, 8).toString() === "ftyp" &&
    /avif|avis/.test(bytes.subarray(8, 40).toString("ascii"));
  if (bytes.subarray(4, 8).toString() === "ftyp" && !isAvif) {
    if (!ffmpeg)
      throw new Error(
        "Video validation is unavailable on this host. Upload static artwork or configure the media binaries.",
      );
    const dir = await mkdtemp(path.join(tmpdir(), "journal-video-"));
    const file = path.join(dir, "creative.mp4");
    try {
      await writeFile(file, bytes);
      const { stdout } = await exec(
        ffprobe.path,
        ["-v", "error", "-show_streams", "-show_format", "-of", "json", file],
        { timeout: 15000, maxBuffer: 1048576 },
      );
      const probe = JSON.parse(stdout);
      const video = probe.streams.find(
        (s: { codec_type: string }) => s.codec_type === "video",
      );
      const duration = Number(probe.format.duration);
      const audio = probe.streams.filter(
        (s: { codec_type: string }) => s.codec_type === "audio",
      );
      if (
        !video ||
        video.codec_name !== "h264" ||
        !Number.isFinite(duration) ||
        duration <= 0 ||
        duration > 30 ||
        video.width > 1920 ||
        video.height > 1080 ||
        audio.some((s: { codec_name: string }) => s.codec_name !== "aac")
      )
        throw new Error(
          "Use MP4 H.264, optional AAC audio, at most 1920 × 1080 and 30 seconds.",
        );
      await exec(
        ffmpeg,
        [
          "-v",
          "error",
          "-xerror",
          "-protocol_whitelist",
          "file,pipe",
          "-threads",
          "1",
          "-i",
          file,
          "-f",
          "null",
          "-",
        ],
        { timeout: 30000, maxBuffer: 1048576 },
      );
      return {
        ...unknownEdges,
        kind: "video" as const,
        mime: "video/mp4",
        extension: "mp4",
        width: video.width as number,
        height: video.height as number,
        duration: Math.ceil(duration),
        fallback: null,
      };
    } catch (error) {
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        ["ENOENT", "EACCES", "ENOEXEC"].includes(String(error.code))
      ) {
        throw new Error(
          "Video validation is unavailable on this host. Configure the media binaries or upload static artwork.",
        );
      }
      if (error instanceof Error && error.message.startsWith("Use MP4"))
        throw error;
      throw new Error(
        "Cannot decode this MP4. Upload an intact H.264 file within the documented limits.",
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  }
  try {
    const decoder = sharp(bytes, {
      animated: true,
      limitInputPixels: 16000000,
      failOn: "error",
    });
    const m = await decoder.metadata();
    const types: Record<string, [string, string]> = {
      jpeg: ["image/jpeg", "jpg"],
      png: ["image/png", "png"],
      webp: ["image/webp", "webp"],
      avif: ["image/avif", "avif"],
      heif: ["image/avif", "avif"],
      gif: ["image/gif", "gif"],
    };
    const spec = types[m.format || ""];
    if (
      !spec ||
      !m.width ||
      !m.height ||
      m.width < 50 ||
      m.width > 4000 ||
      (m.pageHeight || m.height) > 4000 ||
      (m.pages || 1) > 100 ||
      ((m.pages || 1) > 1 && m.format !== "gif") ||
      (m.delay || []).reduce((a, b) => a + b, 0) > 30000
    )
      throw new Error("Unsupported image dimensions or animation.");
    if (m.format === "heif" && m.compression !== "av1")
      throw new Error("Use AVIF, not HEIC.");
    await decoder.resize(32, 32).raw().toBuffer();
    const animated = m.format === "gif" && (m.pages || 1) > 1;
    const height = m.pageHeight || m.height;
    const topBanner = banners.some((banner) =>
      banner.key !== "wideAssetId" &&
      banner.sizes.some(([w, h]) => w === m.width && h === height),
    );
    return {
      ...await sampleAssetEdges(bytes, { includeTextured: topBanner }),
      kind: animated ? ("animated" as const) : ("static" as const),
      mime: spec[0],
      extension: spec[1],
      width: m.width,
      height,
      duration: null,
      fallback: animated
        ? await sharp(bytes, { page: 0 }).webp().toBuffer()
        : null,
    };
  } catch {
    throw new Error(
      "Cannot decode this creative. Use JPG, PNG, WebP, AVIF or GIF; maximum 4 MB, 4000px per side, 100 frames and 30 seconds.",
    );
  }
}
