import type { Transaction } from "@tiptap/pm/state";

/** Explicit selection only; paragraph boundaries and blank lines stay intact. */
export function joinImportedLines(tr: Transaction, from: number, to: number) {
  if (from === to) return false;
  const replacements: { pos: number; text: string }[] = [];
  tr.doc.nodesBetween(from, to, (node, pos, parent, index) => {
    if (node.type.name !== "hardBreak" || pos < from || pos >= to || !parent)
      return;
    const before = index > 0 ? parent.child(index - 1) : null;
    const after =
      index + 1 < parent.childCount ? parent.child(index + 1) : null;
    if (!before?.isText || !after?.isText) return;
    replacements.push({
      pos,
      text:
        /\s$/.test(before.text || "") || /^\s/.test(after.text || "")
          ? ""
          : " ",
    });
  });
  for (const { pos, text } of replacements.reverse()) {
    if (text)
      tr.replaceWith(
        pos,
        pos + 1,
        tr.doc.type.schema.text(text, tr.doc.resolve(pos).marks()),
      );
    else tr.delete(pos, pos + 1);
  }
  return replacements.length > 0;
}
