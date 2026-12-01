# Articles workspace delivery

Implemented the supplied article-library/editor composition with the existing Chrome Nude identity and Inter admin controls. The retained reference and adaptation contract are in `docs/design/ARTICLES_WORKSPACE.md`. Shared semantic pills are used for article filters/status/readiness and advertising filters/status menus/inspectors.

## Checks

- `npm run lint`: passed, no warnings.
- `npx tsc --noEmit`: passed.
- `npm test` with both integration URLs pointing to a separate disposable localhost `_test` database: **298 passed, 0 failed, 0 skipped**.
- Production `next build` with an isolated output directory: passed.
- New Playwright suite: **10 passed** on development and **10 passed** against the production build.
- Existing advertising regression (filters, keyboard status menu, inspector, empty recovery and return URL): **1 passed** against the production build.
- Actual Chrome screenshots/reflow checks at **320, 375, 768, 1024 and 1440px** for the library list, grid, statistics, article editor and advertising page.
- Axe scans of those five views at 375px and 1440px: **10 reports, zero violations**.
- Strict premium audit: zero findings. DESIGN.md lint: zero errors/warnings.
- `git diff --check`: passed.

## Behavioral evidence

Browser coverage verifies search by tag, URL-retained filters/view/pagination, out-of-range page clamping, edit/back restoration, empty recovery, saved slug preservation, UTC input formatting, exact stored publication timestamp serialization, live preview updates, device/placement switching, expanded preview Escape/focus restoration/scroll cleanup, focus mode, crop-dialog access, unsaved-change confirmation, draft create/update, server duplicate-slug rejection with retained input, independent manual view settings, private full-page preview authorization/noindex, and network-error recovery.

Cover uploader, TipTap tools, crop generation, image validation, historical content, IDs, author data, and server publishing/auth guards remain in their existing owners. Existing unit/integration coverage for cover placements/derivatives, content validation and measured views passed. Real Blob uploads were not sent during this UI verification; fixture media and all writes were confined to disposable local databases. No new migration, production seed or production mutation was performed.

Screenshots and browser traces are in `test-results/articles-workspace/`; condensed logs and accessibility results are retained beside this file. No known blocker remains for this change. Existing legal-copy release requirements are unchanged.
