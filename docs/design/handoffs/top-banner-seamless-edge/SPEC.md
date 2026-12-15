# Top banner — seamless edge

Status: approved by the user on 2026-12-15 (variant 09 "Seamless edge", refined as R1; H02 confirmed and F01 changed to a dark band the same day). Items marked **Proposal** or listed under assumptions are not approved decisions.
Target: the top ad slot on every public page (`PublicSiteLayout` → `AdUnit` with `slot === "top"`) and the masthead directly below it.
Scope: the band that holds the top creative, its visible disclosure labels, how it meets the masthead and the page's first surface, its behaviour during rotation and scroll, and the per-asset edge colours that drive it.
Preserve: campaign rotation and pause behaviour, event tracking (`delivered` / `viewable` / `click`), creative sizes and validation, the `<picture>` source switch at 639px, link `rel` rules, the masthead's content, search/menu panels and docking formula, section/article ad slots (`.ad-section`), all stored campaigns and uploaded files.
Canonical guidance: `AGENTS.md`, `DESIGN.md`, `UX-CONTRACT.md`, `docs/design/ADVERTISING_WORKSPACE.md`, and `docs/design/handoffs/advertising-rotation/SPEC.md` (P01–P05 rotation rules still apply).

Reference: [`reference.html`](reference.html) is one self-contained file (fonts, images and script inlined) and opens straight from disk. Deterministic states use the query `?page=home|stories|article|about|lookbook&ad=rotate|0|1|2|unknown|none&bar=0&w=<demo rotation seconds>`:

- `ad=0` is Maison Orée, a dark creative with equal edges.
- `ad=1` is Luméa, with a cream left edge and a blue right edge (split edges).
- `ad=2` is Atelier Sève, an unpaid campaign with a 728×90 desktop file and a 320×50 phone file.
- `ad=unknown` shows a creative whose edge colours are not stored.
- `ad=none` shows the page with no top campaign.

The toolbar's **▶ Play scroll** runs the scroll demo. All campaigns, pages and copy are synthetic. Page layouts are simplified stand-ins for the live routes; only the band, labels, masthead placement and first surface are requirements.

## Requirement index

| ID | Priority | Required change | Reference | Production source (verified) | Check |
|---|---|---|---|---|---|
| B01 | MUST | The top slot becomes a **full-bleed band** with no padding, radius, frame or shadow. Its background is split at the centre: the left half is the creative's left edge colour and the right half is its right edge colour (`linear-gradient(90deg, L 0 50%, R 50% 100%)`). The seam is always hidden behind the creative. The creative is centred at its file width (970 or 728 on desktop; 320 below 640px) and keeps its aspect ratio. Between 640px and the file width it scales down to the viewport width. The band's height equals the creative's height, plus the label row where B04 applies. | `?page=stories&ad=0`; `screenshots/desktop-stories-1440.png`, `desktop-split-edge-1440.png`, `desktop-728-promotion-1440.png`, `tablet-split-edge-1024.png` | `app/globals.css` `.ad-top`, `.site-page > .ad-top` (8px padding, removed), `.site-page:has(.editorial-home) > .ad-top`, `.ad-top .ad-frame`; `features/lookbook/components/timeline.css` `.site-page[data-page="lookbook"] > .ad-top`; `features/advertising/components/AdUnit.tsx` `AdUnit`, `Artwork` | V01, V03, V04 |
| B02 | MUST | Desktop and phone files have their own edge pairs. The band shows the pair of the file that is actually displayed, **at first paint**: no wrong-colour flash before hydration. **Proposal:** render both pairs as inline custom properties and select with the same `(max-width: 639px)` media query the `<picture>` uses, rather than the client-side `mobile` state. | `?page=stories&ad=1` at 375 and 1440 | `AdUnit.tsx` `mobileQuery`, `useSyncExternalStore` (server snapshot is desktop) | V03, V08 |
| L01 | MUST | Visible disclosure. The label is "Advertisement" when `paid`, otherwise "Promotion" (ru: "Реклама" / "Материал", as in `AdUnit` today), followed by the advertiser name. **≥ 1400px:** the label sits in the left margin and the advertiser in the right margin, vertically centred, `clamp(12px, 3vw, 40px)` from the viewport edges. **< 1400px:** one row, "Label · Advertiser", above the creative. The row is as wide as the creative, has a left inset of 12px (0 below 640px) and padding of 8/6px (7/5px below 640px), and its background is the left edge colour. Type: Instrument Sans 600, 10px, uppercase, letter-spacing .24em (margins) / .22em (row). The `aside` keeps `aria-label` = the label. | `screenshots/desktop-stories-1440.png`, `desktop-label-row-1399.png`, `mobile-split-edge-375.png` | `AdUnit.tsx` `label` (today only the `aria-label`) | V05 |
| L02 | MUST | Label colour follows the edge it sits on. If the edge's WCAG relative luminance is above 0.22, use `#2a1a1e`; otherwise `#f6ece6`. Each label keeps a contrast of at least 4.5:1 against its own edge. | any `ad=` state | new | V05 |
| S01 | MUST | No foreign strip between the band and the masthead. The masthead's 14px top offset (8px ≤ 760px) sits on the page's **first surface colour**: About uses the `.about-doorway` plum `#801d3d`, Lookbook keeps `--velvet-800`, and Stories and Article stay white. On Home the hero starts **flush** under the band and the pill keeps its 14px offset over the hero. The reference uses `translate`, because a top margin on the pill collapses through the zero-height masthead and recreates the strip. | `desktop-about-1440.png`, `desktop-lookbook-1440.png`, `desktop-home-1440.png`, `mobile-about-375.png` | `features/about/components/about.css` `.about-doorway`; `shared/components/public/masthead.css` (`.journal-masthead:has(...)` height 0, `.site-header` padding); `PublicSiteLayout.tsx` `data-page={pageKey}` | V01 |
| H01 | MUST | Scroll. The band is not sticky and scrolls away with the page. Docking keeps the current formula and starts only once the band's bottom has passed: `t = clamp((scrollY − bandBottom) / 215)` with smoothstep, and a step under reduced motion. After docking, the pill sits 14px from the top (8px ≤ 760px). | **▶ Play scroll**; `desktop-home-scrolling-1440.png`, `desktop-home-docked-1440.png`, `desktop-stories-docked-1440.png`, `mobile-home-docked-375.png` | `shared/components/public/SiteHeader.tsx` docking effect (`previousElementSibling.matches(".ad-top")`: keep that hook or update it together) | V02 |
| H02 | MUST | One masthead width: `min(1360px, 68vw)` above 1100px, `100vw − 2 × clamp(12px, 3vw, 40px)` from 761 to 1100px, and `100% − 24px` at 760px and below. It applies before and after docking, including Home. This replaces today's `78vw → 68vw` docking width, so the band, the creative and the pill no longer disagree around 1024px. Confirmed by the user on 2026-12-15. | `desktop-stories-1440.png`, `tablet-split-edge-1024.png` | `masthead.css` `--dock-width` | V01 |
| R01 | MUST | Rotation. When the campaign changes, the creative, both band halves, the label-row background and the label text change **together**. The creatives cross-fade: the outgoing one fades out while the incoming one fades in, overlapping, over 500ms with `cubic-bezier(0.22, 0.61, 0.36, 1)`. The edge colours transition over the same 500ms; this needs them registered with `@property` (`syntax: '<color>'`). Under `prefers-reduced-motion: reduce` everything swaps instantly. Rotation timing, pause and event attribution stay as in `advertising-rotation/SPEC.md` P01–P05. | `?page=stories&ad=rotate&w=2` | `AdUnit.tsx` (`Artwork` is keyed by campaign + asset, so today it remounts without a fade); `useRotation.ts` | V06 |
| F01 | MUST | Edge colours unknown, or the creative failed to load (the existing "Creative unavailable" state). The band is **dark on every page**: both halves `--velvet-900` (`#380D1B`), never the page's light surface. It gets 8px vertical padding, and the creative has a 1px outline `rgb(255 255 255 / .16)`. Labels follow L02 for that colour (`#f6ece6`). | `desktop-edge-unknown-1440.png`, `desktop-about-edge-unknown-1440.png` | `AdUnit.tsx` `failed` state | V07 |
| F02 | MUST | No top campaign: there is no band and no empty strip, and the masthead keeps its 14px offset from the top. | `?ad=none`; `desktop-no-banner-1440.png` | `PublicSiteLayout.tsx` `{top && <AdUnit … />}` | V07 |
| E01 | MUST | Edge data. Sample both outer edges when an asset is uploaded and store them with the asset as nullable values; `null` means unknown (F01). Expose them on `Asset` and therefore on `AdTurn.desktop` / `AdTurn.mobile`. **Proposal:** in `inspectAdMedia` (sharp, which already decodes the file), take the outer 2px columns on each side and use the median colour. Store `null` when the column isn't uniform (per-channel standard deviation above 12) or isn't fully opaque. Animated files use frame 0; videos store `null`. Storage is additive: either nullable `edge_left` / `edge_right` text columns on `ad_assets`, or a side table like `ad_asset_names` (drizzle 0018). | — | `features/advertising/server/media-validation.ts` `inspectAdMedia`; `app/api/advertising/upload/route.ts` (insert into `adAssets`); `features/advertising/db/advertising-schema.ts` `adAssets`; `features/advertising/lib/model.ts` `Asset`, `AdTurn`; `features/advertising/server/queries.ts` (asset selects) | implementation |
| E02 | MUST | Existing assets. A backfill script fills edges for assets that are already uploaded. Test the migration and backfill on a disposable database. Never run them against production as part of this UI work (AGENTS.md); until the backfill runs, older campaigns render with F01. | — | new script | implementation |
| A01 | MUST | Accessibility. The creative link keeps its visible focus ring and existing `alt` text. Labels are real text, not images, and not `aria-hidden`. No horizontal document scroll from 320 to 1440px. Reduced motion is honoured (R01, H01). | all | `AdUnit.tsx` | V05, V09 |
| X01 | OUT OF SCOPE | Section and article slots (`.ad-section`), the admin campaign editor, manual edge overrides, rotation order and timing, and event tracking. The admin layout previews (`InteractivePreview.tsx`, `ArticleLayoutPreview.tsx`) render `AdUnit` and will pick up the band automatically. Check them; don't redesign them. | — | — | — |

## Responsive rules

| Viewport | Band and labels | Masthead |
|---|---|---|
| ≥ 1400px | Creative at file width (970/728), centred; the rest of the band is edge colour. Label in the left margin, advertiser in the right margin. | `min(1360px, 68vw)`, 14px below the band |
| 1101–1399px | Same band; one label row above the creative, as wide as the creative. | `min(1360px, 68vw)` |
| 761–1100px | Same; below 970/728 the creative scales to the viewport width, so the edges show only beside a 728 file. | `100vw − 2 × clamp(12px, 3vw, 40px)` |
| 640–760px | Same as above. | `100% − 24px`, 8px offset |
| < 640px | Phone file 320×100 or 320×50, centred; the row is 320px wide with no inset. Edge pair from the phone file. | `100% − 24px`, 8px offset |

Test both sides of 1400px (1399/1400) and 640px (639/640).

## Interaction contracts

| ID | Given / when | Then | Motion · data · a11y |
|---|---|---|---|
| H01 | Page loaded at the top; the user scrolls down. | The band leaves with the content. Docking does not start until the band's bottom is above the viewport; the masthead then docks over 215px of scroll. Scrolling back up reverses this, and the band returns in its place. | Formula unchanged; step under reduced motion. Home pill floats over the hero until docked (existing). |
| R01 | Rotation reaches the next campaign. | Creative, edge colours, label-row background and label text switch together. | 500ms cross-fade + colour transition, `cubic-bezier(0.22,0.61,0.36,1)`; instant under reduced motion; hidden tab doesn't advance (existing). |
| B02 | Viewport crosses 639/640px. | The image source and the band's edge pair switch together; no colour from the other file is shown. | Pure CSS media query (proposal). |
| F01 | Edges `null`, or the image fails to load. | Dark `--velvet-900` band (8px padding, hairline outline, light labels) on every page. | Same structure; no layout jump larger than the 16px padding. |
| F02 | No top campaign for the page. | No band; masthead at 14px. | — |

## Verification scenarios

Run `node docs/design/handoffs/top-banner-seamless-edge/reference-check.mjs` from the repo root. It opens `reference.html` from disk with the network blocked, checks 8 widths × 5 pages × 5 banner states, and regenerates `screenshots/`. Status below is for **the reference** on 2026-12-15; production is not yet implemented.

| Scenario | Requirements | Fixture / viewport | Steps | Expected | Reference status |
|---|---|---|---|---|---|
| V01 | B01, S01, H02 | `ad=0`, every page; 1440, 1024 | Load. | Band is edge to edge, creative centred at file width, no strip between band and masthead; About and Lookbook plum up to the band; Home hero flush under the band. | verified |
| V02 | H01 | Home and Stories `ad=0`; 1440, 375 | Scroll to just above the band's bottom, then 400px further; scroll Home to 700 (375: 500). | Dock value 0 before the band's bottom passes, 1 after; docked pill 14px from the top (8px on phone). | verified |
| V03 | B01, B02 | `ad=1`; 1440, 1024, 375 | Load. | Left half cream, right half blue; seam hidden behind the creative; phone uses the phone pair. | verified |
| V04 | B01, L01 | `ad=2`; 1440 | Load. | 728px creative centred with edge colour on both sides; labels read "Promotion" / "Atelier Sève". | verified |
| V05 | L01, L02, A01 | all pages and states; 1440, 1400, 1399, 1280, 1024, 768, 375, 320 | Load. | Margin labels at ≥1400px and the row below that; labels never within 16px of the creative; every label ≥4.5:1. | verified |
| V06 | R01 | `ad=rotate&w=2`; 1440, motion on/off | Wait for the first change. | Band colours and label change to Luméa. With motion, two creatives overlap during the fade; under reduced motion the swap is instant. | verified |
| V07 | F01, F02 | `ad=unknown` on Stories and About; `ad=none` | Load. | Dark velvet band with an outline and light labels (≥4.5:1) on both white and plum pages; with no campaign, no band and a 14px offset. | verified |
| V08 | B01, B02 | `ad=2`, `ad=1`; 375 | Load. | 320×50 and 320×100 phone files keep their proportions; label row above the creative. | verified |
| V09 | A01 | all | Load at every width. | No horizontal overflow; no creative content clipped; no console errors. | verified |

Production acceptance: repeat V01–V09 on the real routes (`/`, `/articles`, an article, `/about`, `/lookbook`) with synthetic campaigns. Cover the split-edge, 728×90, 320×50, edge-unknown and failed-image cases at 320/375/768/1024/1440, plus 1399/1400. Also open the admin layout preview once (X01).

## Assumptions, conflicts and blockers

- **A1 — edge sampling and storage (E01) are proposals:** the 2px median, the uniformity threshold of 12 and the column-or-table choice. The requirement is only that each asset has a left and right colour or `null`, available at render.
- **A2 — visible disclosure is new.** Today the label exists only as `aria-label`. The Russian strings reuse the existing `AdUnit` ones; the "·" separator and uppercase styling come from the reference.
- **Working tree:** `app/globals.css`, `features/lookbook/components/timeline.css`, `shared/components/public/PublicSiteLayout.tsx` and `features/site-layout/components/*` have uncommitted user edits. Preserve them.
- **Blocker for full fidelity:** until E01 and E02 land, every campaign renders the F01 dark fallback. That is correct behaviour, but it is not the full seamless look.
