import type { TiptapDocument } from "@/features/articles/types/article";
import { nodeText } from "@/features/articles/lib/article-outline";

/** Index of the explicit marker, or the safe paragraph break nearest half the text.
 * Never split a heading from its introduction, a nested block or a media caption. */
export function articleAdBoundaries(doc: TiptapDocument | null | undefined) {
  const nodes = doc?.content ?? [];
  const marker = nodes.findIndex((n) => n.type === "adBreak");
  if (marker >= 0) return [marker];
  const weights = nodes.map(
    (n) => nodeText(n).trim().split(/\s+/).filter(Boolean).length,
  );
  const total = weights.reduce((sum, n) => sum + n, 0);
  let words = 0,
    best = -1,
    distance = Infinity;
  for (let i = 0; i < nodes.length - 1; i++) {
    words += weights[i];
    if (
      !words ||
      words === total ||
      !weights[i] ||
      nodes[i].type !== "paragraph" ||
      !["paragraph", "heading"].includes(nodes[i + 1].type)
    )
      continue;
    const delta = Math.abs(total / 2 - words);
    if (delta < distance) {
      distance = delta;
      best = i;
    }
  }
  return best < 0 ? [] : [best];
}
