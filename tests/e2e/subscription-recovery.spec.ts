import { test, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";

const database = process.env.LAYOUT_TEST_DATABASE_URL;
if (
  !database ||
  !["127.0.0.1", "localhost"].includes(new URL(database).hostname) ||
  !new URL(database).pathname.endsWith("_test")
) {
  throw new Error(
    "Subscription recovery checks require an explicit disposable localhost _test database.",
  );
}

const evidenceDirectory = `/tmp/journal-redesign/subscription-recovery-${process.env.JOURNAL_TEST_BROWSER || "chromium"}`;

test("print form keeps drafts, associates help and fresh errors, and focuses corrections", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 844 });
  await page.goto("/subscribe", { waitUntil: "networkidle" });
  const email = page.locator("#subscription-email");
  await expect(email).toHaveAttribute(
    "aria-describedby",
    "subscription-email-help",
  );
  await expect(page.locator("#subscription-address-line2")).toHaveAttribute(
    "aria-describedby",
    "subscription-address-line2-help",
  );
  await expect(page.locator("#subscription-email-consent")).toHaveAttribute(
    "aria-describedby",
    "subscription-email-consent-help",
  );
  await expect(
    page.getByRole("combobox", { name: "Number of copies", exact: true }),
  ).toHaveAttribute("aria-describedby", "subscription-copies-help");
  await page
    .locator("#subscription-organization-name")
    .fill("Local draft only");
  await page.locator("#subscription-contact-person").fill("Local reader");
  await email.fill("invalid-before-submit");
  await page
    .getByRole("tab", { name: "School / company", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "School / company", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#subscription-contact-person")).toHaveValue(
    "Local reader",
  );
  await expect(email).toHaveValue("invalid-before-submit");
  await page
    .locator("#subscription-organization-name")
    .fill("Separate school draft");
  await page.getByRole("tab", { name: /Individual/ }).click();
  await expect(page.getByRole("tab", { name: /Individual/ })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.locator("#subscription-panel")).not.toContainText(
    "Cancel at any time",
  );
  await expect(page.locator("#subscription-panel")).not.toContainText(
    "Issues and news by email",
  );
  await expect(
    page
      .locator("#subscription-panel")
      .getByRole("link", { name: "View distribution directory" }),
  ).toHaveAttribute("href", "/where-to-find");
  await page.getByRole("tab", { name: "Salon", exact: true }).click();
  await expect(page.locator("#subscription-organization-name")).toHaveValue(
    "Local draft only",
  );
  await expect(page.locator("#subscription-contact-person")).toHaveValue(
    "Local reader",
  );
  await page
    .getByRole("button", { name: "Request salon copies", exact: true })
    .click();
  const summary = page.getByRole("alert", { name: "Request needs correction" });
  await expect(summary).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(email).toHaveAttribute(
    "aria-describedby",
    "subscription-email-error",
  );
  await summary
    .getByRole("link", { name: "Enter a valid email address." })
    .click();
  await expect(email).toBeFocused();
  await email.fill("still-invalid-after-edit");
  await expect(email).toHaveAttribute("aria-invalid", "false");
  await page
    .getByRole("button", { name: "Request salon copies", exact: true })
    .click();
  await expect(summary).toBeFocused();
  await expect(email).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#subscription-email-error")).toHaveText(
    "Enter a valid email address.",
  );
  await expect(email).toHaveValue("still-invalid-after-edit");
  await expect(page.locator("#subscription-organization-name")).toHaveValue(
    "Local draft only",
  );
  await page
    .getByRole("tab", { name: "School / company", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "School / company", exact: true }),
  ).toHaveAttribute("aria-selected", "true");
  await expect(page.locator("#subscription-organization-name")).toHaveValue(
    "Separate school draft",
  );
  await expect(email).toHaveValue("still-invalid-after-edit");
});

test("print request has compact readable geometry and truthful recovery actions", async ({
  page,
}) => {
  await mkdir(evidenceDirectory, { recursive: true });
  const measurements: unknown[] = [];
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/subscribe", { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    const geometry = await page.evaluate(() => {
      const title = document.querySelector("main h1")!;
      const input = document.querySelector("#subscription-organization-name")!;
      const style = getComputedStyle(title);
      return {
        width: innerWidth,
        documentWidth: document.documentElement.scrollWidth,
        firstInputY: input.getBoundingClientRect().top + scrollY,
        titleSize: parseFloat(style.fontSize),
        titleLeading: parseFloat(style.lineHeight),
        surface: getComputedStyle(document.querySelector("main")!)
          .backgroundColor,
      };
    });
    expect(geometry.documentWidth).toBeLessThanOrEqual(width);
    expect(geometry.titleLeading / geometry.titleSize).toBeGreaterThanOrEqual(
      1.05,
    );
    if (width <= 375) expect(geometry.firstInputY).toBeLessThan(1200);
    expect(geometry.surface).toBe("rgb(251, 247, 244)");
    measurements.push(geometry);
    await page.screenshot({
      path: `${evidenceDirectory}/subscribe-${width}.png`,
      fullPage: true,
    });
  }
  await expect(
    page.getByRole("link", { name: "Request copies", exact: true }),
  ).toHaveAttribute("href", "#print-request");
  // The approved disposable database has no edition; populated offer is covered by the pure availability test.
  await expect(
    page.getByRole("link", { name: "Read the latest stories", exact: true }),
  ).toHaveAttribute("href", "/articles");
  await expect(
    page.getByRole("link", { name: "See the current issue", exact: true }),
  ).toHaveCount(0);
  await writeFile(
    `${evidenceDirectory}/geometry.json`,
    JSON.stringify(measurements, null, 2),
  );
});
