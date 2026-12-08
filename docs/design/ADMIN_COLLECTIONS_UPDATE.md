> Later refinement: [Layout Studio v2](LAYOUT_STUDIO_V2.md) supersedes section-anchored subpage placement with a fixed left header gutter and adds the new preview/filter behavior. Verification below records the earlier delivery.

# Admin collections update — December 3, 2026

The supplied references govern this refinement within the existing Chrome Nude system:

- [Article table header](references/journal-table-header-compact.html): centered UTC date heading and selected created/updated control.
- [Category ribbon](references/journal_categories_ribbon_refined.html): parent category ribbon, subcategory list, and color inspector.
- [Campaign toolbar and inspector](references/02-compact-toolbar.html): compact trays, table actions, saved/published creative comparison.
- [Editorial desk](references/journal_overview_editorial_desk_refined.html): recent-work hierarchy.
- [Distributor heading](references/journal-distributors-final.html): title count and inline statistics, with responsive reflow.

The references contain illustrative records and demo scripts. Application data, authorized mutations, shared action styles, and admin Inter remain authoritative. No demo records are imported. Existing category names, article tags, IDs, slugs, authors, publication dates, content and cover derivatives are preserved. Category renaming and arbitrary custom palette values are not added by this layout refinement.

Articles use the tab order All articles → Categories → Statistics. Statistics is a dedicated read-only view across the entire inventory, with measured views, displayed counter totals, averages, zero-view counts, category shares, subcategory breakdowns and the ten most-viewed articles. Subcategories match exact existing tags within their parent category and can overlap. Unconfigured tags count as unassigned. No daily traffic history or unique-reader totals are inferred from cumulative counters.

Category edits remain local until Save; switching categories retains local edits. A subcategory inherits its parent's color when its override is absent. Removing a subcategory requires confirmation and only changes the settings list after Save; existing article tags remain untouched.

Advertising shows recent edits and upcoming campaigns in the shared compact tray. Clicking a row or its preview action selects the inspector; hovering does not change the selection. Saved and published versions use their own creative and metadata. Unpublished campaigns have no published comparison. Private saved-page preview links use the existing authenticated preview route. Existing campaign status changes and confirmation remain in place.

Distributors and Subscriptions use compact heading statistics and omit duplicate collection headings. Channel headings remain when both subscription collections are shown together. Map sits beside Add distributor. Context navigation aligns with the active section on desktop and wraps within the viewport on mobile.

## Compatibility and rollback

No new migration is required. Category color persistence already depends on migration `0017_subcategory_colors.sql`. Old schemas remain readable through the existing compatibility path; saving requires that migration. Apply it through the normal reviewed deployment process, never as part of UI work against production. The existing migration was applied only to the disposable localhost `_test` database for verification.

Reverting the UI commit restores the previous layout; retain the additive category-color column to preserve saved settings. No production data, deployment, or site-layout publication is changed.

## Verification

- ESLint, TypeScript, and the optimized production build (`npm run build -- --webpack`) pass. The build retains the existing out-of-repository lockfile and webpack cache-size warnings.
- Unit suite: 329 passed, zero failed; two existing opt-in database integration tests skipped. The new statistics tests verify overlapping subcategories, unassigned tags, empty inventories, unknown categories and measured/displayed counter separation.
- Four focused browser scenarios pass in `tests/e2e/admin-collections-update.spec.ts`: article filter/date/help/statistics behavior; category color persistence and inheritance with unchanged article records; campaign selection and version comparison with unchanged campaigns; and collection navigation, reflow and dialogs.
- Real Chrome reflow checks pass on Articles, Statistics, Categories, Advertising, Subscriptions and Distributors at 320/375/768/1024/1440px. Desktop subpage alignment is checked against the active main-section position. All six pages have zero serious/critical Axe findings at 375px. Screenshots are in `test-results/admin-collections-update/`.
- The design detector’s palette/font/radius advisories were reviewed against DESIGN.md and the preserved references. Mandatory admin Inter, approved paper action colors, 4px operational panels, and inset segment/swatch geometry remain intentional. The campaign selection stripe is overridden by the reference's quiet selected surface.
