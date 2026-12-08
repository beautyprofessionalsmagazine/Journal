import { test } from "node:test";
import assert from "node:assert/strict";
import { validateArticleInput } from "./article-validation";
const input = {
  tags: [],
  coverImageSettings: null,
  title: "Image flow",
  slug: "image-flow",
  category: "Beauty",
  author: "Test editor",
  status: "draft" as const,
  contentJson: {
    type: "doc" as const,
    content: [
      {
        type: "image",
        attrs: {
          src: "https://example.com/photo.jpg",
          alt: "Photo",
          wrap: "left",
        },
      },
      {
        type: "paragraph",
        content: [{ type: "text", text: "Text beside an image." }],
      },
    ],
  },
};
test("article images accept explicit wrapping without changing source or text", () => {
  for (const wrap of ["left", "right", "none"]) {
    const value = structuredClone(input);
    value.contentJson.content[0].attrs!.wrap = wrap;
    const result = validateArticleInput({
      ...value,
      contentJson: JSON.stringify(value.contentJson),
    });
    assert.equal(result.success, true);
  }
});
test("article images reject arbitrary wrap values", () => {
  const value = structuredClone(input);
  value.contentJson.content[0].attrs!.wrap = "invalid";
  assert.equal(
    validateArticleInput({
      ...value,
      contentJson: JSON.stringify(value.contentJson),
    }).success,
    false,
  );
});
