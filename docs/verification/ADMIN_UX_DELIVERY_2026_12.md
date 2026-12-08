# Admin UX delivery — December 3, 2026

## Implemented

- Shared icon navigation for Articles, Advertising, Site Layout, subscription channels and Analytics. Connected Select menus, adjacent category children, keyboard/typeahead/touch selection, and attached recent-item trays.
- Overview badge contrast on hover/focus; richer article previews with descriptions, author and measured views.
- Inline Cover reference preserved in `docs/design/references/article-inline-cover.html`. Details → cover → body order; placement/device controls; image beside alt/upload/crop/removal controls; local live context preview. Existing upload, crop and TipTap owners remain. Redundant publication jump removed. Compact source counter stays in the article save transaction. Actions hint describes the three actual row tools.
- Advertising uses icons for actions, sections, formats and asset types. One multi-select page-target group replaces duplicated selectors. Video-only controls appear for video formats without discarding retained values. Supporting guidance is available on demand. Review edit actions and readiness summaries are compact. Readiness groups expand to the complete actionable reasons and an edit shortcut. The initial schedule/readiness timestamp now comes from one server prop, preventing hydration differences when the browser clock differs or loading crosses a minute boundary.
- Analytics has real routes for articles, advertising, subscriptions, distribution and editions alongside traffic. Shared article/ad statistics eliminate duplicated definitions. Audience figures reuse existing queries. Period navigation survives tab changes; current-state totals and cumulative views are explicitly distinct from timed measurements.
- Secondary text weights, mobile record line heights, table cell alignment, tablet preview expansion and light admin loading are consistent with the existing system. A late desktop-only table width rule no longer squeezes mobile article titles. Cover actions wrap at 320px; larger metric groups wrap with consistent value baselines.

## Audit resolution

The independent baseline report is `ADMIN_UX_AUDIT_2026_12.md`. A01–A11 are addressed by shared selectors, navigation and the article workspace; A12/A13 by Studio secondary typography and the visible tablet expansion action; A14/A15 by campaign simplification; A16–A19 by shared metrics/table/mobile treatments; A20 by the Analytics routes. A21 retains natural heading height for the existing draft tray while sharing subpage alignment and control baselines.

## Data and compatibility

No schema migration, production seed, production mutation, new tracking mechanism or historical editorial rewrite is part of this change. Existing article IDs/slugs/authors/dates/ISSN, cover derivatives, uploads and authorization remain owned by their current services. Existing article and advertising statistics URLs still work. Rollback is a code revert of the phase commits; no database rollback is needed.

## Verification

Phase checks: ESLint, TypeScript and 331 tests (329 passing; 2 opt-in database tests skipped without their environment variables). The final production build uses the installed Next.js 16.3.5 Webpack pipeline and completed successfully. Only the existing parent-directory lockfile and cache serialization warnings remain.

The mechanical design scan ran once. It reported 203 advisories and 3 warnings in incumbent global CSS (including the explicitly required Inter family); no findings were reported in the then-current new CSS block. Subsequent fixes were checked through the production browser suite. The approved repository system takes precedence over generic palette/type recommendations.

### Browser and persistence checks

Final result: **8/8 browser tests passed in 46.5 seconds**. All 90 layout-width checks and five open-menu width checks passed; no page errors and no serious/critical axe violations were observed. The skewed-clock campaign check passed.

The browser suite runs Chrome against the local production server on port 3112 with the existing disposable `journal_advertising_dev_test` database. It does not seed or migrate it. The persistence check temporarily normalizes that fixture's relative cover URL to localhost, saves through the actual article form, verifies five generated crop derivatives and unchanged editorial fields, reloads the saved value, then restores the fixture's original cover, counter mode/value and update time in `finally`.

Coverage includes 18 layouts at 320/375/768/1024/1440 (90 full-page screenshots), open category menus at all five widths, keyboard focus and selection, mobile touch selection, Overview badge hover/focus, crop and unsaved-change dialogs, live cover context, manual-view persistence, campaign targeting combinations and retained video text (including a browser clock fixed to 2030 to exercise stable hydration), anonymous Analytics rejection, and reconciliation of source/Analytics totals. Automated axe checks run on each layout at 1440 and on opened category menus at each width. Mobile title readability has a separate width assertion because absence of page overflow alone missed the legacy column-width issue.

Screenshots: `test-results/admin-ux-refinement/`; Playwright report: `test-results/report/index.html`. Final command: `npx playwright test tests/e2e/admin-ux-refinement.spec.ts tests/e2e/admin-ux-persistence.spec.ts` with localhost test URL and disposable database environment variables. Build command: `npm run build -- --webpack` with an isolated local build directory.

### Scope limits

Two existing opt-in database unit tests remain skipped; the browser persistence check above runs against the disposable database. External production upload providers, live advertising delivery and production content were not mutated or exercised. No known blocker remains in the checked local UI flows. This is local verification, not a deployment or proof that every possible input/state has been tested.
