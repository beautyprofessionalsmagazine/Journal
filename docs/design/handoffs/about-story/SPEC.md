# About — storytelling page (F1 "Premiere")

Status: approved by the user on 2026-12-15. They chose reference F1, which is R1 "Premiere" with two fixes: the last arch opens straight onto the editions, and the selected month is a centred pill. Items marked **Proposal**, and everything under open questions, are not approved decisions.
Target: `/about`. The route is `app/(public)/about/page.tsx`, which renders `features/about/components/AboutPage.tsx` with `AboutMotion.tsx` and `about.css`.
Scope: replace the About page body with three acts.
- Act I: an opening hero, then a scroll-driven camera that flies through the real arch openings of five Velvet illustrations, with subtitles.
- Act II: the year's editions on a month timeline. Each edition rises, opens to a spread and carries one statement about the magazine.
- Act III: the creator, Sergei Andreev, revealed automatically.

The user excluded sections for articles and printed copies.
Preserve: route, `getStaticPageMetadata("about")`, site header, site footer, `SITE` facts (`shared/seo/site.ts`), `getLookbookArchive` and its unavailable/empty handling, shared `ButtonLink`/`TextLink`, and public route motion (DESIGN.md).
Canonical guidance: `AGENTS.md`, `DESIGN.md` (§Motion), `UX-CONTRACT.md`, `docs/design/VELVET_OLIVE.md` ("Do not place text over illustrated faces"), `docs/design/APPROVED_ACTIONS.md`.

Reference: [`reference.html`](reference.html) with [`reference.css`](reference.css) and [`reference.js`](reference.js). It is the approved F1 file with its exploration helpers bundled in. Serve it with [`serve.mjs`](serve.mjs), a loopback-only server that exposes this folder, `/public/fonts`, `/public/images` and `node_modules/gsap/dist`:

```
node docs/design/handoffs/about-story/serve.mjs 4651
```

Then open `http://127.0.0.1:4651/docs/design/handoffs/about-story/reference.html`.
- Deterministic entry points: add `?at=issues` or `?at=creator` to the URL. Add `?still` (or turn on reduced motion) for the still layout.
- [`reference-check.mjs`](reference-check.mjs) re-runs every check below and regenerates `screenshots/`.
- The badge "F1 · Handoff reference", the timecode values and the fixtures in `reference.js` (`S.copy`, `S.issues`, `S.creator`) are reference-only.

Assets in this folder:
- `assets/holes/*.png` and `holes.json`: arch openings traced from each illustration, 1672×941 source px.
- `assets/sergei-cutout.webp`: exploration cut-out of the portrait (see Q1).
- `issues/<edition>/NN.webp`: covers and two interior pages of each 2026 edition, extracted from the published PDFs for the reference (see Q3).

## Requirement index

| ID | Priority | Required change | Reference | Production source | Check |
|---|---|---|---|---|---|
| P01 | MUST | Page order: header → Act I `#arches` → Act II `#issues` → Act III `#creator` → footer. Remove the current passage panels, single-issue book, `.about-creator` spread, `.about-people` (articles) and the print-editions copy. For `.about-publication`, see Q7. | `reference.html` | `AboutPage.tsx`, `AboutMotion.tsx`, `about.css` | V01 |
| A01 | MUST | **Hero "Premiere"** plays automatically on load. It is not scroll-linked. Sequence: two velvet curtains part (1.6 s, `expo.inOut`), then the kicker, the h1 lines "The Spark" / "*of* Life" and the lede rise. Text sits over the empty garden sky on a soft light radial scrim. An outlined arch labelled "Step through" draws around the real door of `garden.webp` and tracks it. Curtains are removed when they finish. The first scroll range (`pre` 0.3) blurs and lifts the title away. | `screenshots/desktop-hero-1440.png`, `mobile-hero-375.png`; `R.heroes.premiere` in `reference.js` | new | V02 |
| A02 | MUST | **Arch travel.** Scenes in order: garden (centre door) → beauty (left arch) → architecture (right arch) → spark (left arch) → still-life (right arch). Each scene holds (45% of its segment), then the camera zooms through the scene's traced opening, which dissolves open over the first 34% of the zoom. The next scene is already visible inside the opening, scaling 0.84 → 1 about the opening, with a haze (`brightness 1.16→1`, `saturate .72→1`). Foreground shapes (plants, discs, hills, figures) stay in front of the opening. Segment length is 135svh per scene; scrub 1. | `desktop-arch-travel-1440.png`; `R.tunnel` | new; images `public/images/velvet/{garden,beauty,architecture,spark,still-life}.webp` | V03 |
| A03 | MUST | The arch masks ship as static assets from `assets/holes/` (PNG opening + `holes.json` boxes). The camera picks the box for the current viewport aspect ratio, so the opening fills the frame on phones and desktops. Replacing an illustration requires retracing its mask. | `assets/holes/` | new (proposed home `public/images/velvet/arches/`) | V03 |
| A04 | MUST | **Cinema treatment.** Letterbox bars grow to 12vh mid-zoom and retract (`sin(πp)`). Film grain sits at 10% opacity, plus a vignette. A slate reads "Scene II · Purpose — through the left arch" (or "— hold") with a running timecode. All of these are decorative and `aria-hidden`. | `desktop-chapter-1440.png`; `R.cinema` | new | V04 |
| A05 | MUST | **Subtitles.** Scenes 1–4 each show an h2 typed in character by character, plus a short paragraph, on a dark plaque near the bottom. Each fades out as that scene's zoom begins. Text never covers a face. | `desktop-chapter-1440.png` | copy: Q2 | V04 |
| H01 | MUST | **No empty screen between Act I and Act II.** The arch section stacks above the editions section, which overlaps it. The editions stage is already pinned underneath before the last arch starts to open, and the arch stage background is transparent. So the camera flies straight onto the editions heading and the spines standing on the ruler. The editions do not move until the arches end. During the last zoom, the slate leaves first (at zoom +0.02, over 0.08), then grain, vignette and bars (+0.1, over 0.3). The last scene goes to opacity 0 at 95% of its segment, so no hairline edge is left. | `desktop-handoff-1440.png`, `mobile-handoff-375.png`; overlap code in `reference.html` | new | V05 |
| E01 | MUST | **Editions stage** (olive-50). Heading "Four editions, *one year.*" with the kicker "Inside the magazine · 2026". A large outline count (01–04, desktop only). A month ruler from Jun to Dec 2026: Aug and Oct read "no edition". Every edition stands as a spine on its month, with a vertical label "№NN · Mon 2026". | `desktop-issue-open-1440.png` | `getLookbookArchive` (Q4, Q5, Q8) | V06 |
| E02 | MUST | **Edition motion** (scrubbed, scrub 1). The active edition lifts from its month in an arc (peak 14% of stage height) to the stage centre (desktop x 62% / y 48%; phones x 50% / y 38%). It swings up to −7° on the way out and +6° on the way back, scales 0.42 → 1 (phones 0.34 → 1), turns from spine to cover, and opens to a two-page spread. Then it returns to its month. The envelopes `R.lift`, `R.open` and `R.capOp` in `reference.js` define the exact timing. Progress runs −0.8 → 3.8 over the section. | `desktop-issue-open-1440.png`, `desktop-issue-bimonthly-1440.png` | new | V06 |
| E03 | MUST | While its edition is open, a caption shows a kicker "№NN · Month 2026 — topic", an h3 and a short paragraph. Only one caption is visible at a time. On desktop it sits in the left column; on phones it sits below the book. It never sits over a cover face. | same; `mobile-issue-open-375.png` | copy: Q2 | V06 |
| E04 | MUST | **Selected month** (user fix). Every month label is a pill-shaped box (26px tall, 24px on phones) whose left padding is larger by the letter-spacing (`calc(11px + .16em)` / `11px`), so the text is optically centred. Selecting a month changes only colour: white text on `olive-500` (#626B4D), and the tick grows from 7px to 12px in `olive-500` to meet the pill. No size or position changes. The playhead is an 11px `velvet-500` bead on the line with a 3px ring in the page colour. A bimonthly edition selects both its months. | `screenshots/ruler-selected-1440.png`; `.ruler` rules in `reference.css` | new | V06, V07 |
| C01 | MUST | **Creator composition** (velvet-800). The giant name "SERGEI / ANDREEV" sits twice: a filled version behind a background-free portrait cut-out, and an outline version in front of it. On desktop it is anchored at 29% of the photo's height, below the chin (the chin is at about 24%), so it crosses the torso, never the face. Left column: kicker, h2 "Sergei Andreev", lede and the "Read the latest edition" action. Right column: the quote, its source and a role/writes/editions list. Below 1024px the layout stacks: the name (outline exactly over the fill), then the photo, then the copy; the name ends above the photo. | `desktop-creator-1440.png`, `mobile-creator-375.png`; `R.creator` | portrait Q1, copy Q2 | V08 |
| C02 | MUST | **Creator motion is automatic.** It plays once when the section's top reaches 62% of the viewport and is never scrubbed. Sequence: 7 vertical slices of the cut-out converge (1.5 s, stagger 0.07 from the centre), the filled name rows rise (1.3 s), the outline name wipes in (1.4 s), then the copy fades up (1 s, stagger 0.07). | `R.creator` | new | V08 |
| C03 | MUST | "Read the latest edition" is a `ButtonLink` (light-on-dark variant, 12px corners) linking to the newest edition (`getLookbookEditionPath(newest)`). If there are no editions, it falls back to `/lookbook`, or is omitted when Lookbook is unavailable. The reference links to `#issues` (demo only). | reference | `shared/components/ui`, lookbook paths | V10 |
| X01 | MUST | **Reduced motion** (`prefers-reduced-motion`): no pinning, scrubbing, typing, curtains or grain. Act I becomes the five illustrations, each followed by its text. Act II becomes every edition open next to its caption, plus the ruler. Act III shows its final state. All text is visible; no horizontal scroll. | `mobile-reduced-motion-issues-375.png`; `?still` | `gsap.matchMedia` in `AboutMotion.tsx` | V09 |
| X02 | MUST | **Semantics.** One h1 (hero). Chapters, editions and creator use h2/h3. The illustrations use `role="img"` with the alt texts from `holes.json`. Decorative layers (ring, curtains, bars, grain, slate, ruler, count, duplicate name) are `aria-hidden`. Focus ring: 3px `#B47A96`. No horizontal scroll from 320 to 1440px. | reference | — | V01, V10 |
| X03 | OUT OF SCOPE | Articles and printed-copy sections. Admin and Lookbook pages. Schema changes, except where Q3–Q5 are answered with one. Creating new editorial copy without approval. | — | — | — |

## Responsive rules

| Width | Layout |
|---|---|
| ≥ 1024px | Hero title top-left over the sky, with the ring on the door. Editions: caption column left (≈31vw), book centred at 62% width, outline count right. Creator: three-column grid `1fr 34% 1fr`, name anchored below the chin (`--name-top`). |
| 768–1023px | As desktop for Acts I–II. The creator stacks, with the name above the photo. |
| ≤ 767px | Hero title from 64px below the masthead, at `clamp(50px,16vw,84px)`. Masks use the phone-aspect boxes. Editions: heading and kicker stacked, book centred at 38% height, caption at 56% height across the full width. Outline count and "no edition" captions are hidden. Month pills are tighter. |
| all | The sticky stages sit below the fixed masthead (`--mast`: 64px, or 60px ≤ 767px). On resize, recompute the overlap, layout and ScrollTriggers (debounced). |

## Interaction contracts

| ID | Given / when | Then | Constraints |
|---|---|---|---|
| A01 | Page loads | The hero intro plays once (≈3 s) without input | If the user scrolls during the intro, the scroll hand-off still applies. Explicit `fromTo` start values keep the intro and the scrub from conflicting (see `premiere.play`) |
| A02 | Scroll through `#arches` | The camera holds, then zooms through each opening in route order; scrolling back reverses exactly | Scrubbed; no snapping |
| H01 | Scroll past the last arch | The editions stage is revealed in place; its scrub starts only after the arches end | The overlap equals the scroll length of the last zoom + 6vh, computed from the arch section height (`overlap()` in `reference.html`) |
| E02 | Scroll through `#issues` | Editions rise, open and return one after another; the ruler selection and the playhead follow | Monotonic and reversible |
| C02 | `#creator` reaches 62% of the viewport | The reveal plays once | Scrolling away mid-play does not reverse it |
| X01 | Reduced motion | Still layout from the first paint | No ScrollTriggers created |

## Verification scenarios

All ran against `reference.html` on 2026-12-15 with system Chrome (`reference-check.mjs`: 151/151 passed, 0 console/HTTP errors), loopback only. Production is not verified.

| Scenario | Requirement | Viewport | Steps | Expected | Reference |
|---|---|---|---|---|---|
| V01 | P01, X02 | 320/375/768/1024/1440 | Hero, chapter, every edition open, creator | No horizontal page scroll | verified |
| V02 | A01 | all five | Load, wait 3.2 s, no scroll | Curtains hidden, title and "Step through" ring visible | verified |
| V03 | A02, A03 | 1440 | Read the route; load all masks | Sides centre, left, right, left, right; five masks load | verified |
| V04 | A04, A05 | all five | Scroll to scene II hold | Its subtitle is shown | verified |
| V05 | H01 | all five | Step through the last zoom, then to the end of the arches | Editions stage pinned with the heading in view at every step; editions unmoved; slate gone; at the end the last scene, grain, vignette and bars are at opacity 0 and the stage is transparent | verified |
| V06 | E01–E04 | all five | Scroll to each edition at progress j + 0.1 | Only its caption shown; selected months Jun / Jul / Sep / Nov+Dec; spread open (2.00 × page width) | verified |
| V07 | E04 | all five | Toggle every month's selected state | Label boxes keep their size; left padding > right padding | verified |
| V08 | C01, C02 | all five | Scroll `#creator` into view, then wait 4.5 s without scrolling | Copy and quote fully shown; at ≥ 1024px the name's top is below the chin line; below 1024px the outline name sits on the filled name and both end above the photo | verified |
| V09 | X01 | 375, 1440 | Reduced motion; scroll the whole page | Still layout, no hidden text, no horizontal scroll | verified |
| V10 | C03, X02 | all five | Focus the creator action | Visible focus ring (≥ 2px outline) | verified |

## Assumptions, conflicts and open questions

- **Q1 Portrait.** The cut-out was made on a Mac with Apple Vision from `public/images/velvet/about-portrait.webp`, and it assumes that photo is Sergei Andreev. Production needs either an approved, professionally cut transparent portrait or sign-off on this file, plus confirmation of identity.
- **Q2 Copy.** These lines are exploration drafts and need editorial approval:
  - the five chapter lines (Act I) are adapted from the current About copy;
  - the four edition statements and topics (Act II);
  - the creator lede.

  The real facts are the quote ("I'd rather invite you to remember the moments that led us somewhere better.", Cover Story Note, November–December 2026), the role "Editor-in-Chief", the ISSN and the edition dates and page counts. Nothing is in production data for Sergei yet. **Proposal:** a small typed constant in `features/about`, reviewed by the editor.
- **Q3 Spreads.** `Lookbook` carries `coverUrl`, `pageCount` and the PDF, but no interior page images. Options:
  - (a) Extend `issue_previews` to store two chosen interior pages per edition. This needs a migration, which must be additive and reviewed.
  - (b) Render the pages from the PDF on the client with the existing `usePdfDocument`. This is heavy and must load lazily.
  - (c) Open to the cover only.
- **Q4 Numbering.** "№01–№04" is not in the data model; the Lookbook timeline handoff kept issue numbers out of the UI. Either derive them from chronological order within the year, or drop them.
- **Q5 Nov–Dec.** A bimonthly edition spans two months. This is the same open data question as `docs/design/handoffs/lookbook-timeline/SPEC.md` Q1; answer them together.
- **Q6 DESIGN.md conflict.** DESIGN.md §Motion says "No scroll pinning or ambient parallax". F1 needs both for the About page (the arch section and the editions section are pinned). Approving F1 implies this exception; record it in DESIGN.md when implementing.
- **Q7 Publication facts.** The current `.about-publication` section holds the ISSN, the editorial e-mail and the "Be part of the conversation" contact action. F1 has none of these. The footer shows the ISSN, but the e-mail appears only in the reference footer. Decide whether to keep a compact facts/contact block after Act III.
- **Q8 More editions.** The design is built for one year of 4 editions. **Proposal:** show the latest calendar year that has editions; the ruler spans its first to last edition month; statements pair with editions by order. With more editions than statements, the extra captions show the edition's date and page count.
- Motion runs on GSAP 3.15 (already a dependency; `ScrollTrigger` and `SplitText` ship with it) inside `useGSAP` + `gsap.matchMedia` with cleanup, as `AboutMotion.tsx` does today. The reference uses scrub 1. Values not listed above are taken from `reference.js`/`reference.css` and are approved through the reference.
