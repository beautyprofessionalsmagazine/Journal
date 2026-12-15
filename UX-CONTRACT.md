# Current visual authority

The December 5, 2026 user brief and supplied Velvet / Olive HTML references supersede historical palette and typography specifications below. See `docs/design/VELVET_OLIVE.md`. All actions use Instrument Sans; admin headings use Unbounded. Shared component markup and behavior are preserved. Existing published configuration remains authoritative until editors publish changes.

# Journal UI contract

English US editorial reading; administration defaults to English with a Russian advertising workspace. Visual authority: DESIGN.md and docs/design/CHROME_NUDE.md; selected actions: docs/design/APPROVED_ACTIONS.md (latest user-approved component reference).

| Capability | Canonical owner | Contract |
|---|---|---|
| Actions | shared/components/ui/Button.tsx | Approved Button/ButtonLink variants and TextLink; busy/disabled geometry, native semantics, 44px operational targets |
| Dashboard line | features/admin/components/AdminDashboardRow.tsx | Admin Overview only; Plum hover, no arrow; never public/editorial lists |
| Select/Listbox | shared/components/ui/Select.tsx | Authored keyboard popup; reuse in admin |
| Form | shared/components/ui/FormField.tsx + feature Zod schemas | Labels, field errors, preserve failed input, no duplicate submits |
| Date | article-dates.ts / native date inputs | Preserve publication date semantics; no public Updated |
| Scrollbar | app/globals.css | Document owns long forms; tables may scroll internally |
| Toast | Inline role=status/alert in owning workflow | Persistent actionable outcomes, no raw database errors |
| CRUD | feature server actions + admin-auth.ts | Authorize every action; existing redirects retained |
| Dialog | shared/components/ui/ConfirmDialog.tsx + native dialog | Focus trap/return, Escape, background inert, scroll cleanup |

Site Layout draft/save/publish/rollback stays on the editor; server version is authoritative. Save failure retains local edits; stale version asks reload before retry. Publishing affects only saved draft and requires explicit confirmation. Rollback replaces draft and live composition with an immutable revision, creating another revision. Public preview never exposes draft without a valid admin session. Existing uploads/crops remain unchanged in behavior.

Search/filter state belongs to URL; results are server rendered. Disabled/empty states name the reason and a recovery action. No fake successes or unsupported signups. Reversible local section removal supports Undo. Dirty editor navigation uses app confirmation; browser close uses beforeunload. Runtime and integration tests must cover auth, conflicts, preview separation, rollback and unavailable content.

Publication calendar dates use UTC through `formatArticleDate` in `features/articles/lib/article-dates.ts`; timestamps remain unchanged. Campaign scheduling also uses explicitly labeled UTC inputs and start-inclusive/end-exclusive eligibility.

The magazine introduction and editorial feature are retained homepage capabilities. Editors may disable either independently without deleting configuration; hidden sections remain reorderable and recoverable. Default, saved draft and published revision are distinct states.

Campaign editing separates saved draft from live creative, preserves failed/conflicting input and checks revisions. Uploads authorize and decode actual bytes. One server plan supplies all eligible positions. Internal aggregate measurement excludes previews and never blocks navigation. See docs/admin/ADVERTISING.md for serving, limits and recovery.

The masthead reserves a constant 154px in desktop document flow and 60px on mobile. The sticky reservation has a -90px top offset; its painted surface follows the first 90px of scroll from 154px to 64px with an equal compensating translation. This preserves document coordinates without leaving a blank strip between the header and hero. Scrolling upward beyond those first 90px does not expand it; navigation remains available through Menu. It sits below the optional document-flow promotion, which scrolls away. Anchors account for the compact header. The menu reveals downward from the top and dismisses upward from the bottom. Stories is a single hover region with a separate keyboard/touch disclosure; its label remains a route link. Native navigation, distributor and confirmation dialogs trap/restore focus and clean up scrolling; shared Select popups stay in the modal top layer.

Selected action focus is a 3px ring with 4px offset, pink on light surfaces and pale pink on dark. Hover changes color, border and shadow without translating content. Reduced motion removes transitions. Capsules expose state with aria-pressed when toggling; links remain links. Do not copy the reference gallery, forced-hover demo classes or its example editorial row placement into product UI.

Admin action typography is always Inter, including primary buttons, login, dialogs and editor controls. The selected editorial serif is limited to the public landing composition and its content preview. Primary color, shape and states remain shared.

Action/field focus adds a two-tone paper/plum contrast keyline inside the selected pink outline (reversed on dark surfaces). The supplied pink alone falls below 3:1 on Nude and the introduction gradient, so the keyline preserves visible focus there.

Advertising admin copy and dialogs use Russian; other workflows and stored editorial/advertiser content keep their language. The approved workspace reference and local-only test fixture instructions are in `docs/design/ADVERTISING_WORKSPACE.md`. Campaign filters, view, period and pagination live in the URL and are preserved on return from the editor. The current-edit placement schematic is distinct from the actual saved-page preview. Automatic placement resolves to explicit compatible saved slot IDs; the server's published loop and page placement settings remain authoritative. Reusable uploads are owned by advertising AssetPicker/AssetUpload; scaled page previews share ResponsivePreview with Site Layout.

Article library view/tab/status/search/category/subcategory/sort/page live in the URL and survive edit/back. `Pill`, `PillLink`, and `PillSelect` are shared status owners; passive pills have no interaction role, filter links expose `aria-current`, and status menus retain shared Select keyboard behavior. See `docs/design/ARTICLES_WORKSPACE.md`. Existing article slugs change only through explicit slug input/reset. Publication inputs are explicitly UTC and unchanged values preserve the exact stored timestamp. Local live placement previews never save or measure content; the full-page preview retains authenticated, no-cache/noindex behavior.

The unsaved article hero preview and public article share `ArticleOpening`, layout resolution and `ArticleHeroMedia` crop placements. Desktop/tablet/mobile preview frames use 1440/768/375 CSS pixels, with container queries matching public viewport behavior. Preview controls do not publish, persist content, or emit advertising events. Shared `Checkbox` keeps native input semantics, Space toggling, indeterminate state and visible focus. Configured advertisements reserve their format dimensions before media loads; absent campaigns render no unit, and failed media retains the same frame with a readable recovery link.

Subscriptions preserve search/status/channel in the URL; Distributors preserve search/map visibility. Status and delivery selectors reuse shared PillSelect and existing authorized mutations. Review findings and measurement definitions use native disclosures; original values and recovery guidance remain available. Site Layout structural thumbnails accompany an interactive preview rendered by the actual public components. Working, saved, published and default previews remain separate; only explicit save/publish mutations persist changes. See docs/design/DASHBOARD_WORKSPACES.md.

Public printed-copy requests use independent English labels, validation and success messages. Russian admin labels and distributor validation remain unchanged; this separation also covers the user-facing receipt email. Public route motion preserves native links, modifier-click, external links, hash links, downloads and browser history. Reduced motion bypasses the route curtain.

Layout Studio v2 section hints are dismissible hover previews, with full native modal previews on activation. Subcategory filters use stored tag membership and configured colors. Asset naming is separate metadata keyed by the original ad asset ID; it never rewrites stored media or campaign references. See `docs/design/LAYOUT_STUDIO_V2.md` and `docs/admin/ASSET_NAMES.md`.
