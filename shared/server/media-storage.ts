import "server-only";
import { put } from "@vercel/blob";
import { mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";
export function localMediaDirectory() {
  const directory = process.env.JOURNAL_LOCAL_MEDIA_DIR;
  if (!directory) return null;
  const db = new URL(process.env.DATABASE_URL || "postgres://invalid");
  if (
    !["localhost", "127.0.0.1"].includes(db.hostname) ||
    !db.pathname.endsWith("_test")
  )
    throw new Error("Local media requires a disposable local test database.");
  return directory;
}
export async function storeMedia(
  bytes: Buffer,
  extension: string,
  contentType: string,
) {
  const name = `${crypto.randomUUID()}.${extension}`;
  const directory = localMediaDirectory();
  if (directory) {
    await mkdir(directory, { recursive: true });
    // Disposable local-test media is created at runtime, never shipped with the
    // server. Do not let this environment-selected path trace the whole project.
    await writeFile(path.join(/* turbopackIgnore: true */ directory, name), bytes);
    return `/api/local-media/${name}`;
  }
  return (
    await put(`journal-media/${name}`, bytes, {
      access: "public",
      contentType,
      addRandomSuffix: false,
    })
  ).url;
}
export async function readLocalMedia(name: string) {
  const directory = localMediaDirectory();
  if (!directory || !/^[a-f0-9-]+\.(webp|png|jpg|gif|avif|mp4|vtt)$/.test(name))
    return null;
  try {
    // Both filesystem access and path evaluation must opt out of asset tracing.
    // The database guard and filename validation above still apply at runtime.
    return await readFile(
      /* turbopackIgnore: true */
      path.join(/* turbopackIgnore: true */ directory, name),
    );
  } catch {
    return null;
  }
}
export function isStoredMediaUrl(value: string) {
  if (
    localMediaDirectory() &&
    /^\/api\/local-media\/[a-f0-9-]+\.(webp|png|jpg|gif|avif|mp4|vtt)$/.test(
      value,
    )
  )
    return true;
  try {
    const u = new URL(value);
    return (
      u.protocol === "https:" &&
      u.hostname.endsWith(".public.blob.vercel-storage.com") &&
      !u.username &&
      !u.password
    );
  } catch {
    return false;
  }
}
export async function readStoredBlob(url: string, maxBytes: number) {
  if (!isStoredMediaUrl(url)) throw new Error("Choose an uploaded file.");
  if (url.startsWith("/api/local-media/")) {
    const bytes = await readLocalMedia(url.split("/").at(-1)!);
    if (!bytes || bytes.length > maxBytes)
      throw new Error("File unavailable or too large.");
    return bytes;
  }
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(60000),
  });
  if (
    !response.ok ||
    !response.body ||
    Number(response.headers.get("content-length")) > maxBytes
  )
    throw new Error("File unavailable or too large.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > maxBytes) throw new Error("File exceeds the size limit.");
      chunks.push(value);
    }
  } finally {
    await reader.cancel();
  }
  return Buffer.concat(chunks);
}
