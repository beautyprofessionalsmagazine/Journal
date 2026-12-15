import { expect, test, type Page } from "@playwright/test";

const sizes = [
  [320, 720],
  [375, 812],
  [768, 1024],
  [1024, 768],
  [1440, 900],
];

async function scene(page: Page, time: number) {
  await page.locator("#arches").evaluate((section, time) => {
    const { top, height } = section.getBoundingClientRect();
    scrollBy(0, top + ((height - innerHeight) * (time + 0.3)) / 5.3);
  }, time);
}

async function reflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    ),
  ).toBeLessThanOrEqual(0);
}

for (const [width, height] of sizes) {
  test(`About story at ${width}px`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("response", (r) => {
      if (r.status() >= 400 && r.url().includes("/images/velvet/"))
        errors.push(r.url());
    });
    await page.setViewportSize({ width, height });
    await page.goto("/about");
    const story = page.locator(".velvet-about");
    const shot = async (name: string) =>
      page.screenshot({ path: testInfo.outputPath(name + ".png") });
    await expect(story).toHaveAttribute("data-motion", "");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("main h1")).toHaveCount(1);
    await expect(story.locator(".scene")).toHaveCount(5);
    await expect(story.locator(".curtain").first()).toBeHidden();
    await expect(story.locator(".door span")).toHaveCSS("opacity", "1");
    await expect(story.locator(".premiere")).toHaveCSS("opacity", "1");
    await reflow(page);
    await shot("hero");

    const subtitle = story.locator(".subtitle").first();
    await scene(page, 1.3);
    await expect(subtitle.locator("p")).toHaveCSS("opacity", "1");
    await expect(subtitle).toHaveCSS("opacity", "1");
    await reflow(page);
    await shot("chapter");
    await scene(page, 1.75);
    await expect(story.locator(".bar").first()).toHaveCSS("height", /^[1-9]/);
    await expect(
      story.locator(".scene").nth(1).locator("mask image"),
    ).toHaveAttribute("opacity", "1");
    await shot("travel");
    await scene(page, 1.3);
    await expect(subtitle).toHaveCSS("opacity", "1");
    await expect(story.locator(".bar").first()).toHaveCSS("height", "0px");

    const volumes = story.locator(".volume");
    const size = await volumes.count();
    const firstSpine =
      size && (await volumes.first().evaluate((e) => e.style.transform));
    for (const t of [4.47, 4.7, 4.95, 5]) {
      await scene(page, t);
      await expect
        .poll(() =>
          story
            .locator(".editions-stage")
            .evaluate((e) => Math.round(e.getBoundingClientRect().top)),
        )
        .toBe(width < 768 ? 60 : 64);
      if (t >= 4.7)
        await expect(story.locator(".slate")).toHaveCSS("opacity", "0");
      if (size)
        expect(await volumes.first().evaluate((e) => e.style.transform)).toBe(
          firstSpine,
        );
    }
    await expect(story.locator(".scene").last()).toHaveCSS("opacity", "0");
    await expect(story.locator(".grain")).toHaveCSS("opacity", "0");
    await shot("handoff");
    const pills = story.locator(".ruler b");
    const widths = () =>
      pills.evaluateAll((items) =>
        items.map((el) => el.getBoundingClientRect().width),
      );
    const initial = await widths();
    for (let i = 0; i < size; i++) {
      await page.evaluate(
        ({ i, size }) => {
          const start = document
            .getElementById("arches")!
            .getBoundingClientRect().bottom;
          const end = document
            .getElementById("issues")!
            .getBoundingClientRect().bottom;
          scrollBy(
            0,
            start - innerHeight + ((end - start) * (i + 0.9)) / (size + 0.6),
          );
        },
        { i, size },
      );
      const captions = story.locator(".caption");
      await expect(captions.nth(i)).toHaveCSS("opacity", "1");
      const volume = volumes.nth(i);
      const expected = await volume.evaluate((e) => [
        ...new Set([e.dataset.month, e.dataset.end]),
      ]);
      await expect
        .poll(() =>
          story
            .locator(".ruler .selected")
            .evaluateAll((els) => els.map((e) => e.getAttribute("data-month"))),
        )
        .toEqual(expected);
      expect(await widths()).toEqual(initial);
      expect(
        await captions.evaluateAll(
          (els) =>
            els.filter((e) => Number(getComputedStyle(e).opacity) > 0).length,
        ),
      ).toBe(1);
      if (await volume.locator(".book").count()) {
        expect(
          await volume.evaluate(
            (el) =>
              el.getBoundingClientRect().width /
              parseFloat(getComputedStyle(el).getPropertyValue("--page")),
          ),
        ).toBeCloseTo(2, 1);
      }
      await reflow(page);
      await shot("edition-" + i);
    }

    await story.locator("#creator").evaluate((el) => el.scrollIntoView());
    await expect(story.locator(".note dl")).toHaveCSS("opacity", "1");
    const photo = (await story.locator(".portrait").boundingBox())!;
    const name = (await story.locator(".filled").boundingBox())!;
    if (width >= 1024)
      expect(name.y).toBeGreaterThan(photo.y + photo.height * 0.24);
    else {
      expect(name.y + name.height).toBeLessThanOrEqual(photo.y);
      expect((await story.locator(".outlined").boundingBox())!.y).toBeCloseTo(
        name.y,
      );
    }
    await reflow(page);
    await shot("creator");
    if (size) {
      const link = story.locator(".read a");
      await expect(link).toHaveAttribute("href", /^\/lookbook\?(issue|year)=/);
      await link.focus();
      await expect(link).toHaveCSS("outline-width", "3px");
    }
    expect(errors).toEqual([]);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(story).not.toHaveAttribute("data-motion", "");
    await expect(story.locator(".cinema")).toHaveCSS("position", "static");
    await expect(subtitle).toHaveCSS("opacity", "1");
    await expect(story.locator(".premiere")).toHaveCSS("opacity", "1");
    await reflow(page);
  });
}

for (const width of [375, 1440]) {
  test(`About still layout at ${width}px from first paint`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    const story = page.locator(".velvet-about");
    await expect(story.locator(".editions-stage")).toHaveCSS(
      "position",
      "static",
    );
    await expect(story.locator(".effects")).toBeHidden();
    for (const node of await story
      .locator("h1,h2,h3,p,blockquote,.scene,.volume")
      .all()) {
      await expect(node).toBeVisible();
      await expect(node).toHaveCSS("opacity", "1");
    }
    await reflow(page);
  });
}
