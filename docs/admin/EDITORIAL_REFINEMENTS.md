# December editorial refinements

Phase 1 extends existing article JSON with optional image `wrap: none | left | right`. Missing values remain standalone images. The editor and public renderer share wrapping and stack images at narrow widths; cover crops and uploaded derivatives are untouched. Subcategories remain the existing category-scoped article tags, with an explicit picker. No article migration or historical content rewrite is needed.

Migration `0017_subcategory_colors.sql` adds only a non-null JSON object with an empty default to category settings. Review SQL and back up the deployment database before applying through the existing Drizzle migration pipeline. The application can still read old category rows before migration; color writes explain the missing migration. Roll back application code without dropping the column, preserving new values for a later upgrade. Never seed or migrate production during UI verification.

Session renewal uses an authenticated no-store endpoint and a native dialog. Protected client writes check the session before sending and wait for renewed authentication while the mounted editor preserves input. Every mutation keeps its existing server authorization check. Full-page visits without a session still redirect to login. Network failures remain distinct from expired sessions.

The article library keeps its existing rows. The draft tray and inline view selector use the supplied December references, including explicit pending, saved and failed states. Created/updated dates are selectable in the table heading. Tags come from stored article usage counts; adding a new tag only affects the article being edited. Category settings include custom categories and per-subcategory colors.

Subscriptions expose digital/physical navigation; distributors keep their own workspace. Both put statistics below the title, with separate status/delivery controls and no notification dropdown. Overview shortcuts include previews drawn from existing articles, campaigns, editions and layout sections.

Homepage typography is an optional, allowlisted property on layout schema version 1. Old layouts need no migration. Five independent roles use six self-hosted fonts, and draft samples/live previews share the rendering variables. Public pages use only published values. The lead composition reserves five stories (one feature and four supporting) when sufficient published content exists. Existing four-story lead configurations receive the additional supporting slot without duplicating stories in later sections.

Partner cards keep the existing descriptions, reveal full copy on desktop hover/focus, show it on touch screens, and link directly to each partner. Andreeva Consulting uses the URL supplied by the user. Public category menus include only subcategories backed by published articles. Menu dismissal reverses the opening wipe; body overscroll is Plum Ink.

Verification uses disposable localhost databases ending in `_test`. `tests/e2e/editorial-improvements.spec.ts` contains explicitly local fixture records and refuses remote database/browser targets. Its fixtures must never be copied into production. Subscription checks change delivery state without sending approval messages.

Final verification (December 3, 2026):

- ESLint and `tsc --noEmit` pass.
- 329 unit/integration tests pass with no failures or skips, including both database-backed suites.
- Production `next build --webpack` passes. The initial default Turbopack run stalled locally; webpack completed the full optimized build.
- All eight production-browser scenarios pass: view-count validation/autosave; expired login with unsaved input; persisted image wrapping and tags; category/color saves; persisted font drafts and public isolation; lead stories, nested navigation and partner links; subscription delivery; and queued protected writes resuming after login. Foreign-origin session renewal is rejected.
- Real Chrome reflow checks pass at 320, 375, 768, 1024 and 1440px for Overview, articles, digital/physical subscriptions, distributors and landing. Axe WCAG A/AA checks report no violations on the five tested public/admin page variants. Desktop partner hover and mobile/admin screenshots were inspected in `test-results/editorial-improvements/`.
- The design detector was reviewed: existing palette/radius advisories remain, while requested font choices and compact reference controls are documented exceptions in DESIGN.md. Admin Inter remains mandatory.

Deployment still requires the normal release process and additive migration 0017. No production database, public layout publication or deployment was changed during this work.
