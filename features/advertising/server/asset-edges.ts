import sharp from "sharp";

export const unknownEdges = { edgeLeft: null, edgeRight: null };

function sampleSide(pixels: Buffer, width: number, start: number, includeTextured: boolean) {
  const channels: number[][] = [[], [], []];
  for (let i = start * 4; i < pixels.length; i += width * 4) {
    for (const offset of [i, i + 4]) {
      if (pixels[offset + 3] !== 255) return null;
      for (let c = 0; c < 3; c++) channels[c].push(pixels[offset + c]);
    }
  }

  let hex = "#";
  for (const values of channels) {
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + (v - mean) ** 2, 0) / values.length;
    if (!includeTextured && variance > 12 ** 2) return null;
    values.sort((a, b) => a - b);
    const mid = values.length / 2;
    const median = Math.round((values[mid - 1] + values[mid]) / 2);
    hex += median.toString(16).padStart(2, "0");
  }
  return hex;
}

/** Use the original outer two columns, before resizing, on frame zero only. */
export async function sampleAssetEdges(
  bytes: Buffer,
  { includeTextured = false } = {},
) {
  const { data, info } = await sharp(bytes, {
    page: 0,
    pages: 1,
    limitInputPixels: 16000000,
    failOn: "error",
  }).toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  return {
    edgeLeft: sampleSide(data, info.width, 0, includeTextured),
    edgeRight: sampleSide(data, info.width, info.width - 2, includeTextured),
  };
}
