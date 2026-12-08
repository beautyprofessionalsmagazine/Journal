import { test } from "node:test";
import assert from "node:assert/strict";
import { Schema } from "@tiptap/pm/model";
import { EditorState } from "@tiptap/pm/state";
import { joinImportedLines } from "./join-imported-lines";
const schema = new Schema({
  nodes: {
    doc: { content: "paragraph+" },
    paragraph: { content: "inline*" },
    text: { group: "inline" },
    hardBreak: { inline: true, group: "inline" },
  },
  marks: { strong: {} },
});
test("joining selected imported lines retains marks, paragraphs and intentional blank lines", () => {
  const br = () => schema.node("hardBreak");
  const text = (s: string) => schema.text(s);
  const doc = schema.node("doc", null, [
    schema.node("paragraph", null, [
      schema.text("Bold", [schema.mark("strong")]),
      br(),
      text("copy"),
      br(),
      br(),
      text("Keep blank line"),
    ]),
    schema.node("paragraph", null, [text("Separate"), br(), text("paragraph")]),
  ]);
  const tr = EditorState.create({ doc }).tr;
  assert.equal(joinImportedLines(tr, 1, 11), true);
  assert.equal(tr.doc.firstChild?.textContent, "Bold copyKeep blank line");
  assert.equal(tr.doc.firstChild?.firstChild?.marks[0].type.name, "strong");
  let breaks = 0;
  tr.doc.descendants((n) => {
    if (n.type.name === "hardBreak") breaks++;
  });
  assert.equal(breaks, 3);
  assert.equal(tr.doc.childCount, 2);
  assert.equal(joinImportedLines(tr, 1, 1), false);
});
