# Remaining dashboard workspaces

The article and advertising workspaces remain the composition references. Overview, Analytics, Content review, Subscriptions, Distributors, Site Layout and Magazine editions extend their compact paper panels, clear hierarchy, Inter UI, Chrome Nude surfaces and shared semantic pills. Supporting explanation is available through disclosures rather than repeated introductory paragraphs.

- Overview keeps the approved line component exclusive to its recent-article queue. Publication checks link to their owning workflows.
- Analytics shows ten measured article rankings and tag bars, with exact counts and access to the full article statistics. Bars are relative to the largest displayed value, not a time trend. Measurement definitions remain available; manual display counts are excluded and overlapping tag totals are identified.
- Content review stays read-only. Findings expand into original/suggested values and field paths. Category coverage comes from the existing inventory; no editorial corrections are automated.
- Subscriptions use `q`, `status` and `channel` URL state; Distributors use `q` and `visibility`. Filter counts respect the current search/channel. Distributor results retain the 100-record limit and identify when a narrower search is needed. Status/delivery changes reuse authorized actions and shared PillSelect. Notification outcomes and manual-follow-up guidance remain available.
- Site Layout pairs structural section thumbnails with properties and the real saved-draft preview. Thumbnails are schematic, not a live content rendering. Draft/published separation, saved version checks, visibility, keyboard reorder, section recovery, publication confirmation and revision rollback retain their existing owners. History is a disclosure, opened automatically on paginated history URLs.
- Magazine editions presents the existing cover archive first. Selection, upload locking, PDF preview, original file, prepare-cover, replacement and confirmed removal remain intact. No cover assets are synthesized.

No schema change, migration, production seed, content backfill or new external service. All existing URLs, IDs, article data, issue dates, crop derivatives and upload endpoints remain compatible. Rollback is a code revert; no database rollback is needed. New optional URL filter parameters can be removed without changing stored records.

Browser verification uses explicitly guarded localhost `_test` fixtures and removes the added records afterward. PDF test bytes are fulfilled within Playwright; production uploads and email delivery are not exercised by these tests.
