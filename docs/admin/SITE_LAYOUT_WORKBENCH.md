# Site Layout workbench

The existing `site_page_layouts` and `site_layout_revisions` tables now key composition, optimistic version checks and history by the validated public page key. No migration is required. Omitted command keys still mean `home`, preserving older homepage clients and revisions.

`lib/pages.ts` lists real static routes, each configured category and the shared article template. PublicSiteLayout resolves the request path supplied by the existing proxy. Homepage rendering remains in HomePage. Other pages supply their unchanged route output to the `pageContent` section; this mandatory section preserves article bodies, forms, structured data, original copy and page-specific workflows. Metadata and URLs remain owned by their existing routes. Additional editorial sections can be placed around it. Global navigation visibility remains owned by the homepage publication.

`lib/registry.ts` validates stable IDs, independent optional names (legacy names fall back to the section label), content, appearance and compatible variants. `LAYOUT_VARIANTS` gives each supported renderer an English name and structural thumbnail. The new two-column story layout reuses the same story components. Original page content offers its original layout and a centered reading frame. It cannot be deleted or hidden; its actual content continues to be edited by the appropriate editorial workflow. Unavailable events remain unsupported.

`server/preview-content.tsx` invokes the existing route content for authenticated previews, with ArticlePresentation's explicit preview mode disabling view tracking. `InteractivePreview` uses LayoutRenderer, the actual public renderer, in an isolated responsive iframe. It accepts validated configurations only from its same-origin parent and only for the authenticated page. Preview clicks select sections instead of navigating or submitting forms. Nothing is saved via postMessage.

The local working history is separate from saved draft, published and default configurations. Opening and selecting pages never mutates storage. Save checks the current server version; publish/restore operate atomically on that page. Page switches and navigation warn about unsaved changes. Publishing requires a summary and explicit confirmation. Restore retains the existing contract: it restores and publishes, recording another revision. Resetting a working draft is local and undoable.

To register a section, add its typed definition, schema-compatible data, layout names/thumbnails and renderer to the existing registry/renderer pair, then add compatibility and rendering tests. To register a public page, add its actual route to the page registry and its original content to the authenticated preview resolver. Do not add illustrative mockup routes or create a record for each article.

Rollback requires reverting the code. Existing homepage data remains compatible; additional page rows can stay dormant. New optional names and the two-column variant should be removed from affected saved drafts before running a pre-workbench binary that rejects unknown fields/variants. Do not erase revision history. No production migrations or seeds are part of this work.

## Supported pages

24 page entries: Homepage; About; Contacts; Advertise; Collaboration; Printed copy requests; Where to find; Current issue; Magazine editions; Archive; Stories; PhotoVogue; Video; Careers; Privacy policy; User agreement; Account; Fashion, Runway, Shopping, Beauty, Culture and Living categories; and one shared Article detail template. Existing empty/paused pages keep their honest state. This does not add them to public navigation or invent missing legal copy.

## Section and layout catalog

| Section | Compatible layouts |
| --- | --- |
| Magazine introduction (homepage only) | Compact introduction; Signature introduction |
| Editorial feature | Lead story and supporting rail; Editorial spread; Portrait feature |
| Feature and current issue | Story and edition |
| Latest stories | Three-column grid; Two-column grid; Featured story and grid; Editorial list |
| Interviews and people | Editorial list; Portrait gallery |
| About the magazine | Text and publication facts |
| Advertise and get featured | Statement and action |
| Partners | Partner logo grid |
| Professional topics | Topic index |
| Print distribution | Distribution statement |
| Original page content (non-home pages) | Original page composition; Centered reading frame |

The existing Events definition remains unavailable because no verified event source is connected. Enabled sections without eligible content block publication with an explanation. Hidden sections retain configuration. Names are independent from layout and public headings; layout changes retain IDs, sources, copy and appearance. Working history retains up to 80 local snapshots. Switching page/version prompts before discarding working edits; working edits are not stored across browser sessions until saved.

The preview presents actual current server content. It does not make a separate editable copy of original article bodies, route forms or legal documents. Those remain in their established editorial workflows. The protected original-content section can move or use a reading frame, and compatible modules can be added around it. This is an intentional content-preservation boundary.
