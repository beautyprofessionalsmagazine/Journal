# UI/UX and advertising release evidence

User override: preserve the magazine introduction and editorial feature; fix their layouts and allow each to be disabled from Site Layout. No deletion of these capabilities. Source: supplied implementation brief and HTML audit; the audit is observational evidence, not authority to rewrite production records.

Branch: codex/editorial-advertising-release. Baseline: lint and TypeScript pass; 279 tests pass, two local-database tests skipped. Stack installed: Next 16.3.5, React 19, Drizzle 0.45, TipTap 3, Vercel Blob and Sharp. The configured database is remote; all migrations and mutation verification use a disposable local database.

Design resolution: PDF p15 explicitly approves the introduction gradient. Preserve it using semantic tokens. Shared Button, FormField, Select and ConfirmDialog remain canonical. Publication calendar dates use UTC everywhere; stored timestamps are unchanged.

| Finding | Scope | Disposition / evidence |
| --- | --- | --- |
| H01 | Put a real story in the opening viewport | In progress |
| H02 | Give the current issue one primary home | In progress |
| H03 | Make editorial topics discoverable earlier | In progress |
| H04 | Match section size to the amount of editorial content | In progress |
| H05 | Create a deliberate headline and casing hierarchy | In progress |
| H06 | Separate photographic storytelling from poster artwork | In progress |
| H07 | Review actual crops for faces and embedded lettering | In progress |
| H08 | Use short card excerpts instead of entire introductions | In progress |
| H09 | Serve stored cover thumbnails before opening a PDF | In progress |
| H10 | Unify the existing palette through semantic tokens | In progress |
| H11 | Render the same publication date consistently | In progress |
| H12 | Avoid repeating the same large portrait before the article begins | In progress |
| H13 | Give long technical articles a navigation aid | In progress |
| H14 | Review empty alt text on meaningful inline images | In progress |
| H15 | Repair malformed rich-text link destinations | In progress |
| H16 | Reconsider public view counts as a reading aid | In progress |
| H17 | Align topic names and assignments with professional reader intent | In progress |
| H18 | Create a clearer path from advertising interest to inquiry | In progress |
| H19 | Use consistent names and correct small interface copy | In progress |
| H20 | Normalize sponsor logo proportions and optical size | In progress |
| H21 | Keep partner details proportional to the homepage | In progress |
| H22 | Use directional icons consistently with their destinations | In progress |
| H23 | Reduce the archive's repeated introductory furniture | In progress |
| H24 | Expose the active search query outside the mobile filter drawer | In progress |
| A01 | Restore the disabled Site Layout workflow | In progress |
| A02 | Distinguish the default layout from a published custom layout | In progress |
| A03 | Bring the layout preview into the editing workspace | In progress |
| A04 | Add scalable navigation to the article collection | In progress |
| A05 | Reduce article-row density and repair column meaning | In progress |
| A06 | Explain article views once, with an unambiguous label | In progress |
| A07 | Put writing and saving ahead of secondary editor actions | In progress |
| A08 | Keep draft action labels consistent across viewports | In progress |
| A09 | Separate publication identifiers from the author field | In progress |
| A10 | Expose an article draft preview in its public context | In progress |
| A11 | Replace implementation terminology with editorial language | In progress |
| A12 | Make placement crop previews easier to compare | In progress |
| A13 | Turn Overview into an editorial starting point | In progress |
| A14 | Clarify Overview metric labels and context | In progress |
| A15 | Stop comparing article inventory and traffic as one series | In progress |
| A16 | Give analytics a defined reporting period and measurement model | In progress |
| A17 | Make Lookbook review and publication stages explicit | In progress |
| A18 | Present Lookbook assets as editions with delivery information | In progress |
| A19 | Make the subscriptions empty state actionable | In progress |
| A20 | Align subscription promises with email delivery readiness | In progress |
| A21 | Replace the distributor zero dashboard with a useful first step | In progress |
| A22 | Make distributor classification and publication consequences explicit | In progress |
| A23 | Make loading geometry match the current admin shell | In progress |
| A24 | Add focused Advertising and reusable Media workspaces | In progress |

## Reference principles

[American Salon](https://www.americansalon.com/) supports a lead plus supporting stories and topic discovery. [Linear](https://linear.app/now/behind-the-latest-design-refresh) informs calm admin hierarchy. [W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide) supports visible motion/update controls. [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html) informs signature/decoder validation. [Google layout guidance](https://developers.google.com/publisher-tag/guides/minimize-layout-shift) informs reserved slot geometry; Journal does not integrate GPT.
