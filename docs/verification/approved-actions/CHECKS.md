# Selected actions verification — 2026-11-30

This phase follows the supplied selected-components HTML, with both explicit user overrides: the line row belongs only to admin Overview; editorial serif button labels belong only to the public landing composition. Admin primary buttons retain the selected shape, color and states with Inter text. The reference copy is byte-identical to the supplied file; `reference.json` records its hash and overrides.

Shared Button/ButtonLink variants, TextLink, FormField, Select and ConfirmDialog now use the selected treatments. Header/menu and PDF-reader controls reuse them. Capsule filters retain native state/keyboard behavior. `AdminDashboardRow` is feature-owned, imported only by Overview, and CSS-scoped to `.admin-dashboard`. Public article titles, story layouts and navigation keep their editorial semantics. No production data or deployment was changed.

## Acceptance evidence

- Lint and TypeScript: pass (`lint.log`, `typecheck.log`).
- Unit/integration suite: **294 passed, zero skipped or failed** (`unit-summary.txt`), using separate disposable local databases for browser and unit fixtures.
- Production build: pass, **62 static pages** (`build.log`). The existing unrelated parent-directory lockfile warning remains.
- Eight production Playwright tests: pass (`production-tests.log`): responsive public/admin pages; campaign workflow; private article previews; selected action fonts, loading geometry and row scope; capsule/select keyboard behavior; preservation/restoration of both homepage openings; distributor modal focus and selects.
- Five existing production regressions: pass (`regression-tests.log`): navigation/search/header collapse, saved layout draft/publication/rollback, secondary screens/crop/reduced motion, PDF reader keyboard/focus, and secondary form accessibility.
- DESIGN.md lint: zero errors/warnings (`design-lint.json`). Strict premium audit: zero findings (`premium-audit.json`).

Chrome reflow screenshots cover **320, 375, 768, 1024 and 1440px** for homepage, article administration, Site Layout, campaign editing and Overview. Outputs are in `test-results/advertising-release/` and `test-results/approved-actions/`. Actual browser measurements in `browser.json` confirm Inter 13px, 12px corners and 52px height for Overview primary actions at every width, with no document overflow. Overview, Site Layout and campaign editor axe scans have zero WCAG A/AA findings. The campaign editor also reflows without document overflow at 640px with 200% CSS zoom.

The two preserved homepage sections were independently disabled, published locally, verified absent, then restored with settings and section count intact. The new line row is absent from public pages and admin article lists. Login loading disables duplicate submission, announces busy state and retains its dimensions. Serif landing primary labels, Inter admin labels, inverse colors, capsule state, reduced-motion transitions and visible focus were checked in actual Chrome.

Screenshot review caught and corrected a text-button icon alignment issue. An initial development-server responsive run timed out during route compilation; final acceptance used the optimized production build. Additional Overview screenshots explicitly wait for streamed content to become visible. No unverified loading-shell screenshot is used as final geometry evidence.

The selected 42px capsule becomes 44px to preserve operational targets. Focus retains the supplied pink ring and adds a paper/plum inner contrast keyline because pink alone is below 3:1 against nude surfaces. These accessibility adaptations are documented in APPROVED_ACTIONS.md.

The prior [release gates](../advertising-release/CHECKS.md#release-gates-and-review-decisions) remain: approved legal/editorial copy, existing dependency advisories, reviewed deployment migrations and live-provider/native-package staging checks. This visual phase performs no production migration, publication, email delivery or historical-content rewrite.
