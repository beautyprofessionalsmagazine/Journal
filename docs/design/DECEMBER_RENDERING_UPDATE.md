# December 8 Journal rendering update

The user's change list is the instruction. `references/about/13-velvet-passage-final.html` supplies visual direction; its example issue records, biographies, navigation and scripts are not production authority.

## Changes

- First-view article content is not hidden behind a pending scroll callback. Documentary image shutters and heading lettering use viewport observation; illustrations retain their own motion. Keyboard focus finishes pending reveals, and reduced motion keeps static content.
- The homepage camera holds its opening before zooming. Scroll anchoring is disabled on the changing camera track. Ultrawide scenes reserve enough illustration height to keep the headline clear of the hands.
- Editorial frames expand to 1920px on large desktops. Reading measures remain separate. Hero `sizes` describes the cover-scaled artwork on tall screens, rather than requesting a phone-width bitmap for a much wider image. Article derivatives remain stored unchanged; when their pixel dimensions cannot cover the display at the device pixel ratio, the same saved crop is rendered from the original.
- The category selector reserves stable category/subcategory columns and gives each column its own bounded scrolling area. The popup has a separate rounded surface and no extra outer scrollbar. Article grid card actions align at the bottom. UTC presentation labels are removed from the list; date semantics and editor timezone labels remain unchanged.
- The supplied long logo now appears in public and admin branding, homepage issue previews, and the social image.
- The second homepage scene includes a clearly labelled issue design preview beside the plant. It does not create an edition record.
- About uses the reference doorway, architectural and olive passages, a turning issue preview, supplied portrait, existing publication copy, real story links and contact details. Reduced motion and narrow layouts remain a normal document flow.

## Assets

Built-in image generation was used (not the API CLI).

`public/images/velvet/wordmark-long.webp`: generated with transparent alpha from the supplied long logo; tightly trimmed and exported losslessly, 1935 × 464.

Logo prompt: Remove only the white background from this exact supplied Velvet long logo. Preserve every letter, flourish, color and horizontal rule exactly. Text reads Beauty Professionals magazine above Velvet. Crop transparent margins closely to the full artwork; no redesign. Output a crisp high resolution transparent PNG for website masthead.

`public/images/velvet/hero-redraw-candidate.webp`: generated redraw retained for review, 1672 × 941. It is deliberately not substituted for the existing 3344 × 1882 cinematic hero. Both generation attempts returned 1672 × 941, including the explicit 4096 × 2304 request. A genuinely higher-resolution recreated hero remains outstanding; enlarging the candidate would not restore detail.

Hero prompt: Produce a 4096 × 2304 pixel output image, high resolution 4K. Recreate the supplied editorial hero with crisp new detail and no blur or compression. Exact same composition and geometry: both burgundy sculptural women at lower left and right, arches behind, large empty pale pink upper center for headline. Preserve all positions and colors, no text and no plant. Maximum resolution is essential: this asset fills a 2560px desktop screen and is zoomed. Return a 4096 pixel wide image, do not return 1672px.

The supplied portrait is stored as `public/images/velvet/about-portrait.webp`. The doorway SVG is extracted from the supplied visual reference. No article source image, crop derivative, slug, author, date, ISSN, or publication record was rewritten.

## Validation and rollback

Lint, TypeScript and the unit suite passed: 335 tests passed, 2 optional integration tests skipped. Webpack production builds passed. Chrome checks covered home, stories, an existing article and About at 320/375/768/1024/1440/1920/2560px, with no horizontal overflow, hidden initial article content, or browser errors. Client-side article navigation, Back and reduced motion were checked. The authenticated category popup was checked without changing records: two columns, no outer scrollbar. Screenshots and read-only verification scripts are under ignored `test-results/journal-review/`.

No migrations, seeding, layout publication or deployment. Roll back the code commit to restore rendering; there is no database rollback. The new assets are additive. Existing low-resolution source photography can still limit large-screen detail.
