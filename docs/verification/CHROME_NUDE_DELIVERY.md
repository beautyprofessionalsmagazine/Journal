# Chrome Nude redesign delivery

Branch: `codex/chrome-nude-redesign`. This is a repository implementation, not a deployed production release. Production data, uploads, authentication credentials and external integrations were not modified. Database mutations and browser publication tests used a disposable local PostgreSQL instance.

## Architecture and reference mapping

The application is Next.js App Router / React / Tailwind, organized into feature-owned components, queries, actions and Drizzle schemas. Public routes share `PublicSiteLayout`; admin routes retain the existing server session boundary. TipTap editing, generated cover derivatives, Vercel Blob uploads, PDF.js reading, article views, subscriptions, distribution and SEO remain in their existing feature boundaries.

| Reference / requirement | Implementation owner |
|---|---|
| PDF p15: locked palette, typography, spacing | `app/globals.css`, `DESIGN.md`, `docs/design/CHROME_NUDE.md`, locally served Inter/Playfair fonts |
| PDF p1: editorial sequence and real inventory | `features/site-layout/lib/{registry,resolve}.ts`, `components/LayoutRenderer.tsx`, `features/home/components/HomePage.tsx` |
| PDF p2/p10: expanded/collapsed header, nested navigation, search/drawer | `shared/components/public/{SiteHeader,NavigationDialog}.tsx`, `shared/server/public-navigation.ts` |
| PDF p3: real editions and reader | `features/current-issue`, `features/lookbook/components/{LookbookPage,PdfViewer}.tsx` |
| PDF p4–9 / audit: distinct desks, readable stories, honest secondary pages | `features/articles`, `features/categories`, `features/about`, `features/contacts`, legal-document notice |
| Admin workspace | `features/admin/components/AdminLayout.tsx`; horizontal navigation, no permanent sidebar; existing feature forms/tables |
| Persisted home composition and lifecycle | `features/site-layout/{db,server,components}`, `app/admin/site-layout`, migration `0008_site_layout_editor.sql` |

The reference PDF governs identity; the audit supplies problems and usability requirements; repository entities govern what can actually be published. The connected inventory contained 22 published articles and one September 2026 PDF edition. Placeholder people, events, jobs and locations were not seeded. Existing routes and canonical policy remain; the unpopulated `/photovogue` route now uses the neutral “Photo projects” title rather than promoting unverified third-party branding.

## Implemented behavior

- A stable-height public header collapses to 64px on downward scroll; mobile stays compact. Real search, independently navigable parent links, disclosures, modal focus/Escape/scroll cleanup and reduced-motion support.
- Content-aware home modules with explicit selection, deterministic published-only fallback, deduplication, availability checks and distinct feature/story/portrait/issue compositions. Sponsors occur in the configured partner section rather than on every page.
- Article variants, retained bylines/ISSN/publication dates, narrower reading measure, captions when stored, related-story matching and share/copy controls. Updated dates remain hidden. Categories retain URL-backed filters and small-inventory layouts.
- Light admin top bar and responsive navigation across existing work areas. The article save bar no longer reserves the removed sidebar's width.
- Site Layout supports add, permitted duplicate, remove/Undo, drag and keyboard ordering, visibility, copy, allowlisted destinations/surfaces/variants, article/topic/issue selection, counts and approved navigation visibility. Saved draft preview is authenticated, dynamic, noindex and non-cacheable. Public rendering reads only published JSON.
- Transactional save/publish/rollback, optimistic version checks, immutable publication revisions, summaries, actor/time, history pagination and cache invalidation. Unauthorized, invalid, stale and failed changes keep the public page intact. Failed input remains editable.
- Full-artwork mode is an explicit crop-editor option. It retains complete originals within the canonical placement ratios and regenerates derivatives only when an editor saves. Photographic crop behavior and source files remain intact. Imported line breaks can be joined in an explicitly selected passage with Undo; historical bodies are never silently rewritten.
- PDF worker synchronization during installation/build prevents package/worker mismatches. Pending canvas rendering has a visible state; failures offer the original PDF recovery path.
- Privacy Policy and User Agreement say the documents are not available yet and link to `beautyprofessionalsmagazine@gmail.com`, as requested. Contact and collaboration pages use the same approved email.

## Migration and deployment

1. Review `drizzle/0008_site_layout_editor.sql` and back up the intended target database using the normal deployment procedure.
2. Install with `npm ci`. The PDF worker is synchronized automatically.
3. In the deployment environment with the intended `DATABASE_URL`, run `npm run db:migrate`. The additive migration creates only `site_page_layouts` and `site_layout_revisions`, an index and a foreign key. It does not alter or replace article, user, subscription, distributor or media records.
4. Run `npm run build` and deploy through the repository's normal release process. Existing admin authentication remains required.
5. Before migration, public pages use content-aware defaults; the editor displays a storage-required message and disables writes. The first saved layout records the default public state as revision zero, enabling rollback to it.
6. To revert application code, retain the added tables; earlier code ignores them. Do not drop revision data to roll back a visual release. To revert a composition, use Restore in the editor.

No production migration or deployment was performed during this task. A local production preview remains at `http://localhost:3108`; it uses the disposable database and the local test password defined in `tests/e2e/redesign.spec.ts`, not the production admin credential.

## Editor usage

Open `/admin/site-layout` after signing in. Select a section, adjust its fields, move it or change visibility. **Save draft** persists changes without publishing. Check Desktop/Tablet/Mobile in **Saved draft preview** or open its private preview tab. **Publish saved draft** requires a change summary. **Restore** on a revision replaces both draft and published composition and creates a new revision. If another session saves first, reload the latest version and reconcile your retained local input.

The current auth system has one shared admin credential. Revision authors are therefore “Administrator,” not a fabricated personal identity. Events remain unavailable until a verified event data source exists; unsupported account, jobs and application services were not invented.

## Verification

Final results: 281 unit/integration tests passed (zero skipped), seven browser tests passed, and 652 HTTP SEO checks passed. Lint, TypeScript and production build passed. Axe reported zero violations on the eight scanned pages; design lint and the strict static audit reported zero errors/warnings. Three focused browser tests passed again after the final navigation active-state correction. See `results.json` for exact command outcomes. Browser coverage uses installed Chrome against a local production server and real published article/PDF fixtures. Mutation tests guard against remote browser targets; database integration tests require explicit local test URLs.

Screenshots are in `test-results/chrome-nude/{320,375,768,1024,1440}/`: homepage, expanded/collapsed header, drawer, article, category, current issue, admin overview, layout editor and private preview. Additional 375/1440 captures cover About, Contacts, legal notices, subscription/distribution, article list/create/edit, Lookbook, subscriptions, distributors and analytics. Open-select, artwork crop and PDF reader captures are included. Browser reports/traces are in `test-results/report` and `test-results/runs` (generated artifacts are intentionally gitignored).

The tests cover publication isolation, live ordering/visibility, rollback, missing/invalid content, stale edits, offline failure, expired sessions, keyboard navigation, focus restoration, reduced motion, overflow, preview cache/robots headers and automated accessibility. The existing HTTP SEO checker verifies metadata, canonicals, sitemap, RSS, redirects, assets and status codes against the local production build.

## Remaining content and verification limits

- Approved privacy and agreement documents are still absent. The approved unavailability notice is implemented; it is not a substitute for those documents. No legal text or data-collection assurances were invented.
- “The End of Clean” and “The Beauty Algorithm” were absent from the connected article inventory, so their originals/derivatives could not be repaired or verified. Existing artwork and face crops, including the tightly framed Kateryna Lushakova card, still require editorial review using the new artwork mode or existing per-placement crop controls. Existing production derivatives were not overwritten automatically.
- Named team biographies, sourced claim references, events, vacancies, accounts and new service integrations require verified content/services. Existing article text, authors and references remain authoritative.
- Browser evidence is desktop Chrome with emulated viewport widths and reduced motion. Physical mobile devices, Safari/Firefox, screen-reader sessions, 200% zoom and production Core Web Vitals have not been certified. Screenshots are a captured review baseline, not a historical pixel-diff baseline.
- Existing external uploads, email delivery and production subscription/distribution writes were preserved and unit-tested where coverage exists, but were not exercised by sending real external submissions. Crop controls and existing admin pages were exercised locally; no production media was uploaded or deleted.
- The build emits a warning about a parent-directory pnpm lockfile outside this repository; compilation succeeds. No runtime configuration was changed for that unrelated file.

## Phase commits

1. `1618d55` — establish Chrome Nude tokens and repository instructions.
2. `7be4f08` — adaptive public header/navigation and sponsor placement.
3. `60089e3` — modular content-aware editorial homepage.
4. `15e0e85` — article/category/issue and secondary-page layouts.
5. `3efc4ff` — responsive light admin shell.
6. `9d87760` — persisted Site Layout Editor, preview, publishing and revisions.
7. Final validation commit — browser/accessibility/regression fixes, image modes, PDF recovery, evidence and delivery notes; see branch log for its hash.

The complete changed-file list is `changed-files.txt`. Durable design and interaction instructions are `AGENTS.md`, `DESIGN.md`, `UX-CONTRACT.md`, `docs/design/CHROME_NUDE.md`, `docs/design/EDITORIAL_COMPOSITION.md` and `docs/admin/SITE_LAYOUT_EDITOR.md`.
