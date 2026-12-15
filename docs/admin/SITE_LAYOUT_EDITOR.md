> The website-wide workbench supersedes the homepage-only UI described below. See [SITE_LAYOUT_WORKBENCH.md](SITE_LAYOUT_WORKBENCH.md) for current scope, architecture and compatibility. The save/publish/restore and authorization contracts remain in force.

# Site Layout Editor

Scope: /admin/site-layout manages pageKey home. Typed allowlisted registry owns schema, variants, editor fields, availability and server renderer dispatch. No arbitrary HTML/CSS, SQL, script or external URLs. Article selections reference real IDs; only published articles may render. Issue selections resolve existing Lookbook records. Events remain unavailable until a real source exists.

Persistence: site_page_layouts stores independent draft/published JSON, schema version, monotonic edit version and publication metadata. site_layout_revisions stores immutable publication snapshots, actor and summary. Existing authentication is a shared admin credential: actor is “Administrator”, never an invented individual identity.

Lifecycle: edit locally → save draft with expected version → authenticated saved-draft preview → publish saved draft atomically → append revision and invalidate home/layout. A failed save/publish preserves previous published state. Concurrent writes compare-and-swap version under row lock. Rollback restores a prior published revision atomically as a new revision, leaving history intact. It also replaces the draft, with explicit confirmation. Public reads only published; preview route explicitly checks auth, is dynamic/private/noindex/no-store, and uses the same renderer.

Editor: list + inspector; drag handle with Alt+ArrowUp / Alt+ArrowDown keyboard reordering; visibility; singleton sections cannot duplicate; story modules may duplicate with unique IDs. Library reports real content prerequisites. Section copy/variant/surface/limit/selection/filter are schema constrained. Unsaved changes warn on navigation; failures retain input. Preview at desktop/tablet/mobile uses saved draft, labeled accordingly. Publication requires a change summary; history shows time, actor and summary. Warnings distinguish hidden/unavailable content and missing images.

Migration: generate additive Drizzle migration after 0007. Test against a new disposable local Postgres instance before deployment. Back up the target database, review generated SQL, then run npm run db:migrate during deployment. Do not run it against production from an agent task. Before migration the public site serves validated defaults; editor explains migration required and disables writes. No existing tables or content are modified. To roll back application code, leave new tables in place (old code ignores them); retain revision data. Do not drop tables to roll back a visual release.

Validation: reject unknown keys/types, unsafe copy/links, duplicate IDs/orders, invalid variants/counts, excessive sections, unavailable enabled modules on publish, or all-disabled compositions. Hidden unsupported modules can remain in drafts. Publication never fetches client URLs. Defaults are evaluated against actual inventory. Cache invalidation follows successful commit; if invalidation fails report committed status truthfully. History rollback revalidates current availability to avoid republishing stale/unpublished references.

The implemented migration is `drizzle/0008_site_layout_editor.sql`. Run it through `npm run db:migrate`; the existing schema glob discovers the new feature schema automatically. Initial defaults are stored on the first mutation, with an immutable system revision zero. Drafts do not create public revisions. Publication and restoration do. Revision history displays 20 entries per page.

For local validation, migrate an isolated database whose name ends in `_test`, then set both `LAYOUT_TEST_DATABASE_URL` and `ARTICLE_VIEWS_TEST_DATABASE_URL` to its local connection URL when running `npm test`. For browser validation, start the app with a separate disposable local database and local test admin password, then run `JOURNAL_TEST_URL=http://localhost:3108 JOURNAL_TEST_ADMIN_PASSWORD=<local-test-password> npx playwright test`. Browser tests publish/restore compositions: never point the test app at a production database, even when its HTTP server is on localhost.

The introduction and editorial feature are preserved, non-removable capabilities in the editor. Clear either row's **Visible** checkbox to disable it without losing its copy, story selection, composition or crop references; check it again to restore it. Save draft and then Publish saved draft are separate. Version-zero rows say Default layout. The default opening is compact introduction + lead and supporting stories, with topics/latest earlier. Desktop places the saved preview beside controls; below 1200px, Configure / Preview switches the workspace without losing section selection. Advertising placements reference stable section IDs and skip hidden/unavailable sections.

## Homepage advertising

**Над шапкой главной** controls the top banner independently. Automatic placement uses eligible breaks in reading order. Choose **Добавить рекламу** between visible sections to switch to manual placement, or **Удалить рекламу** to remove a break. Undo restores the working configuration. Use drag or Alt+Arrow to move a block. The opening Hero and About stay together, including when intervening sections are hidden or unavailable. A standalone block needs content on both sides. The server checks gaps on publication and skips invalid gaps at runtime.

All eligible positions are filled. Hero and About, Partners and Printed Copies, and Printed Copies and Advertising stay together. The workbench offers Home, the shared article template, Stories and individual category pages. Other published pages remain readable. Listing templates can show a banner after their content. Each template controls its own header.

The TipTap megaphone toggles a marker after the current top-level block. Markers can be moved individually. Automatic counts distribute ads by word count at distinct safe paragraph boundaries. A single footer position is the fallback when there is no safe break. Zero suppresses body ads independently of the header. A published article template count overrides article settings. Explicit section placements without a count also supersede body settings.

Compatibility requires a reader that accepts multiple top-level adBreak nodes and the optional articleAdCount and listingAd settings. Before rolling back to an older validator, restore compatible layout revisions with this release and retain the current multiple-marker validator. Never delete markers from historical content to accommodate older code.

## Article row controls

The wide-section action updates only the enabled homepage featureIssue selection under the existing layout version lock. It writes a publication revision. An independent pending selection in a saved draft remains unchanged. All other draft fields stay private. Deselect to restore automatic allocation. The wide selection takes precedence over duplicate story picks.

Review and apply additive migration 0019 before enabling article settings. It creates article_ad_settings and records manual mode for existing top-level ad markers. No article or timestamp is updated. New rows default to one automatic body ad. Each article's maximum is its number of safe breaks, with a one-position footer fallback. Manual mode keeps the last automatic count. Before migration the public reader retains the original marker-aware default and the table disables writes. For rollback leave the new table intact. Earlier application code ignores the settings.

### Wide story covers

Apply additive migration `0020_article_wide_covers` before enabling custom panorama saves. The table associates one original, crop and 2034 × 870 derivative with each article ID. Publishing a cover and selecting its story share one version-checked transaction. Switching stories, choosing automatic placement and rolling back the layout retain each article’s most recent wide cover. Removing the override restores the standard article image. The other placements and editorial timestamps stay unchanged.

Before migration the existing selection and standard image fallback remain usable. To roll back, revert the code and retain the table and media for forward compatibility. No backfill is required.
