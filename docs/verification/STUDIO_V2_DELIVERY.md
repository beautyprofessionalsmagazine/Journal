# Admin and Layout Studio v2 delivery

Implemented the supplied studio composition while retaining the shared admin header, controls, category/status pills, existing content and draft/publish authorization. Added actual section previews on hover and larger dialogs, a single toolbar, tabbed inspector, separate typography/navigation views, and responsive panel switching. The reference is preserved in `docs/design/references/journal-layout-studio-v2.html`.

Overview now uses stored category colors and adjacent article hover previews. Article filters use real category/subcategory colors and tag-backed nested selection; sort choices have icons. Article date/view controls are more compact. Admin subpages stay at the left header gutter. Distributor/subscriber filters have no enclosing white panel.

Campaign rows are aligned, saved-page previews use native dialogs, requested redundant campaign/calendar/media text is removed, and ad assets can be named and renamed. Names live in a separate additive table, preserving media and campaign IDs. Existing authorization remains on every mutation.

## Checks

- ESLint passed, with no warnings or errors.
- TypeScript passed independently and during the production build.
- Unit and database integration suite: **331 passed, 0 failed, 0 skipped**, against a fresh disposable localhost database.
- All **19 migrations** passed on the fresh `journal_studio_migrations_test` database. Table creation and migration count were verified. The existing review database had a pre-existing 0017 ledger mismatch; 0018 was separately verified there in a transaction. Production was not migrated.
- Three Chrome browser workflows passed against the optimized production server: editing/undo/tab navigation and dialog focus; category/subcategory selection, Overview previews, ad dialogs and persistent asset renaming; responsive layout/accessibility.
- Responsive checks cover Overview, Articles, Advertising, Media library, Layout Studio, Typography, Navigation, Calendar, Distributors and Subscribers at **320 / 375 / 768 / 1024 / 1440 px**, without document overflow. Added an explicit assertion for the studio's adjacent tablet columns. Screenshots are in `test-results/studio-refinement/` and were visually reviewed, including all five studio widths.
- Axe found no serious/critical violations across the ten routes in the final browser run (reduced-motion mode). Preview authorization, actual iframe content, Escape, focus restoration, body scroll cleanup and no-new-tab behavior were checked. A focused final regression additionally checks the hover iframe's full source viewport dimensions before scaling.
- Optimized production build uses `npm run build -- --webpack`. Default Turbopack stalled during compilation, consistent with the repository's earlier recorded behavior. Existing out-of-repository lockfile and Webpack cache-size warnings remain.

## Deployment and compatibility

Apply reviewed migration `0018_ad_asset_names.sql` through the normal deployment process to enable persistent asset names. Uploads and reads remain usable without it; rename reports an actionable setup error. Rollback leaves the additive table in place. See `docs/admin/ASSET_NAMES.md`.

No production data, media URLs, article IDs/slugs, publication dates, crop derivatives, campaign references or published layouts were changed. Browser records are disposable local fixtures. Navigation exposes existing supported routes; illustrative prototype records were not seeded into production.
