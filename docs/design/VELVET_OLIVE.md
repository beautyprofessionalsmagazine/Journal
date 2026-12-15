# Velvet / Olive — The Spark of Life

Approved December 5, 2026. Sources: `BeautyPro_Velvet_Olive_Clear_Semantics.html`, `BeautyPro_Homepage_01_05.html`, `Velvet_Final_Logo.svg` and the nine supplied editorial illustrations. The user's request is the instruction; reference code supplies visual evidence, not permission to import fabricated records or change application behavior.

## Token ownership

`app/globals.css` owns the exact Velvet and Olive 50–900 scales and functional success #34774D, warning #98600F, error #B83D3D and information #356DA0. White and #111111 are neutral reading colors. Existing color aliases adapt to these tokens for compatibility. Expressive compositions are dominated by Velvet #801D3D with restrained Olive #626B4D interruptions. Status colors communicate status only.

Bricolage Grotesque: structure and large headings. Piazzolla: editorial titles and expressive quotations. Instrument Sans: clarity, body, navigation, metadata, buttons and fields. Admin: Unbounded headings, Instrument Sans controls/body. Fonts are self-hosted with OFL licenses. Legacy published font selections remain readable/editable; new layouts default to the approved families.

## Composition

Homepage ownership stays in `features/site-layout`. Reference order: full-bleed illustrated hero, introduction, centered People & Perspectives feature with two supporting rails, Latest Stories, four illustrated Editorial Desks, In Conversation, real magazine edition, partners, print distribution, advertising, shared footer. Missing content suppresses unavailable modules. Existing saved/published ordering, IDs, selected content, visibility and ad slots remain intact. The new order is the default and can be applied using the editor's existing reset/save/publish workflow.

Use the diagonal Cut in the introduction and Olive interruption sparingly. Do not place text over illustrated faces. On narrow screens the hero copy precedes the complete illustration. Keep quiet reading surfaces, square editorial images, 12px shared action corners, visible focus and reduced motion. Shared UI/public component structures are unchanged; feature composition may change.

## Release / rollback

No database migration, seeding, historical article rewrite or production layout publication is part of this work. Deploying code changes identity; publishing homepage configuration remains an explicit editor action. Reverting phase commits restores styles/assets/defaults; legacy layout schema and font keys remain compatible.

## Layout Studio

Layout thumbnails use the original artwork and the same effective title defaults as the public renderer. They distinguish the central lead with two rails, illustrated hero, four desks, interview feature, issue band and conversion bands. Hover/full previews still render actual draft content through the authenticated preview route. Surface keys keep their legacy serialized values for compatibility, while labels show White / Velvet 50 / Velvet. Changing a layout never silently publishes it.

The follow-up header approval uses `Velvet_Logo_Transparent.png` as the sole visible header wordmark. It replaces the old publication text. The compact supplied symbol supplies browser/favicon and iOS touch icons at restrained scale. `scripts/generate-seo-assets.mjs` reproduces icons and the social share image from these assets.

## Verification — December 5, 2026

- `npm run lint` and `npx tsc --noEmit`: passed.
- `npm test`: 330 passed, 2 optional database tests skipped. With the disposable `LAYOUT_TEST_DATABASE_URL`, 331 passed and 1 unrelated integration test remained skipped. Layout authorization, draft/publish, conflict and rollback checks passed.
- `tests/e2e/velvet-identity.spec.ts`: all 11 Chrome checks passed. Public home, archive, category, article, about and advertising routes and admin overview, articles and Layout Studio were checked at 320, 375, 768, 1024 and 1440px. Checks cover horizontal reflow, font roles, default section order, the image-only header, mobile/tablet hero separation, actual authenticated iframe content and menu Escape/focus restoration.
- Automated axe WCAG A/AA scans of the public shell reported no violations at 320 and 1440px. This is scoped automated evidence, not a full accessibility certification.
- `npm run build -- --webpack` with an isolated output directory: passed. The final built server also passed all 6 public browser checks across the five widths. Screenshots were inspected for the homepage, article and Layout Studio; final corrections keep hero copy clear of faces on tablets and prevent overlapping partner excerpts.

All database/browser fixtures used a separate localhost `_test` database. No production records or published configuration were changed. Screenshots are generated under the ignored `test-results/velvet-identity/` directory. Reproduce with an explicit disposable `LAYOUT_TEST_DATABASE_URL` and `JOURNAL_TEST_URL` pointing to the corresponding local server.

Tooling limitation: the default Turbopack production build stalled, and the development server later aborted with an internal `turbo-tasks` restore panic. Verification therefore includes a successful webpack production build and checks against `next start`. The existing build script/bundler default has not been changed. Previously saved homepage ordering and font choices remain authoritative until an editor saves and publishes an updated configuration.

## Animated hero close-up

The wide artwork and the close-up share a camera transform. The plant remains a separate SVG. At 2.8× zoom the visible area is at most about 597 × 336 source pixels. For the detail layer, take a 768 × 480 crop from `public/images/velvet/hero-no-plant.webp` starting at (452, 461). This leaves room to blend along the edges during the approach.

The built-in image generator produced a 1586 × 992 restoration from that crop. Encode it with Sharp WebP quality 90, smart subsampling and effort 6 as `public/images/velvet/hero-closeup.webp`. After replacing either image, check the fingertips during the crossfade and the stem against the ridge at full zoom. The small vertical correction in `homepage.css` is specific to this drawing.

Generation prompt

> Edit the supplied crop by high fidelity super-resolution restoration. Output the highest available resolution, ideally 3072 x 1920, exact 8:5 landscape. This is a registration-critical detail layer for a zoom. Match the source pixel for pixel in composition and silhouette, proportions, position of both hands, every finger and every curve, blush pink colors, burgundy shading and the blank space between the hands. Keep the tiny fragment in the upper right. Draw the contours as razor-sharp clean smooth Bézier-like edges, remove stair stepping, crisp delicate rim lighting. Preserve the sleek stylized faceted Art Deco illustration, silky gradient shading and very fine print grain. No change in framing or color, no new objects, no plant, no text. The only change is restoring detail and edge definition at higher resolution.
