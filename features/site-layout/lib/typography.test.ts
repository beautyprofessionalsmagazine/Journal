import { test } from "node:test";
import assert from "node:assert/strict";
import { layoutSchema, DEFAULT_LAYOUT } from "./registry";
import { defaultTypography, typographyStyle } from "./typography";
test("legacy layouts and allowlisted font roles validate without altering sections", () => {
  assert.equal(layoutSchema.safeParse(DEFAULT_LAYOUT).success, true);
  const next = layoutSchema.parse({
    ...DEFAULT_LAYOUT,
    typography: { ...defaultTypography, hero: "lora" },
  });
  assert.deepEqual(next.sections, DEFAULT_LAYOUT.sections);
  assert.match(
    String(
      typographyStyle(next.typography)[
        "--journal-font-hero" as keyof ReturnType<typeof typographyStyle>
      ],
    ),
    /lora/,
  );
});
test("font settings reject arbitrary CSS and incomplete roles", () => {
  assert.equal(
    layoutSchema.safeParse({
      ...DEFAULT_LAYOUT,
      typography: { ...defaultTypography, hero: "url(https://example.com)" },
    }).success,
    false,
  );
  assert.equal(
    layoutSchema.safeParse({ ...DEFAULT_LAYOUT, typography: { hero: "lora" } })
      .success,
    false,
  );
});
