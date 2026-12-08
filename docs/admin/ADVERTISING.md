# Advertising and editorial release

## Editor guide

Site Layout retains **Magazine introduction** and **Editorial feature**. Use each section's visibility checkbox to disable it without deleting settings. Reorder by dragging the handle, or focus it and use Alt+ArrowUp / Alt+ArrowDown. Choose a composition and real story source. Save draft, inspect the saved preview (Configure / Preview on narrow screens), then Publish saved draft with a summary. Default layout is distinguished from published revisions. Restore previous revisions from history. Drafts never appear on the public route.

Advertising → Create campaign: name the campaign and advertiser, choose one of four formats, upload or reuse assets, enter an HTTPS destination and descriptive alternative text, choose stable placements and optional targets, then enter UTC start/end. Save draft to preserve work. Draft changes to an active campaign do not change public delivery. Preview the saved campaign in the actual homepage or a matching article at desktop/mobile widths. Preview explains selection under competing campaigns and the two-unit cap. Review artwork, rights, flashing and captions before Publish / Schedule. Pause immediately stops new delivery; Archive retains assets and history. Duplicate creates a draft. Concurrent edits require reload; local edits remain available to copy.

The article editor's Preview current draft validates and stores a private one-hour snapshot, then offers Open private preview. It renders the real article template and current unsaved content. It requires an admin session, is private/no-store/noindex, and never records article views. Back to articles preserves the originating URL filters.

Magazine editions: upload → review PDF → publish. Publication prepares and stores a static first-page cover. For existing editions use Prepare static cover. Missing covers show a stable edition label; no homepage PDF rendering occurs. Existing PDF sources and the mobile reader remain unchanged.

Content review at `/admin/content-review` is read-only. It retains original values alongside exact, narrow byline/email proposals and flags ambiguous citations and image purposes for human review. No historical article is rewritten. The canonical publication ISSN stays in `shared/seo/site.ts`. Taxonomy proposals preserve existing URLs.

## Product media limits

Journal's direct-asset MVP accepts JPG/JPEG, PNG, WebP, AVIF and animated GIF images; MP4 H.264 with optional AAC audio; WebVTT captions. Maximum upload is 4 MiB, below the hosting request limit. Images are limited to 4000px per side / 16 million decoded pixels; GIFs to 100 frames and 30 seconds. Video is limited to 1920×1080, 30 seconds and 4 MiB. No automatic video transcoding, WebM, HTML, ZIP or SVG creatives are supported. Originals are retained; only a GIF static WebP fallback and issue cover are generated. FFmpeg/FFprobe validate actual video decoding and codecs. All media uploads and campaign changes require server authorization.

Geometry presets: top 728×90 or 970×90 plus separate mobile 320×50/100; section 970×250 plus mobile 300×250; inline 300×250; video 16:9 plus static poster. Publication validates the corresponding aspect-ratio bands, allowing proportionate high-resolution artwork. Artwork uses contain. Meaningful video audio requires synchronized captions; transcript is supplementary. Human review is required for rights, flashing and meaning, which decoders cannot establish.

## Serving and measurement

One request-scoped page plan owns all formats and the two-unit ceiling, including house/event promotions. Slot order is top, then stable homepage section order or safe article breaks. Within a slot, highest priority wins, then earliest start, then campaign ID. Campaigns cannot repeat on a page. Targets intersect. Times are UTC, start inclusive and end exclusive. Safe article breaks use top-level paragraph boundaries after at least 250 words with 100 words remaining, never inside a nested list/quote/table or between media and caption/heading and first paragraph.

Public pages read eligibility on every request; there is no cross-request campaign cache. The public template remounts on route navigation so one page scope cannot retain a prior route's placements. Pause/expiry affect new requests immediately. Already open expired units retain their geometry and show an ended message; campaigns never rotate while reading. Top units scroll away above a sticky masthead. Missing media retains geometry with a destination recovery link.

Events are aggregate internal measurements: delivered (decoded artwork/poster intersects a visible viewport), continuously viewable, click, video play and completion. Viewable means ≥50% for 1 continuous second, or 2 for video, in a visible tab. Leaving view/backgrounding resets timers and pauses video. Database uniqueness deduplicates each event type by random per-page ID + creative + slot. Signed delivery tokens restrict submissions to server-issued campaigns/versions and expire within 24 hours or campaign end. No cross-site IDs, IP storage, cookies or advertiser pixels are introduced. IDs relate only to a page activation; reporting exposes aggregate counts. Metrics are best-effort and not fraud-proof, certified or guaranteed billable impressions. Errors never block navigation. Reports offer rolling 7/30/90 days; click rate = clicks / delivered. Article traffic remains all-time because historical events do not exist.

## Deployment and rollback

No production migration or content change was performed by this task. Back up the target and review additive SQL `0008` through `0012`; the remote database also needs its existing dated-edition migration if still legacy. Apply the repository migration chain with the confirmed target's DATABASE_URL. Do not apply a local test URL to production or copy local fixture campaigns. Public advertising fails closed to no ads until storage is ready; admin exposes setup failure.

Configure existing Blob credentials, administrator credential, optional independent AD_MEASUREMENT_SECRET, and email delivery separately. Package tracing must include `ffmpeg-static`, `ffprobe-static`, `@napi-rs/canvas` and `pdfjs-dist`; check the deployment's CPU architecture and function runtime. If video decoding is unavailable, upload rejects video with an explicit capability error. No unvalidated video is published. `JOURNAL_LOCAL_MEDIA_DIR` is test-only: it requires a localhost database whose name ends in `_test`. Never configure it on production.

Rollback application code while retaining all additive tables and immutable layout/campaign history. Old code ignores new tables. Do not drop tables or restore old article content to roll back UI. Static covers for historical editions require the explicit Prepare action after deployment. Notification outcomes are recorded prospectively; legacy delivery cannot be reconstructed. Failed/skipped notifications remain in the admin follow-up queue with manual contact recovery; verify provider history before resending.

Approved privacy/user-agreement copy remains an existing release blocker. Editorial approval is still required for historical bylines, image descriptions, portrait removals, taxonomy and citation corrections. This release does not invent legal copy or perform those content mutations.

Dependency release gate: the existing lockfile reports 39 production advisories (29 moderate, 9 high, 1 critical), unchanged from the starting branch. No newly vulnerable package was introduced. Review the recorded framework/editor/Blob dependency advisories and test their upgrades before a production release; the audit's suggested forced Blob downgrade was not applied. See `docs/verification/advertising-release/dependency-audit.json`.
