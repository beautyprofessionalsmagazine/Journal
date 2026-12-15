import { expect, test, type Page } from "@playwright/test";

const closeup = "**/images/velvet/hero-closeup.webp";
test.use({ viewport: { width: 1440, height: 900 } });

async function seek(page: Page, progress: number) {
  const track = page.locator(".camera-track[data-camera]");
  await track.evaluate((root, fraction) => {
    const scene = root.querySelector<HTMLElement>(".camera-scene")!;
    scrollTo({
      top: scrollY + root.getBoundingClientRect().top +
        (root.clientHeight - scene.clientHeight) * fraction,
      behavior: "instant",
    });
  }, progress);
}

test("a late close-up blends over the wide shot and reverses with the plant", async ({ page }) => {
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.route(closeup, async (route) => {
    await pending;
    await route.continue();
  });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const detail = page.locator(".hero-closeup");
  const plant = page.locator(".hero-art-coordinates .folded-silk");
  await seek(page, 0.46);
  await expect.poll(async () => (await plant.boundingBox())?.width).toBeGreaterThan(750);
  await expect(page.locator(".velvet-hero-image")).toBeVisible();
  await expect(detail).toHaveCount(0);
  const zoomed = await plant.boundingBox();
  release();
  await expect(detail).toHaveCSS("opacity", "1");
  expect(await plant.boundingBox()).toEqual(zoomed);
  await seek(page, 0.23);
  await expect.poll(async () => {
    const opacity = await detail.evaluate((img) => Number(getComputedStyle(img).opacity));
    return opacity > 0 && opacity < 1;
  }).toBe(true);
  await seek(page, 0);
  await expect(detail).toHaveCSS("opacity", "0");
  await seek(page, 0.46);
  await expect(detail).toHaveCSS("opacity", "1");
  await seek(page, 0.96);
  await expect(page.locator(".hero-backdrop")).toHaveCSS("opacity", "0");
  await expect(plant).toBeInViewport();
});

test("reduced motion skips the close-up request", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const requests: string[] = [];
  await page.route(closeup, async (route) => {
    requests.push(route.request().url());
    await route.abort();
  });
  await page.goto("/");
  await expect(page.locator(".camera-track")).toBeVisible();
  await expect(page.locator(".camera-static-plant")).toBeVisible();
  await page.locator(".camera-issue").scrollIntoViewIfNeeded();
  expect(requests).toEqual([]);
});
