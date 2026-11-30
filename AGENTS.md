# Journal engineering and design instructions

Read DESIGN.md and UX-CONTRACT.md before changing UI. The approved Chrome Nude PDF (page 15) governs visual identity; docs/design/CHROME_NUDE.md and EDITORIAL_COMPOSITION.md map it to the code. Repository behavior, authentication, SEO and production content take precedence over illustrative mockup records. The audit identifies usability problems, not a replacement palette.

- Preserve article IDs/slugs, authors, published dates, ISSN, TipTap content, upload integrations and crop derivatives. Never seed fabricated production content or rewrite historical copy without editorial approval.
- Use shared Button, FormField, Select and ConfirmDialog. Native modal dialogs must manage focus, Escape, inert background and scroll cleanup. Maintain visible focus, AA contrast, reduced motion and 320–1440px reflow.
- Public navigation advertises real routes with available content. Never promise distribution, subscriptions, jobs or events unsupported by data. Missing approved legal copy is a release blocker, not permission to invent policy.
- Admin uses a light top app bar and horizontal/wrapping navigation. Never reintroduce a permanent dark sidebar. Keep existing server authorization on every mutation.
- Homepage composition belongs to features/site-layout. Only published configuration is public; saved drafts require admin authorization and no-cache/noindex responses. See docs/admin/SITE_LAYOUT_EDITOR.md.
- Migrations must be additive, reviewed, and tested on a disposable database. Never migrate or seed production as part of UI work. Keep rollback and compatibility instructions.
- Deliver coherent phase commits. After each phase run lint, TypeScript and tests; finish with a production build and real browser checks at 320/375/768/1024/1440. Report actual evidence and remaining blockers.
