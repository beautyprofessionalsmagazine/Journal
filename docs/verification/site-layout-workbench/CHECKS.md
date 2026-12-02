# Site Layout, header hover and Magazine editions verification

## Implemented

- Three-panel Site Layout workbench, real page/template selection, independent section names, visual layout cards, insert-at-position library, drag and accessible move controls, retained hidden sections, content/source/action settings and undo/redo.
- Immediate authenticated preview using the actual public LayoutRenderer and route content, synchronized section/quick editing, desktop/tablet/mobile widths, working/saved/published/default modes and full-screen view. Preview clicks do not navigate or submit public forms.
- Separate per-page draft/version/history on the existing tables; no migration or new dependency. Existing homepage JSON/revisions remain readable. Saves and publications remain separate, version conflicts preserve input, and restore records another immutable publication revision.
- White rounded header hover/focus surface with a plum bottom edge, matching the supplied screenshot within the approved 12px control geometry.
- Magazine editions shelf with real PDF covers, year filter, selected edition facts, date/file settings, Add edition dialog and the existing upload, discard, publish, cover preparation, removal and PDF reader workflows.

The catalog and implementation boundaries are documented in `docs/admin/SITE_LAYOUT_WORKBENCH.md`; the preserved references are in `docs/design/references/`. Original page content is a protected section. Article bodies, forms, metadata and approved legal copy remain owned by their existing workflows, and empty/paused routes retain their existing state.

## Checks

- Lint: passed without warnings (`lint.log`). TypeScript: passed (`typecheck.log`).
- Unit suite: 308 tests, 306 passed, 2 opt-in database tests skipped (`unit-summary.txt`).
- Site Layout database integration was explicitly enabled on disposable localhost `journal_articles_unit_test` and passed. It verifies authorization, atomic publication, stale versions, rollback, independent page histories and rejection of cross-page revision restoration (`database-integration.log`).
- Chromium browser suite: 12 tests passed on the development server (`browser.log`) and all 13 (including the full page inventory) passed against the optimized production server (`production-browser.log`). Both workspaces were exercised at 320/375/768/1024/1440. Axe found no serious or critical violations at 375/1440. Browser checks reported no page errors.
- Workbench lifecycle covers editable defaults without database creation on opening, independent names, insert/layout selection without content loss, live preview/quick-editor synchronization, undo/redo, visibility/reordering, dirty page switching, draft reload, publication/public isolation, history restore and the shared article template.
- Edition checks cover year selection, real locally rendered PDF pages, full-screen reader/Escape cleanup, add/remove dialogs, invalid-upload recovery, original record preservation and responsive overflow.
- Existing homepage draft isolation and recovery tests passed, including failed saves, stale sessions, expired authorization, keyboard layout selection and publication/restore. The opening-section test initially referenced a button now inside the Advanced settings disclosure; it was updated to open that disclosure and passed (`legacy-regressions.log`, `opening-regression.log`).
- Production build passed (`build.log`).
- The page-inventory browser test opens all 24 registered pages/templates, checks that real headings render, verifies private noindex/no-cache responses and confirms anonymous preview requests redirect to login (`page-inventory-browser.log`). Shopping is mapped to its existing standalone page component rather than the dynamic category component.

Browser findings fixed during verification: key-order differences from PostgreSQL JSONB incorrectly marked equal layouts dirty; the scrollable preview needed keyboard focus; an old edition fact-table background reduced contrast; and the cover button's explicit name did not match all visible content. The full inventory check also caught and fixed the standalone Shopping preview mapping. Structure insertion and drag controls also retain the repository’s 44px target size, and visual control labels use at least 12px text. Final checks cover these fixes.

## Screenshots

Ignored local verification artifacts:

- `test-results/site-layout-workbench/workbench-1440.png`
- `test-results/site-layout-workbench/workbench-375.png`
- `test-results/site-layout-workbench/header-hover.png`
- `test-results/editions-shelf/editions-1440.png`
- `test-results/editions-shelf/editions-375.png`

Each workspace also has 320/768/1024 captures. Images show explicitly local test records. The edition PDF is a valid locally fulfilled test document; no illustrative reference artwork was substituted for actual production covers.

## Limits and safety of verification

No production content, migrations or remote media writes were performed. Dedicated browser fixtures were removed, and the pre-test local homepage state and revision IDs were restored. Vercel Blob PDF/article uploads and static derivative generation were not exercised against remote storage; their integrations remain unchanged. Advertising local-media upload checks are documented separately in `docs/verification/admin-ribbon/CHECKS.md`.

Safari/WebKit remains unverified because its runtime was unavailable. Existing missing legal copy remains a release blocker; this work does not invent policy or advertise unsupported services. Changes are committed locally and were not pushed or merged.

## Commits

- `8e14d6b` — visual navigation ribbon and contextual actions.
- `3deac03` — article library and inline display settings.
- `9d0baad` — article editor and focus workflow.
- `eb6c6dd` — campaign workspace and placement candidates.
- `e0a65d3` — admin workflow verification and documentation.
- `baf034e` — page compositions and typed layout variants.
- `1f0d741` — synchronized Site Layout workbench and header hover.
- `e404c7c` — magazine edition archive shelf.

The final verification/documentation commit follows these implementation phases.
