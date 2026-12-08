# Dashboard workspace verification

Date: 2026-12-01. Scope: Overview, Site Layout, Magazine editions, Subscriptions, Distributors, Analytics and Content review.

## Automated checks

- ESLint and `tsc --noEmit`: pass.
- Unit/integration suite with both opt-in database variables set: 298 tests pass, zero skipped. Integration database: isolated localhost `journal_articles_unit_test`.
- Production build with `JOURNAL_DIST_DIR=.next-dashboard-build`: pass. Database points to the disposable localhost `journal_articles_test`; no production migration or seed.
- New dashboard browser suite: seven tests pass in development and seven pass against `next start` (25.3s), including every route at 320/375/768/1024/1440, URL filter persistence/reset, empty results, review disclosure, section selection, dirty navigation, and dialog Escape/focus return.
- Existing editorial regression checks: two pass (both opening sections hide/restore without deletion; distributor modal focus, shared select and address preview).

## Visual and accessibility evidence

Browser artifacts are under `test-results/dashboard-workspaces/`: 35 full-page screenshots and 14 axe reports (375/1440). All audited routes have zero axe violations in the final production-mode run. Every tested viewport has no document horizontal overflow and no JavaScript page errors. Screenshots include populated subscription/distributor records, content findings, stored cover selection and a rendered PDF reader. The saved Site Layout iframe is checked for actual editorial content before the desktop screenshot.

Earlier checks also exercised empty collections/editions. Browser fixtures are clearly named local test records, confined to an explicitly validated localhost database ending in `_test`, and removed after the suite. The fixture PDF is intercepted by Playwright and never uploaded or published to an external service.

## Practical limits

This is a UI release, not a deployment. Live email delivery, external blob uploads and destructive edition removal were not executed. Their endpoints, server authorization, revision rules and storage behavior were not changed. Revert the UI commit to roll back; no data or schema rollback is required.

Local verification initially encountered stale duplicated generated Next type files and duplicated `@types/* 2` dependency folders. Those local generated copies were quarantined outside the repository; clean typechecking and production compilation then passed. No dependency versions or lockfiles changed.
