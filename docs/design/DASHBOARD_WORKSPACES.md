# Remaining dashboard workspaces

The article and advertising workspaces remain the composition references. Overview, Analytics, Content review, Subscriptions, Distributors, Site Layout and Magazine editions extend their compact paper panels, clear hierarchy, Inter UI, Chrome Nude surfaces and shared semantic pills. Supporting explanation is available through disclosures rather than repeated introductory paragraphs.

- Overview keeps the approved line component exclusive to its article and attention rows. Publication checks link to their owning workflows.
- Analytics shows ten measured article rankings and tag bars, with exact counts and access to the full article statistics. Bars are relative to the largest displayed value, not a time trend. Measurement definitions remain available; manual display counts are excluded and overlapping tag totals are identified.
- Content review stays read-only. Findings expand into original/suggested values and field paths. Category coverage comes from the existing inventory; no editorial corrections are automated.
- Subscriptions use `q`, `status` and `channel` URL state; Distributors use `q` and `visibility`. Filter counts respect the current search/channel. Distributor results retain the 100-record limit and identify when a narrower search is needed. Status/delivery changes reuse authorized actions and shared PillSelect. Notification outcomes and manual-follow-up guidance remain available.
- Site Layout pairs structural section thumbnails with properties and the real saved-draft preview. Thumbnails are schematic, not a live content rendering. Draft/published separation, saved version checks, visibility, keyboard reorder, section recovery, publication confirmation and revision rollback retain their existing owners. History is a disclosure, opened automatically on paginated history URLs.
- Magazine editions presents the existing cover archive first. Selection, upload locking, PDF preview, original file, prepare-cover, replacement and confirmed removal remain intact. No cover assets are synthesized.

No schema change, migration, production seed, content backfill or new external service. All existing URLs, IDs, article data, issue dates, crop derivatives and upload endpoints remain compatible. Rollback is a code revert; no database rollback is needed. New optional URL filter parameters can be removed without changing stored records.

Browser verification uses explicitly guarded localhost `_test` fixtures and removes the added records afterward. PDF test bytes are fulfilled within Playwright; production uploads and email delivery are not exercised by these tests.

## Overview editorial desk

The supplied [refined Overview reference](references/journal_overview_editorial_desk_refined.html) now governs the Overview composition: a wide article workspace, a right column for attention, publication review and analytics, then four compact management modules. Inter, Chrome Nude tokens and the approved shared actions remain authoritative over the reference's illustrative serif typography and custom controls.

Article counts link to the published/draft filters. The latest edited article appears once with its existing cropped cover, full title, author and status; the next four edited articles use the Overview-only line component. Attention counts combine drafts and pending physical requests, matching the visible queue. Requests open the physical/pending subscription filter with the subscriber email. Measured views retain the all-time definition.

Management links open real advertising, archive, layout and distributor workflows. Layout thumbnails represent the published configuration, including its original-layout fallback, rather than an unpublished draft. Archive availability and missing-cover warnings remain visible. Delivery totals include active physical subscribers awaiting preparation; the action opens the existing distributor directory and its delivery controls. No fabricated sample records, cover artwork, new mutations or migrations are introduced.

Validation: lint and TypeScript; 329 unit tests passed, 2 opt-in database tests skipped; production webpack build. The focused `overview-editorial-desk.spec.ts` browser check verifies 320/375/768/1024/1440px reflow, panel containment, article and request filters, analytics navigation, and no page errors. Axe reports no serious/critical issues at 375 and 1440px. Browser checks use the existing disposable local database, without modifying its records. Screenshots are stored under ignored `test-results/overview-editorial-desk/`.
