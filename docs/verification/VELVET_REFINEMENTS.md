# Velvet landing and administration refinements — 5 December 2026

## Public site

The supplied HTML references govern the partner folio, personal-letter advertising invitation and printed-magazine spread. The header/footer use the supplied transparent Velvet wordmark; favicon and Apple icon contain only the symbol with transparent pixels. Category navigation opens submenus on click/keyboard. The header has a rule and omits About/Printed from its lower navigation. Green hover/focus underlines, replacement menu artwork and reduced-motion-aware first-entry animation complete the public styling.

The three-column feature has no visible People & Perspectives title/description, and its primary story is centered between the supporting columns. In Conversation retains the featured story description. From the Magazine has a full-width surface. Load more fetches actual published stories before the partners, excludes already displayed IDs, and handles pending, error and exhaustion states. Real configured copy, links, issue covers and content availability remain authoritative.

## Administration

Categories use inline animated name/color creation, distinct quick colors, inherited first swatches and native arbitrary RGB selection. Category statistics were removed; the subcategory action sits with its caption. Search alignment, cover actions and manual-view editing were adjusted. Manual counts are edited inside the same segmented control as article rows. Connected dropdowns have compact corners and directional pointer intent; the original narrow, vertically wrapped category option is covered by browser checks.

Every supported homepage section has at least three composition variants, with matching previews. The layout card opens selection directly. Reorder buttons were removed; drag and Alt+ArrowUp/ArrowDown remain available. Typography has one specimen containing all five configurable roles; font names use their own faces. Navigation settings select real available page routes and exclude categories/subcategories. Analytics and Site Layout navigation expose their actual destinations.

Shared actions support pending/success/failure feedback. Contextual help is adjacent to controls and accessible by hover, focus, click and Escape. Field errors, consent and operational status remain visible. Article, category, subscription, distribution, layout, media and advertising changes preserve server authorization and existing data workflows.

## Advertising review

The final review used real GIF, JPEG, PNG, WebP, AVIF, H.264 MP4 and WebVTT files. The fixtures and reproducible generator are in `tests/fixtures/advertising` and `scripts/generate-velvet-ad-fixtures.mjs`.

Fixed two campaign placement bugs: saved placement IDs were being erased on editor initialization, and the dirty comparison could leave Publish disabled after saving a targeted campaign. Fixed mobile video selecting the optional mobile image as its video source. Library/picker previews now play and stop actual GIF/video assets; campaign operations and asset upload/rename show feedback on the initiating control.

The browser lifecycle uploads through the real authenticated endpoint, rejects corrupt media, verifies saved draft targeting and private preview, confirms drafts are absent publicly, publishes using the editor, verifies decoded public creative at 375/1440, checks changing GIF frames and playing MP4/captions, pauses and verifies removal. Eight campaigns cover all four placement formats and all supported image encodings. Test cleanup deletes only its temporary records and restores pre-existing local campaign states.

## Verification

- ESLint and TypeScript: passed.
- Unit suite: 337 tests; 335 passed, two opt-in database tests skipped.
- Site Layout database integration: separately enabled against a disposable local database and passed. It covers authorization, atomic publication, stale versions and revision restoration.
- Production webpack build: passed. Existing webpack large-string cache warnings are performance notices.
- Browser suite: all 23 focused checks passed against the production server. Coverage includes public homepage, archives/category, article, About and Advertising; admin Overview, article library, Site Layout, categories, typography, navigation, distributors, subscriptions and article creation at 320/375/768/1024/1440. Interaction checks cover nested dropdowns, inline creation/cancellation, manual counts, layout selection, actual alternative compositions, menu focus/Escape and Load more without duplicate stories.
- Final visual follow-up: both alternate compositions checked at all five widths, including text bounds and advertising button width. Fixed split-hero clipping and a mobile grid-specificity issue that squeezed the advertising action. The feature title uses the configured editorial font in these variants.
- Homepage axe WCAG A/AA checks at 320/1440: no violations.
- Actual PNG alpha inspection: both icon and Apple icon have transparent corner pixels and transparent surrounding canvas.

The three focused browser files are `velvet-identity.spec.ts`, `velvet-controls.spec.ts` and `velvet-advertising.spec.ts`. Screenshots are local ignored artifacts under `test-results/velvet-identity`, `test-results/velvet-controls` and `test-results/velvet-advertising`.

## Scope and compatibility

No production data, migration, article copy, IDs/slugs, crop derivatives or published configuration were changed. Browser records exist only in a disposable localhost `_test` database. Fixtures are labelled LOCAL PREVIEW and are not production advertising campaigns. Existing draft/public separation, no-cache/noindex previews, authentication, targeting and publication controls are retained.

No new migration or dependency is required. Optional navigation fields preserve older configuration defaults, and existing section variants remain valid. Revert the corresponding phase commits for application rollback; retain stored publication/campaign history. Existing legal-copy and deployment prerequisites documented in `docs/admin/ADVERTISING.md` remain outside this UI change.
