import "server-only";
import { put } from "@vercel/blob";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { localMediaDirectory } from "./read-media";
export { localMediaDirectory, readLocalMedia, isStoredMediaUrl, readStoredBlob } from "./read-media";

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
