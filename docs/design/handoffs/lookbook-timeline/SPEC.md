# Lookbook — timeline rail

Status: approved by the user on 2026-12-14 (R1 "timeline rail with the four issues", including no action rows above the reader on phones). Items marked **Proposal** or listed under open questions are not approved decisions.
Target: `/lookbook` — `app/(public)/lookbook/page.tsx` → `features/lookbook/components/LookbookPage.tsx`; the public reader in `features/lookbook/components/PdfViewer.tsx`.
Scope: one page that both lists every issue and reads the selected one. A horizontal timeline of covers (one slot per month, empty months shown as gaps) replaces the cover-led opening spread, the "Choose an edition" month grid and the "Every edition" archive grid. Below it, the selected issue's title, actions and an inline reader in the user-supplied "Paper Salon" design.
Preserve: routes and query parameters (`/lookbook`, `?year=&month=`, `?issue=<id>`), fallback to the newest issue, the missing-issue notice, metadata and canonical rules in `features/lookbook/seo/lookbook-seo.ts`, JSON-LD, `getLookbookArchive` (monthly `lookbooks` + dated `magazine_issues` + `issue_previews` covers and page counts), the unavailable and empty states and their copy, the "In print" band, site header and footer, PDF range loading, the original PDF as a recovery path, and the admin reader in `LookbookAdminPage.tsx` (out of scope; must keep working).
Canonical guidance: `AGENTS.md`, `DESIGN.md` (§PDF reader, §Icons), `UX-CONTRACT.md`, `docs/design/VELVET_OLIVE.md`, `docs/design/APPROVED_ACTIONS.md`.

Reference: [`reference.html`](reference.html) is one self-contained file. Fonts and the wordmark load from `/public`, so serve it from the repository root over HTTP (any static server that exposes this folder and `/public/fonts`, `/public/images`). Deterministic states: `?year=2026&month=7`, `?issue=issue-nov-dec-2026`, `#page=N`, `?year=2026&month=8` (missing month), `?state=empty`, `?state=unavailable`. The records are the four published 2026 issues (dates, page counts, PDF sizes), but every page, cover and contents entry is a generated placeholder. The "States" chip, `?state=` and the download toast are reference-only. [`reference-check.mjs`](reference-check.mjs) re-runs every check below and regenerates `screenshots/`.

## Requirement index

| ID | Priority | Required change | Reference | Production source (verified) | Check |
|---|---|---|---|---|---|
| L01 | MUST | Page order: site header → top band (`velvet-50`) with a kicker "<years> · N issues" and h1 "Lookbook" (Bricolage Grotesque) → timeline → edition section → existing "In print" band → footer. The opening spread, month grid and archive grid are removed. | `screenshots/desktop-overview-1440.png` | `LookbookPage.tsx` (all three sections) | V01, V04 |
| T01 | MUST | Timeline is an `<ol>` inside `<nav aria-label="Issue timeline">`, covering every month from the oldest to the newest issue. A month with an issue is a cover link to `getLookbookEditionPath(issue)` with an accessible name of the issue label (", latest" appended for the newest). A month without one is a non-interactive gap (dashed line, tick, olive-600 month initial), hidden from assistive tech. Month labels are three-letter uppercase; the first slot and every January also show the year. | `.r1-track` in reference; `desktop-overview-1440.png` | new; data from `getLookbookArchive` | V04 |
| T02 | MUST | The selected issue's cover has `aria-current="page"`, is larger (128 → 168px at desktop), lifted 12px, outlined 2px `velvet-500` at 4px offset, and its tick and label turn `velvet-500`. Other covers lift 4px on hover. Covers use the lookbook print-object shadow (DESIGN.md). | same | `PdfCover` for the image | V04 |
| T03 | MUST | On load the selected cover is scrolled into view, centred in the track. The track scrolls horizontally (snap proximity) inside itself; the page never scrolls sideways. The ‹ › buttons and the "Scroll the timeline" hint appear only when the track overflows, and never below 768px. | `tablet-overview-768.png`, `mobile-overview-320.png` | new | V03, V04 |
| T04 | MUST | An issue that covers two months (Nov–Dec 2026) takes one slot with two ticks and the label "Nov–Dec"; the next month is not drawn as a gap. Data source is open (Q1). | `desktop-overview-1440.png` | new | V04 |
| E01 | MUST | Edition section: badge "Latest issue" (olive) or "From the archive" (quiet) → h2 issue label (Piazzolla, `velvet-800`) → inline reader → a facts row (date or period, page count, "PDF · size") with reader hints → older/newer text links with arrow icons (`rel="prev"`/`"next"`). | `desktop-edition-july-1440.png` | `getLookbookIssueLabel`, existing facts in `EditionDetail` | V04 |
| E02 | MUST | At ≥ 768px the edition head has a secondary small button "Download PDF · <size>" and a 44px icon button "Copy link to current page" (copies the canonical URL plus `#page=N`). **Below 768px both are removed**, as are the kicker and the timeline controls; download stays in the reader toolbar. | `mobile-overview-375.png`, `mobile-edition-july-375.png` | `ButtonLink`/`Button` from `shared/components/ui` | V02, V07 |
| E03 | MUST | A missing month (`?year=2026&month=8`) shows the existing notice, keeping the production copy ("There is no Lookbook for August 2026 yet, so the latest edition is shown instead."; the reference words it differently), above the badge with `role="status"`, and selects the newest issue. | `mobile-missing-month-375.png` | `missedIssueLabel` in `LookbookPage.tsx` | V08 |
| R01 | MUST | The reader is the user-supplied "Paper Salon" design: paper toolbar (wordmark, issue label, page count; Contents, Thumbnails, zoom −/value/+, Fullscreen, Download), a spread stage with edge buttons and a page-turn animation, and a footer with page field, first/prev/next/last and a progress slider. Pages render from the PDF through the existing `usePdfDocument` (range loading). The spread is shown at every width, phones included (decision below). The reference's styles are in `reader.css`-derived rules under `.reader`; take exact values from `reference.html`. | `desktop-reader-contents-1440.png` | replaces `ReaderExperience` styling in `PdfViewer.tsx` for public callers | V05 |
| R02 | MUST | Navigation: Next/Prev, edge clicks, ArrowLeft/ArrowRight/Home/End (only while the reader is rendered, focus is not in an input/select/textarea and no modifier key is held), swipe and pinch below 800px. The current page is written to `#page=N` with `history.replaceState`; loading with `#page=N` opens on that page. | `?issue=issue-nov-dec-2026#page=14` | `ReaderExperience` keyboard handler (today dialog-only) | V05 |
| R03 | MUST | Contents button appears only when the issue has chapters; the production model has none, so it is hidden for now (see Q3). Thumbnails, zoom and Fullscreen (Fullscreen API; if refused, the same button toggles an in-page fixed overlay) work for every issue. | same | new | V06 |
| R04 | MUST | Loading, render failure and an odd last page keep stable geometry; failure shows the existing recovery copy with the original PDF link. | — | `ReaderExperience` error state, `pdfCopy` | implementation |
| A01 | MUST | Public icons are Iconoir through `EditorialIcon` (no Lucide on the public page). Buttons use the shared variants: 12px corners, 44px icon targets, visible 3px `velvet-400` focus ring. | reference | `shared/components/public/EditorialIcon.tsx`, `shared/components/ui` | V01 |
| A02 | MUST | Reduced motion: no cover lift/size transition, instant timeline scrolling, no page-turn animation. | V09 | — | V09 |
| X01 | OUT OF SCOPE | Admin reader and admin lookbook page, upload flow, schema changes other than Q1, SEO/canonical changes, issue numbers ("No 01") in the UI, real table-of-contents data. | — | — | — |

## Responsive rules

| Width | Layout |
|---|---|
| ≥ 900px | Edition head is two columns: badge + title left, Download + Copy link right, bottom-aligned. |
| 768–899px | Head stacks: title, then the action row. Timeline arrows only if the track overflows (with four issues it does not). |
| ≤ 767px | No kicker, no timeline controls, no head action row; title `clamp(1.6rem, 7vw, 2rem)`. Timeline swipes; selected cover centred. Reader keeps its toolbar Download. |
| 320–1440px | No document-level horizontal scroll at any state. |

## Interaction contracts

| ID | Given / when | Then | Constraints |
|---|---|---|---|
| T03 | Page loads with any selection | Track scrolls so the selected slot is centred | No smooth scroll on load; arrows scroll 70% of the track width (`smooth`, or `auto` under reduced motion) |
| T01 | Activate another cover | Full navigation to that issue's URL; new selection centred; reader starts at page 1 | Real links, crawlable; no client-only state |
| R02 | Turn a page | Page field, progress and `#page=N` update when the turn animation ends (~1 s on the first turn) | Keys inactive while focus is in a form field or the reader is not rendered |
| E02 | Activate Copy link (≥ 768px) | Clipboard gets the edition URL plus `#page=<current>` when past page 1; a toast confirms ("Link copied" / "Link to page N copied"). On coarse pointers with `navigator.share` the share sheet opens instead | No server call |
| R03 | Fullscreen | Requests fullscreen on the reader; if refused, toggles an in-page fixed overlay | Native fullscreen exits with Escape. **Proposal:** Escape also closes the overlay fallback and focus stays on the Fullscreen button (the reference does not do this) |

## Verification scenarios

All ran against `reference.html` on 2026-12-14 with system Chrome (`reference-check.mjs`, 65/65 passed, 0 console/HTTP errors). Production is not verified.

| Scenario | Requirement | Viewport | Steps | Expected | Reference |
|---|---|---|---|---|---|
| V01 | L01, A01 | 320/375/768/1024/1440 | Open overview, July, Nov–Dec, Aug (missing), empty, unavailable | No horizontal page scroll | verified |
| V02 | E02 | all five | Open overview | Head actions hidden < 768, shown ≥ 768; reader Download always visible | verified |
| V03 | T03 | all five | Open overview | Arrows hidden < 768; ≥ 768 shown only when the track overflows | verified |
| V04 | T01–T04, E01 | 1440 (+ scroll-into-view at all five) | Open overview; click July | Slots Jun 2026 · Jul · Aug(gap) · Sep · Oct(gap) · Nov–Dec; latest selected; gaps not links; July URL `?year=2026&month=7`, title "July 2026", badge "From the archive" | verified |
| V05 | R01, R02 | 1440 | Click Next; press ArrowRight; open `?issue=issue-nov-dec-2026#page=14` | 1→2 with `#page=2`; ArrowRight turns; opens on 14 | verified |
| V06 | R03 | 1440 | Open July, then Nov–Dec; open Contents | No Contents button for July; button and panel for the sample chapters | verified (sample data) |
| V07 | E02 | 1440 | Click Copy link on Nov–Dec | Clipboard holds `…?issue=issue-nov-dec-2026` (+ `#page=N` once turned) | verified |
| V08 | E03 | 1440, 375 | Open `?year=2026&month=8` | Notice mentions August 2026; Nov–Dec shown | verified |
| V09 | A02 | 1440, reduced motion | Open overview | Timeline transition ≤ 0.01 s | verified |

## Assumptions, conflicts and open questions

- **Q1 (data, blocks T04):** nothing in the data says an issue covers two months. `magazine_issues` has `title` and `issued_on` only. **Proposal:** an additive nullable `coverage_months` (1–2) on `magazine_issues`, set in admin; until it exists, a dated issue takes one slot in its `issued_on` month and is labelled by its title. A migration follows AGENTS.md (additive, tested on a disposable database, never run on production as part of UI work).
- **Decided 2026-12-14 (was Q2):** the reader shows the full two-page spread at every width, phones included, and uses the Fullscreen API, as the supplied reader does. This overrides DESIGN.md §PDF reader ("Below 640px it shows one page at a time"; full screen as a modal): update that paragraph in the same change. The existing `isSinglePage` / `(max-width: 639px)` branch in `PdfViewer.tsx` does not apply to the public reader.
- **Q3:** the Contents panel needs table-of-contents data that the model does not have. Hidden until such data exists; the reference shows it with placeholder chapters only.
- **Assumption:** June, July and September 2026 are monthly `lookbooks` rows; Nov–Dec 2026 is a dated `magazine_issues` row with the title "November–December 2026". The id in the reference is a placeholder.
- **Proposal:** thumbnails render lazily from the PDF at low resolution (no new storage); `issue_previews.cover_url` supplies timeline covers.
- **Copy link on phones** is intentionally gone (user decision); the native share sheet is not offered elsewhere.
