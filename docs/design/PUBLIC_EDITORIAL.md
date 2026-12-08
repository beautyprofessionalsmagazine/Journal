# Public editorial identity — December 2026

The user-selected Prata / EB Garamond pairing and supplied plum menu reference supersede older public typography and compact opening specifications. Chrome Nude colors, approved action geometry, publication data and administrator workflows remain authoritative.

## Composition plan

Plum Ink #2B1B2F frames the publication. Pearl #FBF7F4 is the reading surface; Skin Nude #EED5C6, Liquid Chrome #D3CBDC and Rose Mauve #9A5B72 connect the supplied illustrations to the page. No replacement palette.

Prata carries mastheads and main titles; EB Garamond carries navigation, descriptions, article text and credits. Inter remains the admin and operational control face. Font files are self-hosted with next/font/local. Prata and EB Garamond include their OFL licenses. Prata is the final user selection and supersedes both earlier display-font choices. Its bundled glyph advances and kerning provide stable, actual-text sizing for uppercase section titles, filling approximately 99% of the available width without stretching glyphs. The hero title is deliberately smaller, capped at 84px; body copy stays EB Garamond.

The quiet-opening reference supersedes the earlier split hero: one full-bleed supplied illustration, a centered headline near its lower edge, a concise deck, and approved inverse actions. Main story dividers span the landing canvas without max-width wrappers and use capitals. Supporting headings keep sentence case and a 30–46px scale. The editorial desks pair a compact introduction with illustrated category links. About uses a balanced two-column information spread; advertising and printed-copy invitations use compact icon, copy and action groups. Partners use a smaller heading above the supplied logo gallery. Real stories enter the following dark editorial spread with their documentary images and stored credits intact.

The header expands only at the top. Its 90px expanded portion scrolls away in exact sync with the first 90px of document travel, leaving a 64px sticky bar without a blank strip; the native menu reveals from top to bottom. Search remains left and Menu right. Available categories use the supplied unequal artwork grid with Iconoir symbols; informational routes pair an icon with a meaningful label.

The partners reference governs an equal-weight logo gallery. A fixed information face appears on hover or explicit keyboard/touch disclosure; the full existing partner text opens in the shared native modal. No new partners or unverified destinations are introduced.

## Motion and icons

The [Exhibition Magazine](https://www.exhibition-magazine.com/) reference was inspected in Chrome and its actual transition/appearance parameters reviewed: an eased page slide and 750ms rise/fade entrances with 75ms staggering. The implementation adapts these through GSAP React, a page curtain and ScrollTrigger batches. Menu motion is vertical per the user's explicit direction. Section rules reveal horizontally; the hero settles into place. No scroll hijacking or pinning.

[Iconoir](https://iconoir.com/docs/packages/iconoir-react) was selected over [Phosphor](https://github.com/phosphor-icons/react) for its fine 1.5px stroke and 24px grid. Only named SVG components are imported through `EditorialIcon`; there is no icon font or remote runtime dependency. Admin keeps its existing Lucide icons.

## Ownership

`app/editorial.css` owns public composition refinements; `app/globals.css` retains shared primitive/control tokens. `EditorialTitle` provides container-relative, length-aware scale with natural wrapping. `Checkbox` preserves native input semantics and owns checked, mixed, focus, error and disabled states.

Homepage configuration continues through `features/site-layout`. Saved/public separation, original article content, timestamps, authors, ISSN and crop derivatives are unchanged. The `SITE` configuration remains the publication-name source; this is not a logo or naming decision.

## Supplied assets

`public/images/editorial/*.webp` are optimized encodings of the seven supplied illustrations, with unchanged proportions. Fashion provides the full-bleed opening and a menu desk; beauty identifies its desk; voices and craft support the About narrative. They are conceptual artwork, distinct from stored article photography.

The preserved HTML files under `references/` are visual source material. Their illustrative links, fonts, copy and embedded scripts do not override production data, authentication, action rules or the user’s latest instructions.

The final partner marks use the supplied transparent IBPA and NePOP files and a background-extracted version of the existing Andreeva Consulting mark. The white IBPA mark is rendered in ink on the light gallery through CSS. Four-story grids form two complete rows, three-item compact rails form one complete row, and features without an issue pair image and copy instead of reserving an empty column.
