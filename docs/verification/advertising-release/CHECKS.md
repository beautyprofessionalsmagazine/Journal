# Verification record — 2026-11-30

Implementation branch: `codex/editorial-advertising-release`. Public sample records were copied read-only to disposable local PostgreSQL; mutations, synthetic campaigns, previews and migration checks ran only locally. Browser and unit tests use separate databases so the existing integration fixtures cannot reset browser content. No production migration, campaign publication, editorial rewrite or email send was performed.

## Commands and results

- `npm run lint`: pass.
- `npx tsc --noEmit`: pass.
- `npm test`, with local `_test` URLs in `LAYOUT_TEST_DATABASE_URL` and `ARTICLE_VIEWS_TEST_DATABASE_URL`: 294 pass, zero failures/skips. Includes actual PostgreSQL layout transaction/rollback and article-view tests; shared publication-date/crop/link tests; campaign time boundaries, all four valid formats in one cap, conflicts, targets, short articles, missing assets/mobile, corrupt media and AVIF/MP4 decoding.
- `npm run build`, with `DATABASE_URL` set to the disposable browser DB and `JOURNAL_DIST_DIR=.next-release`: production build passes, 62 static pages generated; public campaign eligibility remains dynamic. Next reports an unrelated parent-directory lockfile warning.
- Eight release Playwright tests pass against `next start --port 3118`. Files: `advertising-release.spec.ts`, `advertising-media.spec.ts`, `editorial-release.spec.ts`.
- Five retained regression Playwright tests pass: public navigation/collapse/private-route protection; saved layout publication/rollback/unsaved warning; secondary public/admin screens/crop dialog/reduced motion; PDF reader render/keyboard/focus restoration; secondary page/admin form accessibility.
- `designmd lint DESIGN.md`: zero errors/warnings. Strict premium UI audit: zero findings. Recorded color pairs pass small-text AA (4.79:1 minimum among tested pairs).
- Disabled email provider: actual notification wrapper records skipped; simulated failure records failed; zero fetch/send calls. Temporary local notification record removed after verification.

## Browser evidence

Chrome screenshots at **320, 375, 768, 1024 and 1440px** are in `test-results/advertising-release/` (homepage, Articles, Site Layout, campaign editor). The homepage lead headline appears within 650px at every tested width, with no horizontal document overflow or initial PDF/worker requests. Homepage axe scan has no serious/critical findings. Secondary accessibility and modal tests pass.

Both top homepage sections were independently disabled, saved/published, verified absent publicly, then restored with the same settings and section count. Article current-content preview was rendered privately without adding an article, while an anonymous context was redirected to login. Campaign tests exercised uploads through the actual UI/API, saved-draft/live separation, real-page preview exclusion, publish, measured visibility, revision conflict with retained input and immediate new-request pause behavior.

Actual decoded GIF/MP4/WebVTT fixtures verified reduced-motion fallback, visible pause/play, poster-first/no initial video request, deliberate video playback, caption track, offscreen and background visibility pause, failed-playback recovery, duplicate-event deduplication, route page-scope replacement, expiry and retained frame geometry. The background check dispatches browser visibility changes; it does not claim testing a mobile operating system's suspension behavior.

The existing 52-page issue generated a stored WebP cover and page count. The original PDF still renders and navigates in the existing reader. New Blob uploads and notification delivery were not tested against live providers; local storage and disabled delivery were used deliberately.

Final measured ad/header geometry, observed whole-page CLS, admin axe findings and 200% zoom result are in `browser-geometry.json`. Values describe this local Chrome run, not a field-performance guarantee. Source decoder binaries were verified on this Mac; deployment CPU architecture/runtime and provider credentials remain a staging check.

## Release gates and review decisions

Apply the reviewed migration chain to the confirmed deployment database only with authorization; keep additive tables/history on application rollback. Configure Blob, administrator/measurement secret and email provider, then verify delivery and native decoder packaging in staging. Existing production dependency advisories are unchanged (39, including 1 critical); `dependency-audit.json` records both baseline/current and primary advisory URLs. Their remediation is a separate release prerequisite.

Approved privacy/user-agreement copy is still missing. Historical author/ISSN cleanup, portrait removal, informative alt text, ambiguous references and taxonomy changes require editorial approval. The private Content review preserves originals and provides exact narrow proposals where justified; no historical records were changed. All H01–H24 and A01–A24 dispositions are tracked in `AUDIT.md`.
