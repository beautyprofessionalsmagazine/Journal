import { test, expect, type Page } from "@playwright/test";
import sharp from "sharp";

const widths = [320, 375, 768, 1024, 1440];
const sourceUrl = "https://cover-review.public.blob.vercel-storage.com/original.png";

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Пароль", { exact: true }).fill(process.env.JOURNAL_TEST_ADMIN_PASSWORD || "journal-local-review");
  await page.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

for (const mode of ["create", "edit"] as const) {
  test(`${mode}: original 25 MiB cover, instant crop grid and scrolling at five widths`, async ({ page }) => {
    await login(page);
    let path = "/admin/articles/create";
    if (mode === "edit") {
      await page.goto("/admin/articles");
      path = (await page.locator('.article-library-story a[href*="/edit"]').first().getAttribute("href"))!;
      expect(path).toBeTruthy();
    }
    const png = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#b67c94" } }).png().toBuffer();
    // PNG decoders permit trailing bytes; padding exercises the exact upload limit.
    const source = Buffer.alloc(25 * 1024 * 1024);
    png.copy(source);
    const parts = new Map<number, Buffer>();
    let tokenRequests = 0;
    await page.route("**/api/articles/cover-upload", async route => {
      tokenRequests++;
      expect(route.request().postDataJSON().payload.multipart).toBe(true);
      await route.fulfill({ json: { clientToken: "vercel_blob_client_review_token" } });
    });
    await page.route("https://vercel.com/api/blob/**", async route => {
      const request = route.request();
      const action = request.headers()["x-mpu-action"];
      const pathname = new URL(request.url()).searchParams.get("pathname");
      if (action === "create") await route.fulfill({ json: { key: pathname, uploadId: "review" } });
      else if (action === "upload") {
        const number = Number(request.headers()["x-mpu-part-number"]);
        parts.set(number, request.postDataBuffer()!);
        await route.fulfill({ json: { etag: `part-${number}` } });
      } else if (action === "complete") await route.fulfill({ json: { url: sourceUrl, downloadUrl: sourceUrl, pathname, contentType: "image/png", contentDisposition: "inline" } });
      else throw new Error(`Unexpected Blob request: ${request.url()}`);
    });
    // Storage requests are stubbed: this test never uploads or saves production data.
    await page.route("**/*", async route => {
      if (route.request().resourceType() === "image") await route.fulfill({ contentType: "image/png", body: png });
      else await route.fallback();
    });
    await page.goto(path);
    await expect(page.locator(".tiptap")).toBeVisible();
    const originalContent = await page.locator('input[name="contentJson"]').inputValue();
    const workspace = page.locator(".inline-cover-workspace");
    await expect(workspace.locator(".workspace-device-switch, .inline-cover-placements")).toHaveCount(0);
    await expect(workspace.getByRole("button", { name: "Предпросмотр", exact: true })).toHaveCount(0);
    await page.locator("#coverImageUpload").setInputFiles({ name: "original.png", mimeType: "image/png", buffer: source });
    const crop = page.getByRole("dialog", { name: "Кадрирование обложки", exact: true });
    await expect(crop).toBeVisible();
    await expect(crop.locator(".reactEasyCrop_CropAreaGrid")).toBeVisible();
    expect(Buffer.concat([...parts].sort(([a], [b]) => a - b).map(([, bytes]) => bytes)).equals(source)).toBe(true);
    expect(tokenRequests).toBe(1);
    await crop.getByRole("button", { name: "Применить", exact: true }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
    for (const width of widths) {
      await page.setViewportSize({ width, height: 950 });
      await workspace.getByRole("button", { name: "Кадрировать", exact: true }).click();
      await expect(crop.locator(".reactEasyCrop_CropAreaGrid")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
      await page.screenshot({ path: `test-results/cover-upload/${mode}-crop-${width}.png` });
      await page.keyboard.press("Escape");
      await expect(page.locator("dialog[open]")).toHaveCount(0);
      expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
      await expect(workspace.getByRole("button", { name: "Кадрировать", exact: true })).toBeFocused();
      await page.evaluate(() => scrollTo(0, 0));
      await page.mouse.move(width - 10, 200);
      await page.mouse.wheel(0, 600);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    }
    // Nested discard confirmation must release both locks when the parent unmounts.
    await workspace.getByRole("button", { name: "Кадрировать", exact: true }).click();
    await crop.getByRole("button", { name: "Целиком", exact: true }).click();
    await expect(crop.locator(".cover-crop-initial-grid")).toBeVisible();
    await crop.getByRole("button", { name: "Заполнить", exact: true }).click();
    await crop.getByRole("button", { name: "Повернуть вправо" }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Отменить кадрирование?" }).getByRole("button", { name: "Продолжить", exact: true }).click();
    await expect(crop).toBeVisible();
    expect(await page.evaluate(() => document.body.style.overflow)).toBe("hidden");
    await page.keyboard.press("Escape");
    await page.getByRole("dialog", { name: "Отменить кадрирование?" }).getByRole("button", { name: "Отменить изменения", exact: true }).click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
    await expect(page.locator('input[name="contentJson"]')).toHaveValue(originalContent);
    await page.locator("#coverImageUpload").setInputFiles({ name: "too-large.png", mimeType: "image/png", buffer: Buffer.alloc(25 * 1024 * 1024 + 1) });
    await expect(page.locator("#cover-image-error")).toContainText("25 МБ");
    expect(tokenRequests).toBe(1);
  });
}

test("wide story cover uses the panorama frame and discards a replacement without publishing", async ({ page }) => {
  await login(page);
  await page.goto("/admin/articles?status=published");
  const opener = page.locator(".wide-pick").first();
  await opener.click();
  const dialog = page.locator(".wide-cover-modal[open]");
  await expect(dialog).toBeVisible();
  const png = await sharp({
    create: { width: 1600, height: 1200, channels: 3, background: "#b67c94" },
  }).png().toBuffer();
  await page.route("**/api/articles/cover-upload", route =>
    route.fulfill({ json: { clientToken: "vercel_blob_client_review_token" } }),
  );
  await page.route("https://vercel.com/api/blob/**", route =>
    route.fulfill({ json: {
      url: sourceUrl, downloadUrl: sourceUrl, pathname: "original.png",
      contentType: "image/png", contentDisposition: "inline",
    } }),
  );
  await page.route(sourceUrl, route => route.fulfill({ contentType: "image/png", body: png }));
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "original.png", mimeType: "image/png", buffer: png,
  });
  const crop = page.locator(".crop-atlas[open]");
  await expect(crop.locator(".cover-cropper-frame")).toBeVisible();
  await crop.getByRole("button", { name: "Увеличить" }).click();
  await crop.getByRole("button", { name: "Применить", exact: true }).click();
  await dialog.getByLabel("Описание изображения").fill("Panorama preview");
  await expect(dialog.getByAltText("Panorama preview")).toBeVisible();
  for (const width of widths) {
    await page.setViewportSize({ width, height: 740 });
    const frame = await dialog.locator(".wide-cover-preview").boundingBox();
    expect(frame!.width / frame!.height).toBeCloseTo(2034 / 870, 2);
    expect(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  }
  await page.keyboard.press("Escape");
  await page.getByRole("dialog", { name: "Закрыть без сохранения?" })
    .getByRole("button", { name: "Закрыть", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await expect.poll(() => page.evaluate(() => document.body.style.overflow)).not.toBe("hidden");
});
