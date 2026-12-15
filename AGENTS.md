# Journal engineering and design instructions

Read DESIGN.md and UX-CONTRACT.md before changing UI. The approved Chrome Nude PDF (page 15) governs visual identity; docs/design/CHROME_NUDE.md and EDITORIAL_COMPOSITION.md map it to the code. Repository behavior, authentication, SEO and production content take precedence over illustrative mockup records. The audit identifies usability problems, not a replacement palette. The user-selected actions in docs/design/APPROVED_ACTIONS.md supersede earlier button specifications; their preserved HTML reference governs action styling. Editorial serif action typography is exclusive to the public landing composition (including its preview). Admin buttons always use Inter, including primary buttons. The line/row component is exclusive to the admin Overview dashboard, regardless of the example uses in that HTML.

- Preserve article IDs/slugs, authors, published dates, ISSN, TipTap content, upload integrations and crop derivatives. Never seed fabricated production content or rewrite historical copy without editorial approval.
- Use shared Button/ButtonLink, TextLink, FormField, Select and ConfirmDialog. Use approved light/inverse variants, 12px action corners and the capsule variant for filters. Never apply the dashboard-only line row to public stories, archives or admin collection lists. Native modal dialogs must manage focus, Escape, inert background and scroll cleanup. Maintain visible focus, AA contrast, reduced motion and 320–1440px reflow.
- Public navigation advertises real routes with available content. Never promise distribution, subscriptions, jobs or events unsupported by data. Missing approved legal copy is a release blocker, not permission to invent policy.
- Admin uses a light top app bar and horizontal/wrapping navigation. Never reintroduce a permanent dark sidebar. Keep existing server authorization on every mutation.
- Homepage composition belongs to features/site-layout. Only published configuration is public; saved drafts require admin authorization and no-cache/noindex responses. See docs/admin/SITE_LAYOUT_EDITOR.md.
- Migrations must be additive, reviewed, and tested on a disposable database. Never migrate or seed production as part of UI work. Keep rollback and compatibility instructions.
- Deliver coherent phase commits. After each phase run lint, TypeScript and tests; finish with a production build and real browser checks at 320/375/768/1024/1440. Report actual evidence and remaining blockers.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Development Resource Management

- Reuse an existing development server when possible.
- Use the native Next.js build directory structure.
- Do not create feature-specific .next-* directories.
- Do not run multiple development servers unnecessarily.
- Prefer targeted verification over full builds.
- Run resource-intensive validation sequentially.
- Clean up temporary artifacts after verification.
- Stop background processes started by the agent
  when they are no longer needed.
- Never terminate user-owned processes without approval.
- Never commit generated build artifacts.
- Exclude generated files from repository exploration.
