import { createDefaultCrop } from "@/features/articles/lib/cover-image-settings";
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
        /Сессия завершена/,
      );
      assert.equal(
        (await client`select count(*)::int as count from site_page_layouts`)[0]
          .count,
        0,
      );
      const articles = defaultLayout("articles");
      const articlesDraft = {
        ...articles,
        sections: [...articles.sections, createSection("advertiseCTA", 1)],
      };
      const articlesSaved = await executeLayoutCommand(
        store,
        { kind: "save", expectedVersion: 0, config: articlesDraft },
        true,
        inventory,
      );
      assert.equal(articlesSaved.version, 1);
      assert.deepEqual(await store.readPublished(articles), articles);
      await executeLayoutCommand(
        store,
        {
          kind: "publish",
          pageKey: "articles",
          expectedVersion: 1,
          summary: "Stories composition",
        },
        true,
        inventory,
      );
      assert.equal((await store.readPublished(articles)).sections.length, 2);
      assert.equal((await store.read(fallback)).version, 0);
      const articlesHistory = await store.revisions(0, "articles");
      await assert.rejects(
        () =>
          executeLayoutCommand(
            store,
            {
              kind: "rollback",
              pageKey: "home",
              expectedVersion: 0,
              revisionId: articlesHistory[0].id,
              summary: "Cross page denied",
            },
            true,
            inventory,
          ),
        /больше недоступна/,
      );
      await client`delete from site_layout_revisions where page_key = 'articles'`;
      await client`delete from site_page_layouts where page_key = 'articles'`;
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
        /События/,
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
      // A one-click selection publishes only the feature and keeps unrelated
      // draft edits private. An unpublished story cannot win the row lock.
      await client`delete from site_layout_revisions`;
      await client`delete from site_page_layouts`;
      const base: SitePageLayout = {
        ...fallback,
        sections: [createSection("featureIssue", 0)],
      };
      base.sections[0].enabled = true;
      const editing = structuredClone(base);
      editing.sections[0].copy.title = "Private title";
      await store.mutate(
        { kind: "save", config: editing },
        0,
        base,
        async () => {},
      );
      const [story] =
        await client`insert into articles(title,slug,category,author) values ('Feature',${crypto.randomUUID()},'Beauty','Integration') returning id`;
      try {
        const cover = {
          src: "/original.webp", url: "/panorama.webp", alt: "Wide cover",
          crop: createDefaultCrop(90), artwork: false,
        };
        const select = (version: number) =>
          store.mutate(
            { kind: "feature", articleId: story.id, cover, summary: "Choose feature" },
            version,
            base,
            async () => {},
          );
        await assert.rejects(() => select(1), /не опубликована/);
        await client`update articles set status='published',published_at=now() where id=${story.id}`;
        const picked = await select(1);
        assert.equal(picked.version, 2);
        assert.equal(picked.draft.sections[0].copy.title, "Private title");
        assert.notEqual(
          picked.published.sections[0].copy.title,
          "Private title",
        );
        assert.deepEqual(picked.published.sections[0].contentSource.ids, [
          story.id,
        ]);
        assert.deepEqual(picked.draft.sections[0].contentSource.ids, [
          story.id,
        ]);
        await assert.rejects(() => select(1), /изменён/);
        const cleared = await store.mutate(
          { kind: "feature", articleId: null, summary: "Automatic" },
          2,
          base,
          async () => {},
        );
        assert.equal(
          cleared.published.sections[0].contentSource.mode,
          "latest",
        );
        assert.deepEqual(cleared.published.sections[0].contentSource.ids, []);
        assert.equal((await store.revisions()).length, 3);
        await store.mutate(
          { kind: "feature", articleId: story.id, summary: "Re-select" },
          3, base, async () => {},
        );
        const [saved] = await client`select cover from article_wide_covers where article_id=${story.id}`;
        assert.deepEqual(saved.cover, cover);
        await assert.rejects(() => store.mutate(
          { kind: "feature", articleId: story.id, cover: null, summary: "Failed change" },
          4, base, async () => { throw new Error("Rejected"); },
        ), /Rejected/);
        assert.equal((await client`select * from article_wide_covers where article_id=${story.id}`).length, 1);
      } finally {
        await client`delete from articles where id=${story.id}`;
      }
    } finally {
      await client.end();
    }
  },
);
