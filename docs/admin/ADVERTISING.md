# Advertising and editorial release

## Editor guide

Site Layout retains **Magazine introduction** and **Editorial feature**. Use each section's visibility checkbox to disable it without deleting settings. Reorder by dragging the handle, or focus it and use Alt+ArrowUp / Alt+ArrowDown. Choose a composition and real story source. Save draft, inspect the saved preview (Configure / Preview on narrow screens), then Publish saved draft with a summary. Default layout is distinguished from published revisions. Restore previous revisions from history. Drafts never appear on the public route.

Advertising → Создать кампанию opens five steps. Upload or reuse the three banners, enter an HTTPS link, CTA and alternative text, then choose rotation or ready-only publication. Review rights, readability and flashing. Draft saves keep the live version intact. The private website preview uses the saved version. The overview controls seconds, order, removal, activation, duplication and archive. Concurrent changes require reloading after copying unsaved edits.

The article editor's Preview current draft validates and stores a private one-hour snapshot, then offers Open private preview. It renders the real article template and current unsaved content. It requires an admin session, is private/no-store/noindex, and never records article views. Back to articles preserves the originating URL filters.

Magazine editions: upload → review PDF → publish. Publication prepares and stores a static first-page cover. For existing editions use Prepare static cover. Missing covers show a stable edition label; no homepage PDF rendering occurs. Existing PDF sources and the mobile reader remain unchanged.

Content review at `/admin/content-review` is read-only. It retains original values alongside exact, narrow byline/email proposals and flags ambiguous citations and image purposes for human review. No historical article is rewritten. The canonical publication ISSN stays in `shared/seo/site.ts`. Taxonomy proposals preserve existing URLs.

## Product media limits

Journal's direct-asset MVP accepts JPG/JPEG, PNG, WebP, AVIF and animated GIF images; MP4 H.264 with optional AAC audio; WebVTT captions. Maximum upload is 4 MiB, below the hosting request limit. Images are limited to 4000px per side / 16 million decoded pixels; GIFs to 100 frames and 30 seconds. Video is limited to 1920×1080, 30 seconds and 4 MiB. No automatic video transcoding, WebM, HTML, ZIP or SVG creatives are supported. Originals are retained; only a GIF static WebP fallback and issue cover are generated. FFmpeg/FFprobe validate actual video decoding and codecs. All media uploads and campaign changes require server authorization.

Campaigns require three horizontal images. Above the masthead use 728×90 or 970×90. Between sections and inside articles use 970×250. Below 640px every slot uses 320×100 or 320×50. Uploaded pixel dimensions must match exactly. GIFs require a static fallback. Legacy video, captions and other sizes remain in storage.

## Serving and measurement

All configured positions share the published loop. The server stores the current campaign and its expiry in a short-lived snapshot derived from the database order, per-campaign durations and UTC. Replicas compute the same phase without writes on impressions. Public banners and the live admin view synchronize on load, tab return and every 15 seconds. A schedule change refreshes the plan. Hidden tabs rejoin the current turn. Reduced motion uses static fallbacks. The top placement shows the disclosure and advertiser. Public banners rotate automatically without playback controls.


Each eligible campaign and slot receives a signed token expiring after 24 hours. The endpoint checks the campaign version and active state. Each campaign gets a random page-scoped ID for deduplication, even when files are reused. Delivery requires loaded artwork in view and a visible tab. Viewability requires at least 50% visibility for a continuous second. Turning the page, switching artwork and leaving the viewport reset observation. Clicks are best effort and never block navigation. Private previews never measure ads. Aggregated reports retain historical video events and rolling 7/30/90-day periods.

Rotation uses additive JSON fields with defaults. For rollback and legacy records see [Advertising workspace](../design/ADVERTISING_WORKSPACE.md).

## Deployment and rollback

No production migration or content change was performed by this task. Back up the target and review additive SQL `0008` through `0012`; the remote database also needs its existing dated-edition migration if still legacy. Apply the repository migration chain with the confirmed target's DATABASE_URL. Do not apply a local test URL to production or copy local fixture campaigns. Public advertising fails closed to no ads until storage is ready; admin exposes setup failure.

Configure existing Blob credentials, administrator credential, optional independent AD_MEASUREMENT_SECRET, and email delivery separately. Package tracing must include `ffmpeg-static`, `ffprobe-static`, `@napi-rs/canvas` and `pdfjs-dist`; check the deployment's CPU architecture and function runtime. If video decoding is unavailable, upload rejects video with an explicit capability error. No unvalidated video is published. `JOURNAL_LOCAL_MEDIA_DIR` is test-only: it requires a localhost database whose name ends in `_test`. Never configure it on production.

Rollback application code while retaining all additive tables and immutable layout/campaign history. Old code ignores new tables. Do not drop tables or restore old article content to roll back UI. Static covers for historical editions require the explicit Prepare action after deployment. Notification outcomes are recorded prospectively; legacy delivery cannot be reconstructed. Failed/skipped notifications remain in the admin follow-up queue with manual contact recovery; verify provider history before resending.

Approved privacy/user-agreement copy remains an existing release blocker. Editorial approval is still required for historical bylines, image descriptions, portrait removals, taxonomy and citation corrections. This release does not invent legal copy or perform those content mutations.

Dependency release gate: the existing lockfile reports 39 production advisories (29 moderate, 9 high, 1 critical), unchanged from the starting branch. No newly vulnerable package was introduced. Review the recorded framework/editor/Blob dependency advisories and test their upgrades before a production release; the audit's suggested forced Blob downgrade was not applied. See `docs/verification/advertising-release/dependency-audit.json`.

### Top banner edge metadata

Review and apply additive migration `0021_ad_asset_edges.sql` before running the backfill. A missing table or missing pair leaves the original creative available on a dark velvet band. New uploads sample the outer two columns on each side of the first frame. Top and phone banners use median edge colors even for textured edges. The banner extends a narrow strip of the image into each margin and fades it into that color. Transparent edges stay unknown. Other formats also reject edges with a channel standard deviation above 12. Video and captions have no edge colors.

With Node 22.18+ and an explicit `DATABASE_URL`, run `node scripts/backfill-ad-edges.mjs` for a read-only report. On a disposable localhost `_test` database, also set `JOURNAL_LOCAL_MEDIA_DIR` to the fixture directory. For a library with textured artwork, pass `--include-textured` to use median colors even when the edge varies. Transparent edges still stay unknown. Use the same sampling flags for the dry run and the write. After checking the target and counts, append `--apply` to insert missing rows. The command reads only stored images, skips existing metadata including sampled nulls, and leaves failed reads eligible for retry. It exits nonzero on failure. Rerun to verify zero missing images. Original files, campaigns and historical events are unchanged.

For rollback, redeploy the previous application and retain the side table. Older versions ignore it. Repeat the backfill after upgrading again to cover uploads made during rollback.
