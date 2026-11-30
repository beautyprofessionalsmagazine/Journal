import type { TiptapDocument, TiptapNode } from "../types/article";
export const nodeText = (node: TiptapNode): string =>
  node.text ?? (node.content ?? []).map(nodeText).join(" ");
export function articleOutline(doc?: TiptapDocument | null) {
  if (!doc?.content || nodeText(doc).split(/\s+/).length < 700) return [];
  const headings = doc.content.flatMap((node, index) =>
    node.type === "heading" && nodeText(node).trim()
      ? [{ id: `article-node-${index}`, text: nodeText(node).trim() }]
      : [],
  );
  return headings.length >= 3 ? headings : [];
}
