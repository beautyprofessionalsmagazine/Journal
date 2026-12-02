import { test } from "node:test";
import assert from "node:assert/strict";
import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { createLayoutStore } from "./store";
import { executeLayoutCommand } from "./service";
import {
  createSection,
  defaultLayout,
  type LayoutInventory,
  type SitePageLayout,
} from "../lib/registry";
const url = process.env.LAYOUT_TEST_DATABASE_URL;
test(
  "Postgres draft, authorization, atomic publish, conflicts and revision rollback",
  { skip: !url },
  async () => {
    const parsed = new URL(url!);
    assert.ok(
      ["127.0.0.1", "localhost"].includes(parsed.hostname) &&
        parsed.pathname.endsWith("_test"),
      "Integration tests require an explicitly named local _test database.",
    );
    const client = postgres(url!, { prepare: false, max: 4 });
    const store = createLayoutStore(drizzle(client));
    const inventory: LayoutInventory = {
      articles: [],
      issues: [],
      partnerCount: 0,
      distributionCount: 0,
    };
    const fallback: SitePageLayout = {
      pageKey: "home",
      schemaVersion: 1,
      hiddenNavigation: [],
      sections: [createSection("hero", 0)],
    };
    try {
      await client`delete from site_layout_revisions`;
      await client`delete from site_page_layouts`;
      assert.equal((await store.read(fallback)).version, 0);
      await assert.rejects(
        () =>
          executeLayoutCommand(
            store,
            { kind: "save", expectedVersion: 0, config: fallback },
            false,
            inventory,
          ),
        /session has expired/,
      );
      assert.equal(
        (await client`select count(*)::int as count from site_page_layouts`)[0]
          .count,
        0,
      );
      const about = defaultLayout("about");
      const aboutDraft = {
        ...about,
        sections: [...about.sections, createSection("advertiseCTA", 1)],
      };
      const aboutSaved = await executeLayoutCommand(
        store,
        { kind: "save", expectedVersion: 0, config: aboutDraft },
        true,
        inventory,
      );
      assert.equal(aboutSaved.version, 1);
      assert.deepEqual(await store.readPublished(about), about);
      await executeLayoutCommand(
        store,
        {
          kind: "publish",
          pageKey: "about",
          expectedVersion: 1,
          summary: "About composition",
        },
        true,
        inventory,
      );
      assert.equal((await store.readPublished(about)).sections.length, 2);
      assert.equal((await store.read(fallback)).version, 0);
      const aboutHistory = await store.revisions(0, "about");
      await assert.rejects(
        () =>
          executeLayoutCommand(
            store,
            {
              kind: "rollback",
              pageKey: "home",
              expectedVersion: 0,
              revisionId: aboutHistory[0].id,
              summary: "Cross page denied",
            },
            true,
            inventory,
          ),
        /no longer available/,
      );
      await client`delete from site_layout_revisions where page_key = 'about'`;
      await client`delete from site_page_layouts where page_key = 'about'`;
      const draft = structuredClone(fallback);
      draft.sections[0].copy.title = "Integration draft";
      const saved = await executeLayoutCommand(
        store,
        { kind: "save", expectedVersion: 0, config: draft },
        true,
        inventory,
      );
      assert.equal(saved.version, 1);
      assert.equal(saved.draft.sections[0].copy.title, "Integration draft");
      assert.notEqual(
        saved.published.sections[0].copy.title,
        "Integration draft",
      );
      const published = await executeLayoutCommand(
        store,
        { kind: "publish", expectedVersion: 1, summary: "First publication" },
        true,
        inventory,
      );
      assert.equal(
        published.published.sections[0].copy.title,
        "Integration draft",
      );
      assert.equal((await store.revisions()).length, 2);
      const attempts = await Promise.allSettled([
        executeLayoutCommand(
          store,
          { kind: "save", expectedVersion: 2, config: fallback },
          true,
          inventory,
        ),
        executeLayoutCommand(
          store,
          { kind: "save", expectedVersion: 2, config: draft },
          true,
          inventory,
        ),
      ]);
      assert.equal(attempts.filter((r) => r.status === "fulfilled").length, 1);
      assert.equal(attempts.filter((r) => r.status === "rejected").length, 1);
      const unavailable = structuredClone(fallback);
      const event = createSection("events", 1);
      event.enabled = true;
      unavailable.sections.push(event);
      await executeLayoutCommand(
        store,
        { kind: "save", expectedVersion: 3, config: unavailable },
        true,
        inventory,
      );
      await assert.rejects(
        () =>
          executeLayoutCommand(
            store,
            {
              kind: "publish",
              expectedVersion: 4,
              summary: "Invalid publication",
            },
            true,
            inventory,
          ),
        /Events/,
      );
      assert.equal((await store.read(fallback)).version, 4);
      assert.equal(
        (await store.read(fallback)).published.sections[0].copy.title,
        "Integration draft",
      );
      assert.equal((await store.revisions()).length, 2);
      await assert.rejects(
        () =>
          store.mutate(
            { kind: "publish", summary: "Injected failure" },
            4,
            fallback,
            async () => {
              throw new Error("Injected transaction failure");
            },
          ),
        /Injected/,
      );
      assert.equal((await store.read(fallback)).version, 4);
      const baseline = (await store.revisions()).find((r) => r.version === 0)!;
      const restored = await executeLayoutCommand(
        store,
        {
          kind: "rollback",
          expectedVersion: 4,
          revisionId: baseline.id,
          summary: "Restore baseline",
        },
        true,
        inventory,
      );
      assert.equal(restored.version, 5);
      assert.equal(restored.published.sections[0].copy.title, undefined);
      assert.deepEqual(restored.draft, restored.published);
      assert.equal((await store.revisions()).length, 3);
      await client`update site_page_layouts set draft = '{}'::jsonb where page_key = 'home'`;
      assert.deepEqual(await store.readPublished(fallback), restored.published);
      await assert.rejects(() =>
        executeLayoutCommand(
          store,
          {
            kind: "save",
            expectedVersion: 5,
            config: {
              ...fallback,
              sections: [
                {
                  ...fallback.sections[0],
                  copy: { ctaHref: "javascript:alert(1)" },
                },
              ],
            },
          },
          true,
          inventory,
        ),
      );
    } finally {
      await client.end();
    }
  },
);
