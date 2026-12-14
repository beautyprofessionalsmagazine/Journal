import { Node, type Editor } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";

export const ArticleAdBreak = Node.create({
  name: "adBreak",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  parseHTML() {
    return [{ tag: "div[data-article-ad]" }];
  },
  renderHTML() {
    return [
      "div",
      { "data-article-ad": "", contenteditable: "false" },
      "Рекламное место · 970×250 / 320×100 или 320×50",
    ];
  },
  addProseMirrorPlugins() {
    return [
      new Plugin({
        // Keep pasted or dragged markers at the document level and enforce a single slot.
        appendTransaction(transactions, _, state) {
          if (!transactions.some((t) => t.docChanged)) return null;
          const extra: number[] = [];
          let found = false;
          state.doc.descendants((node, pos, parent) => {
            if (node.type.name !== "adBreak") return;
            if (found || parent !== state.doc) extra.push(pos);
            else found = true;
          });
          if (!extra.length) return null;
          const tr = state.tr;
          for (const pos of extra.reverse()) tr.delete(pos, pos + 1);
          return tr;
        },
      }),
    ];
  },
});

export function adBreakPosition(editor: Editor) {
  let position = -1;
  editor.state.doc.forEach((node, pos) => {
    if (node.type.name === "adBreak") position = pos;
  });
  return position;
}
export function toggleAdBreak(editor: Editor) {
  const position = adBreakPosition(editor);
  if (position >= 0)
    return editor
      .chain()
      .focus()
      .deleteRange({ from: position, to: position + 1 })
      .run();
  const { $from } = editor.state.selection;
  // Inserting inside a list/quote must leave the entire original block intact.
  const after = $from.depth ? $from.after(1) : $from.pos;
  return editor
    .chain()
    .focus()
    .insertContentAt(after, { type: "adBreak" }, { updateSelection: false })
    .run();
}
