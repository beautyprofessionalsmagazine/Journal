# Admin ribbon and editorial workflow verification

Implemented from the supplied admin brief and reference 05. The preserved HTML is in `docs/design/references/journal-admin-visual-reference.html`; architecture and route behavior are documented in `docs/design/ADMIN_RIBBON.md`.

## Delivered

- Light masthead, eight distinct icon tiles, contextual tabs, touch workspace switcher, delayed disclosure popups, verified Create actions, command search and real logout.
- Compact article resume panels, thumbnail library, edit/live icon actions and inline measured/displayed view settings with shared authorized persistence.
- Shared article/campaign section navigation, focus chrome cleanup without remounting TipTap, grouped campaign slot cards and concise work queues.
- Saved-page campaign candidate diagnostics use the actual public planner. Candidates remain separate from rendered ads; competing campaigns, targeting, schedules and the two-unit/one-campaign limits remain authoritative.

## Routes and actions

| Section | Existing destination | Shortcuts |
| --- | --- | --- |
| Overview | `/admin` (exact) | Direct only |
| Articles | `/admin/articles` | All, draft, published, statistics, create |
| Site Layout | `/admin/site-layout` | Direct only |
| Magazine editions | `/admin/lookbook` | Direct only |
| Subscriptions | `/admin/subscriptions` | Direct only |
| Distributors | `/admin/distributors` | Direct only |
| Advertising | `/admin/advertising` | Campaigns, assets, placements, calendar, analytics, create |
| Analytics | `/admin/analytics` | Direct only |

Nested routes highlight their section. Shortcut filter changes reset pagination. Article edit URLs preserve the encoded library state. Advertising shortcuts reuse the existing URL builder. Account exposes the shared authenticated logout action; there is no fabricated individual profile.

## Evidence

- Lint: passed without warnings (`lint.log`). TypeScript: passed (`typecheck.log`).
- Unit suite: 303 tests, 301 passed, 2 opt-in database tests skipped (`unit-summary.txt`). The relevant view-count database test was then run explicitly against `journal_articles_unit_test` and passed: 50 concurrent increments, retained manual override, unchanged editorial date/content and database constraints (`view-integration.log`). The unrelated Site Layout integration test was not enabled during this phase.
- Chromium: 30 browser tests passed (`browser-tests.log`). Widths: 320, 360, 375, 390, 768, 1024, 1280, 1440. Includes keyboard/hover/touch disclosures, Escape/focus return, command search, reduced motion, URL state, inline view validation/save/cancel, stable TipTap node/undo, draft save, error recovery, crop dialog, previews and all five advertising tabs. Axe checks at 375/1440 found no serious/critical violations.
- Campaign lifecycle: 2 additional browser tests passed for local upload, save, publish, preview isolation, measurement, pause, conflict, duplicate, archive and history (`campaign-lifecycle.log`).
- Optimized production build passed (`build.log`). Production browser checks passed for library and both editors at 320/375/768/1024/1440, plus five advertising tabs. Search/view dialogs cleaned up body scrolling. Private preview returned no-store/noindex and redirected anonymous requests (`production-browser.json`).
- Initial browser findings were fixed: narrow campaign navigation overflow, view-count accessible names, and shortcut-hint label mismatch. Test output directories were separated to avoid concurrent trace-file collisions.

All mutations used guarded disposable localhost databases. New dedicated fixtures clean up their own IDs. Temporary campaign upload/release records were removed after checks. No production content or database was mutated, no migration/runtime dependency was added, and nothing was pushed.

## Screenshots

Captures are local, ignored verification artifacts under `test-results/admin-ribbon/`:

- `before-articles.png`: original library.
- `production-articles-1440.png`, `production-articles-375.png`: final library.
- `production-article-editor-1440.png`, `production-article-editor-375.png`: final article editor.
- `production-campaign-editor-1440.png`, `production-campaign-editor-375.png`: final campaign editor.
- `after-campaigns-1440.png`, `after-campaigns-375.png`: campaign workspace.
- `placement-candidates-mobile.png`: real-page candidate diagnostics.

These screenshots use clearly local test editorial/campaign records, not fabricated production content.

## Limits

Safari/WebKit was not installed. An attempted WebKit download reached only 20% after more than ten minutes and was stopped; Safari/WebKit remains unverified. Article Vercel Blob uploads and remote derivative writes were not exercised because that path has no isolated local-media adapter. Its existing code is unchanged; crop geometry/rendering unit tests and browser crop controls passed. Advertising uploads were verified using the guarded local-media adapter. No production deployment or production publication was performed.

Rollback is by code revert; data and upload formats remain compatible.

The production campaign preview test also passed with future schedule persistence and publish checks (`production-placement.log`).
