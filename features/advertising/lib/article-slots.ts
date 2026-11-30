import type { TiptapDocument } from "@/features/articles/types/article";
import { nodeText } from "@/features/articles/lib/article-outline";
/** Only top-level paragraph boundaries; nested lists, quotes and media groups stay intact. */
export function articleAdBoundaries(doc: TiptapDocument | null | undefined) {
  const boundaries: number[] = [];
  let words = 0;
  const nodes = doc?.content || [];
  for (let i = 0; i < nodes.length - 1; i++) {
    words += nodeText(nodes[i]).trim().split(/\s+/).filter(Boolean).length;
    if (
      words >= 250 &&
      nodes[i].type === "paragraph" &&
      ["paragraph", "heading"].includes(nodes[i + 1].type) &&
      nodes
        .slice(i + 1)
        .reduce((n, node) => n + nodeText(node).split(/\s+/).length, 0) >= 100
    ) {
      boundaries.push(i);
      words = 0;
      if (boundaries.length === 2) break;
    }
  }
  return boundaries;
}
