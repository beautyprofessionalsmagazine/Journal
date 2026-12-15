import type { TiptapDocument } from "@/features/articles/types/article";
import { nodeText } from "@/features/articles/lib/article-outline";

export type ArticleAdSetting = { mode: "auto" | "manual"; count: number };

export function articleAdInfo(doc?: TiptapDocument | null) {
  const nodes = Array.isArray(doc?.content) ? doc.content : [];
  const markers: number[] = [],
    gaps: { index: number; words: number }[] = [];
  let words = 0;
  for (const [index, node] of nodes.entries()) {
    if (node.type === "adBreak") {
      markers.push(index);
      continue;
    }
    const weight = nodeText(node).trim().split(/\s+/).filter(Boolean).length;
    words += weight;
    const next =
      nodes[index + 1]?.type === "adBreak"
        ? nodes[index + 2]
        : nodes[index + 1];
    if (
      weight &&
      node.type === "paragraph" &&
      next &&
      ["paragraph", "heading"].includes(next.type)
    )
      gaps.push({ index, words });
  }
  const safe = gaps.filter((g) => g.words < words);
  return { markers, words, gaps: safe, max: Math.max(1, safe.length) };
}

// Omitted settings preserve legacy explicit markers. Otherwise distribute
// by word count, reserving enough safe paragraph boundaries for later ads.
export function articleAdBoundaries(
  doc?: TiptapDocument | null,
  setting?: ArticleAdSetting,
) {
  const { markers, words, gaps } = articleAdInfo(doc);
  if (setting?.mode === "manual" || (!setting && markers.length))
    return markers;
  const count = Math.min(setting?.count ?? 1, gaps.length);
  const indices: number[] = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const target = (words * (i + 1)) / (count + 1);
    while (
      cursor < gaps.length - (count - i) &&
      Math.abs(gaps[cursor + 1].words - target) <
        Math.abs(gaps[cursor].words - target)
    )
      cursor++;
    indices.push(gaps[cursor++].index);
  }
  return indices;
}

export function articlePositions(
  doc: TiptapDocument | null | undefined,
  setting?: ArticleAdSetting,
) {
  const boundaries = articleAdBoundaries(doc, setting);
  if (!boundaries.length && setting?.mode !== "manual" && setting?.count !== 0)
    return { boundaries, slots: ["article:footer"] };
  return { boundaries, slots: boundaries.map((_, i) => "article:" + (i + 1)) };
}

export function templateSetting(
  count: number | undefined,
  slots: string[],
  fallback?: ArticleAdSetting,
): ArticleAdSetting | undefined {
  if (count !== undefined) return { mode: "auto", count };
  if (slots.some((s) => s.startsWith("home:")))
    return { mode: "auto", count: 0 };
  return fallback;
}
