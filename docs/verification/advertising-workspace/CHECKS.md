# Advertising workspace verification — 2026-11-30

The reference HTML was applied to the advertising workspace with Russian interface copy and the repository's Chrome Nude visual identity. Existing authorization, saved/live separation, upload integrations, placement eligibility and editorial records remain authoritative. The reference's illustrative records and unrestricted status transitions were not imported into production.

## Results

- ESLint and TypeScript pass. Production build passes with 62 generated static pages. The existing parent-directory lockfile and local-media dynamic filesystem tracing warnings remain; no new build error or migration was introduced.
- Unit/integration suite: **297 passed**, zero failed/skipped, using the disposable `journal_unit_test` database for layout and article-view integration tests.
- Advertising workspace: **7 browser tests passed**, covering five responsive widths plus URL filters, keyboard status menus, explicit inspector controls, empty-result recovery, placement and asset presets, manual/automatic placement, unsaved navigation, validation and failed-save preservation.
- Five capture tests were rerun with an explicit visible-content/skeleton check to ensure screenshots show the rendered page. All five passed. All six views (campaigns, assets, placements, calendar, statistics, editor) were captured at **320, 375, 768, 1024 and 1440px** without document overflow or browser page errors. Full-page captures eagerly decode the otherwise lazy thumbnails.
- Twelve Axe scans (all six views at 375 and 1440px) report **zero violations**. Results are preserved in `accessibility.json`. Review summary semantics and mobile overflow issues discovered during verification were corrected.
- Advertising regression: **6 browser tests passed** against the final production build. These cover real uploads, draft/live isolation, private previews, publishing, measured visibility, revision conflicts, pause, duplicate/archive/history, original-record preservation, public/admin reflow, article previews, GIF static fallback, reduced motion, deliberate video playback, captions, background/offscreen pause, playback failure, event deduplication, expiry and retained geometry.
- Final development-server smoke check passed: login, filtering, keyboard menu, inspector, return URL, empty-state recovery and searching the media library by the Russian type label. HTTP login check returns 200.
- Design context lint: zero errors/warnings. Strict premium UI audit: zero findings. `git diff --check` passes.

Screenshots are in `test-results/advertising-workspace/`; related public/media regression captures are in `test-results/advertising-release/`. Desktop dashboard/editor and narrow-screen captures were visually inspected. The page previews use actual saved website content; the interactive placement map is explicitly labeled as a schematic. Native date/time widget formatting follows the browser/OS, with schedule semantics labeled UTC.

## Local development handoff

The development process is left running at **http://localhost:3110/admin/advertising**. Password: `journal-local-review`. Restart with `npm run dev:advertising`. The separate `journal_advertising_dev_test` database contains exactly **7 placeholder campaigns, 14 PNG creatives and 70 synthetic events**. Artwork is visibly marked DEV / ТЕСТ. The local seed/launcher require a localhost database with a `_test` suffix; the seed additionally rejects production mode.

Browser regression mutations ran in the separate `journal_advertising_browser_test` database on port 3111. The development fixtures remain intact. Production data was neither seeded nor migrated. No remote deployment was performed. No remaining blocker was found for this local UI/dev handoff; existing deployment prerequisites from the earlier release report remain outside this change.

See `docs/design/ADVERTISING_WORKSPACE.md` for reference mapping, automatic placement semantics, reseeding and rollback. Rollback requires only reverting the UI change; retain existing schema, campaigns, originals and history.
