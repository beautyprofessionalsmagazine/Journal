# Dashboard refinement

## Interaction contract

The workspace uses the approved Chrome Nude identity and Inter action typography. Shared controls provide compact primary, warm, lavender, outline, quiet icon and capsule-filter treatments. The Overview-only line action remains confined to Overview. Header navigation groups frequent creation actions above secondary links; articles, advertising and site-layout menus support pointer and keyboard use.

Dashboard titles have no descriptive subtitles. Workflows and validation are Russian; stored editorial text, author names, article identifiers, slugs, publication dates and category names remain authoritative.

## Articles and covers

A single compact draft strip accompanies the title. Whole table rows open editing; views and quick actions stop row navigation. Measured and manually displayed views are edited inline. Selecting an actual count does not erase the retained manual value. The categories workspace stores each canonical category's color and suggested subcategories without recategorizing articles or changing public routes.

The cover composer adapts the Atlas reference: two base frames, a preview strip, crop canvas and a tool column. Base 4:3 supplies homepage features and story cards; base 4:5 supplies article covers and portrait rails. Optional per-placement overrides retain specialist framing, including 16:9 social previews. Existing distinct legacy crops become overrides. Five existing output derivatives and source uploads remain compatible; editing a base does not discard a per-view override. The cover-only action uses server authorization and optimistic concurrency and never rewrites the article body or publication metadata.

Article previews use the actual public article presentation, published homepage renderer and category cards inside an authenticated, noindex, no-cache route. Draft snapshots are private. Device changes resize the preview viewport, not the content. The editor body folds without unmounting TipTap.

## Layouts and magazine

The layout editor exposes reusable named presets instead of revision controls. Existing backend revisions remain for concurrency and operational recovery. A preset is an authenticated saved composition and never publishes itself. Defaults in inspector fields match the public renderer. Section creation groups compositions by purpose; per-section changes belong to the inspector. New alternating, horizontal and staggered story compositions share existing cover dimensions.

Magazine opens on the archive with an upload tile. An issue opens a reader and action sidebar. New issues use a date and UUID, allowing multiple issues in one month. Existing monthly records retain their IDs and `?year=&month=` links. New links use `?issue=`. Uploads continue through authenticated Vercel Blob tokens and generated PDF cover previews.

## Audience, campaigns and analytics

Physical subscriptions and distributors share a contextual switch and the same delivery data; they remain separate pages. Digital mailing is explicitly disconnected, with zero connected followers. Distributor status, delivery and public map visibility have separate controls. Map preview stays inside the workspace.

Campaigns target homepage, categories and articles, with all three selected for new campaigns. All allocation is automatic. Legacy `slots` arrays remain stored for rollback compatibility but no longer constrain serving; new saves write an empty array. Page-targeted campaigns use available safe content boundaries, category content and a footer fallback for short articles. The two-unit page budget, deduplication, schedule, authorization, media validation and public measurement protections remain. The page overview shows campaigns per page and the private preview renders the real website. Development fixtures are PNG product-style artwork explicitly marked DEV / ТЕСТ and can only be seeded into a disposable localhost `_test` database.

Anonymous traffic events count visible page activations and approximate active foreground time, paused after a minute without interaction and capped at 30 minutes. Requests require same-origin custom headers and a signed public path. No cookies, visitor identities, IPs, referrer details or query strings are stored. The UI distinguishes page openings from unique people and new dated measurement from historical article counts. Manual display counts do not enter analytics. Date comparisons, device mix, page ranking and approximate reading time use actual stored events; missing data stays empty.

## Additive migrations and rollback

Migrations 0013–0016 add `journal_category_settings`, `site_layout_presets`, `magazine_issues` and `journal_page_visits` with indexes. They do not update or delete production rows. Apply only after normal deployment review; UI work does not run production migrations.

Before deployment, run `npm run db:migrate` against a disposable clone and verify the older monthly archive, article crop metadata and saved layouts. Rollback application code first and retain all four added tables. New issue UUID routes and new layout variants require this release; before downgrading, restore a compatible published layout through an authorized administrative operation. Do not drop tables containing named presets or dated issues. New traffic collection can be disabled by removing the `PageMeasurement` mount while retaining historical counts. Legacy campaign slot data remains available for a code rollback.

Local review uses `npm run dev:advertising` and an explicit localhost database ending `_test`. Production Blob uploads and email-provider delivery require configured credentials; local verification never sends real mail or publishes to production.

## Analytics design references

Google Analytics' [engagement definition](https://support.google.com/analytics/answer/11109416?hl=en-EN) informs counting foreground activity. Its [pages and screens report](https://support.google.com/analytics/answer/12926732?co=GENIE.Platform%3DDesktop&hl=en-EN) informs the page-level visits and engagement comparison. These references guide the presentation; Journal's own measured definitions are stated in the interface.

## Verification · 2 December 2026

- `npm run lint` and `npx tsc --noEmit`: passed after each implementation phase.
- `npm test`: 313 tests passed, including the opt-in PostgreSQL layout and article-view integrations, with no skips when both explicit test-database variables are set.
- All migrations, including 0013–0016, applied successfully to a fresh disposable localhost database, `journal_dashboard_verification_test`. No production database was migrated or seeded.
- `npm run build -- --webpack`: successful production build, 48 generated routes. The default Turbopack build stalled during compilation and was stopped; the verified build uses the documented Webpack option.
- `tests/e2e/dashboard-refinement.spec.ts`: the current Russian-workspace acceptance suite covers inline counts, preserved editorial fields, actual article/site previews, two base crops and overrides, five generated derivatives, category settings, live layout copy and presets, dated magazine issues and a rendered PDF, campaign page targeting, real analytics events, modal focus/Escape cleanup, and 11 dashboard views at 320/375/768/1024/1440 px.
- Axe checks run across those views at 375 and 1440 px; no serious or critical findings. Responsive checks assert no page overflow and no browser runtime errors. Screenshots and audits are written to `test-results/dashboard-refinement/`.
- Older browser specs that assert the previous English interface or removed placement/revision workflows are historical acceptance records, not evidence for this release. Run the current suite explicitly with the command below.

```sh
JOURNAL_TEST_URL=http://127.0.0.1:3113 \
JOURNAL_TEST_ADMIN_PASSWORD="$LOCAL_REVIEW_PASSWORD" \
LAYOUT_TEST_DATABASE_URL="$LOCAL_REVIEW_DATABASE_URL" \
npx playwright test tests/e2e/dashboard-refinement.spec.ts
```

The test runner requires a localhost URL and an explicitly named `_test` database. Seed the local advertising fixtures using `npm run seed:advertising:dev` against that same guarded database before running the campaign acceptance check. Real Vercel Blob uploads and email delivery were not exercised against production services; their existing authenticated integrations remain in place.

## Phase commits

| Commit | Change |
| --- | --- |
| `a4d68f6` | Shared compact actions and workspace navigation |
| `414b645` | Russian shared controls and action-oriented Overview |
| `12a3c96` | Article workflows, categories and Atlas-based crop composer |
| `4b638c3` | Named layout presets and section configuration |
| `0ccb0ab` | Magazine archive and independently dated issues |
| `6b8475e` | Subscriptions and distributor workflows |
| `a9ebfbc` | Automatic campaign placement by page and website previews |
| `c43d730` | Measured traffic and visual reading analytics |
| `3ca97ec` | Russian validation and mobile field alignment |

The crop reference was `/Users/ivanmakovetskyi/Downloads/10_atlas.html`; its visual composition informed the composer, while the Journal identity, two-base-crop requirement and existing upload/derivative contract governed implementation.
