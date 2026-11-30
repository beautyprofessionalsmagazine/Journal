# UI/UX and advertising release evidence

User override: preserve the magazine introduction and editorial feature; fix their layouts and allow each to be disabled from Site Layout. No deletion of these capabilities. Source: supplied implementation brief and HTML audit; the audit is observational evidence, not authority to rewrite production records.

Branch: codex/editorial-advertising-release. Baseline: lint and TypeScript pass; 279 tests pass, two local-database tests skipped. Stack installed: Next 16.3.5, React 19, Drizzle 0.45, TipTap 3, Vercel Blob and Sharp. The configured database is remote; all migrations and mutation verification use a disposable local database.

Design resolution: PDF p15 explicitly approves the introduction gradient. Preserve it using semantic tokens. Shared Button, FormField, Select and ConfirmDialog remain canonical. Publication calendar dates use UTC everywhere; stored timestamps are unchanged.

| Finding | Scope | Disposition / evidence |
| --- | --- | --- |
| H01 | Put a real story in the opening viewport | Implemented: compact preserved intro and lead/three supporting stories. Browser checks place lead headline within 650px at 320/375/768/1024/1440; screenshots retained. |
| H02 | Give the current issue one primary home | Implemented: resolver deduplicates introduction/issue promotion; one current-edition utility and real archive exit. |
| H03 | Make editorial topics discoverable earlier | Implemented: professional topics follow the lead; wide masthead shows three actual available categories with existing overflow menu. |
| H04 | Match section size to the amount of editorial content | Implemented: content-aware lead/grid/list, empty-section omission and global story deduplication; sparse inventory regression tests pass. |
| H05 | Create a deliberate headline and casing hierarchy | Implemented: restrained headline/section scales, Playfair display and Inter reading/UI; inspected real long titles at all required widths. |
| H06 | Separate photographic storytelling from poster artwork | Preserved: opt-in artwork containment and existing photographic crops; advertising, covers and logos use contain. No original or derivative rewritten. |
| H07 | Review actual crops for faces and embedded lettering | Verified/preserved: invalid/zero-area crop and placement fallback tests pass; crop labels wrap. Existing face/poster choices require editorial review, not automatic recropping. |
| H08 | Use short card excerpts instead of entire introductions | Implemented: three-line card excerpts, full descriptions and bodies retained on detail pages. |
| H09 | Serve stored cover thumbnails before opening a PDF | Implemented: stored first-page WebP and page metadata, exercised on the 52-page edition. Homepage browser checks make zero PDF/worker requests; missing cover has a stable fallback. |
| H10 | Unify the existing palette through semantic tokens | Implemented: PDF p15 gradient retained via semantic tokens, Chrome Nude and existing fonts preserved; design lint and strict UI audit pass. |
| H11 | Render the same publication date consistently | Implemented: shared UTC formatter, with the exact near-midnight BBF timestamp regression. Stored publication dates unchanged. |
| H12 | Avoid repeating the same large portrait before the article begins | Editorial approval required: private Content review flags duplicate cover/body sources with originals. No portrait removed without review. |
| H13 | Give long technical articles a navigation aid | Implemented: TOC for structured articles of at least 700 words and three headings; stable anchors/sticky offsets, omitted for short articles. |
| H14 | Review empty alt text on meaningful inline images | Editorial approval required: empty alternatives listed privately with original image URLs and informative/decorative/complex-image review guidance. No guessed alt text. |
| H15 | Repair malformed rich-text link destinations | Implemented: shared URL validation/editor preview, new email-to-mailto normalization, safe legacy-link rendering and exact read-only correction proposals. Ambiguous citations require editorial review. |
| H16 | Reconsider public view counts as a reading aid | Implemented: duplicate public view figures removed; actual tracking and admin manual/measured semantics retained. |
| H17 | Align topic names and assignments with professional reader intent | Editorial approval required: taxonomy proposal uses actual category counts, preserves URLs and never guesses article assignments. |
| H18 | Create a clearer path from advertising interest to inquiry | Implemented: /advertise explains all four formats, placements, requirements and actual inquiry email; no fabricated rates, audience or guarantees. |
| H19 | Use consistent names and correct small interface copy | Implemented: story/stories, Contact and Magazine editions copy reconciled while preserving established URLs. |
| H20 | Normalize sponsor logo proportions and optical size | Implemented: stable contained logo canvases with Next Image fill/sizes; original proportions retained. |
| H21 | Keep partner details proportional to the homepage | Implemented: expanded partner description occupies a proportional full-width disclosure row; working semantics retained. |
| H22 | Use directional icons consistently with their destinations | Implemented: internal forward and external outbound directions distinguished; paid links include sponsored/new-tab security attributes. |
| H23 | Reduce the archive's repeated introductory furniture | Implemented: compact archive introduction and no redundant All Stories heading; consistent excerpts and dates. |
| H24 | Expose the active search query outside the mobile filter drawer | Implemented/browser-verified: mobile active query and immediate Clear active search update URL; existing reset/no-results recovery retained. |
| A01 | Restore the disabled Site Layout workflow | Implemented locally: existing 0008 and additive 0009–0012 tested on disposable PostgreSQL. Production migration readiness remains an explicit setup requirement. |
| A02 | Distinguish the default layout from a published custom layout | Implemented: Default layout for version-zero rows, separate saved Draft and Published revision states. |
| A03 | Bring the layout preview into the editing workspace | Implemented: side-by-side desktop preview and narrow Configure / Preview switch; selection retained and five-width reflow verified. |
| A04 | Add scalable navigation to the article collection | Implemented: server title/author search, category/status filters, sort, 20-row pages and URL-preserving edit return. Bulk operations intentionally remain out: existing per-article validation/authorization stays canonical. |
| A05 | Reduce article-row density and repair column meaning | Implemented: concise title/author/category/status/date/measured-view rows and useful mobile cards; long metadata stays in detail/editor. |
| A06 | Explain article views once, with an unambiguous label | Implemented: one Measured views column; manual display overrides are separate in advanced editing and analytics definitions. |
| A07 | Put writing and saving ahead of secondary editor actions | Implemented: primary save/publish beside article identity, nearby private preview, secondary Back and manual views below editing. |
| A08 | Keep draft action labels consistent across viewports | Implemented: aligned desktop/mobile draft/publish/update labels, pending locks and preserved input on failure. |
| A09 | Separate publication identifiers from the author field | Editorial approval required: exact anchored publication-ISSN suffix proposal preserves original byline in Content review. Canonical ISSN stays in shared/seo/site.ts; no guessed author/backfill. |
| A10 | Expose an article draft preview in its public context | Implemented: authorized one-hour current-content snapshot in real article presentation, no-store/noindex and no view tracking; invalid preview preserves input. |
| A11 | Replace implementation terminology with editorial language | Implemented: Article body and Magazine editions replace implementation terminology in editor/navigation; raw configuration stays in setup guidance. |
| A12 | Make placement crop previews easier to compare | Implemented: placement labels wrap; existing focal/ratio previews, keyboard movement and crop regressions preserved. |
| A13 | Turn Overview into an editorial starting point | Implemented: Overview links recent editing, drafts, layout/edition readiness, content review and scheduled/live campaigns. |
| A14 | Clarify Overview metric labels and context | Implemented: compact inventory/draft/actual-view counts with definitions; unavailable storage distinct from zero activity. |
| A15 | Stop comparing article inventory and traffic as one series | Implemented: removed unrelated inventory/traffic comparison chart; separate truthful measures. |
| A16 | Give analytics a defined reporting period and measurement model | Implemented: article traffic explicitly all-time because no history exists; campaign internal reporting offers genuine rolling 7/30/90-day totals and denominators. |
| A17 | Make Lookbook review and publication stages explicit | Implemented: upload-review-publish sequence, exact replacement/removal scope and static-cover preparation before publication; reader retained. |
| A18 | Present Lookbook assets as editions with delivery information | Implemented: edition date, source filename/size and stored page count; original PDF/mobile reader preserved. |
| A19 | Make the subscriptions empty state actionable | Implemented: paused digital signup explained, printed empty queue links to actual request form, integration readiness distinct from empty list. |
| A20 | Align subscription promises with email delivery readiness | Implemented: prospective sent/skipped/failed outcomes, manual recovery queue and independent request persistence. Disabled-provider path tested without sending; legacy delivery remains unknown. |
| A21 | Replace the distributor zero dashboard with a useful first step | Implemented: removed empty zero dashboard; bounded search, result/empty states and actionable distributor setup. |
| A22 | Make distributor classification and publication consequences explicit | Implemented: immediate-public lifecycle preserved, address/map preview and Publish distributor action; native focus-managed modal and shared Select. |
| A23 | Make loading geometry match the current admin shell | Implemented: loading skeleton matches light top navigation/gutters instead of obsolete sidebar. |
| A24 | Add focused Advertising and reusable Media workspaces | Implemented: focused Advertising list/editor/history/real-page previews, reusable validated media pickers within the workflow. No separate general-purpose DAM. |

## Reference principles

[American Salon](https://www.americansalon.com/) supports a lead plus supporting stories and topic discovery. [Linear](https://linear.app/now/behind-the-latest-design-refresh) informs calm admin hierarchy. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) supports visible motion/update controls. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) informs signature/decoder validation. [Google layout guidance](https://developers.google.com/publisher-tag/guides/minimize-layout-shift) informs reserved slot geometry; Journal does not integrate GPT.
