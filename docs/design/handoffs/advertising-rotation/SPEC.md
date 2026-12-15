# Advertising — automatic banner rotation

Status: approved by the user on 2026-12-14 (direction, three-column overview, per-ad seconds). Items marked **Proposal** or listed under open questions are not approved decisions.
Target: `/admin/advertising` (Кампании tab and the other tabs), `/admin/advertising/[id]` (editor), and public ad delivery through `AdUnit`.
Scope: replace manual placement, scheduling and format choice with one automatic rotation. Every banner on the site shows the same campaign at the same time. Each campaign stays for its own number of seconds, then all banners switch to the next one, and after the last one the loop starts again. There are horizontal formats only.
Preserve: admin header, ribbon and the five advertising tabs; shared Button/ButtonLink/TextLink/FormField/Select/ConfirmDialog; server authorization and revision-checked mutations; uploads and asset validation; the "Реклама · <рекламодатель>" disclosure; event statistics; saved and live versions; stored campaign data, uploaded originals and audit history.
Canonical guidance: `AGENTS.md`, `DESIGN.md`, `UX-CONTRACT.md`, `docs/design/APPROVED_ACTIONS.md`, `docs/design/ADVERTISING_WORKSPACE.md`. This SPEC supersedes the placement, schedule, countdown, priority and format parts of ADVERTISING_WORKSPACE.md. Update that doc when this lands.

Reference: [`reference.html`](reference.html) is one self-contained file that needs repo-relative fonts, so open it from inside the repository. Deterministic states use the query `?phase=<seconds>&paused=1&pv=site|one` and hash routes `#campaigns/<id>`, `#edit/<id>/<step>`, `#create/<step>` (steps: `basics`, `creative`, `link`, `rot`, `review`). All records are synthetic, and the buttons only change the page's own state.

## Requirement index

| ID | Priority | Required change | Reference | Production source (verified) | Check |
|---|---|---|---|---|---|
| O01 | MUST | Кампании tab uses three columns: campaign list · preview · details and actions. | `#campaigns/c1`; `screenshots/desktop-overview-1440.png`, `tablet-overview-1024.png`, `mobile-overview-375.png` | `app/admin/advertising/page.tsx` (campaigns tab); replaces the `CampaignTable` layout in `features/advertising/components/CampaignTable.tsx` | V01, V08 |
| O02 | MUST | A rotation strip above the columns shows the loop in order: thumbnail, name, seconds, a "сейчас" marker with progress on the current one, a "снова с начала" marker, the loop total (e.g. "Круг 75 сек · 3 кампании"), and a bar where each campaign's width is proportional to its seconds. Clicking an item selects that campaign. A Пауза/Продолжить button stops only the admin animation. | `#campaigns/c1` | new | V02, V05 |
| O03 | MUST | The list column has search, status filter pills (Все / В ротации / Не в ротации / Черновик / В архиве) with counts, and cards showing thumbnail, name, advertiser, status pill, a seconds tag (in rotation) and a missing-item count (incomplete). | same | `AdvertisingFilters.tsx`, `lib/dashboard.ts` `filterCampaigns` | V01 |
| O04 | MUST | The preview column has two modes. **Эта кампания** shows the selected campaign in every banner of a site diagram. **Ротация на сайте** shows the current campaign of the loop with a "N / M" counter, a progress line on each banner and one pause button. A ПК/Телефон switch applies to both. The saved/live version switch stays where production has it. | `?pv=site#campaigns/c1`; `desktop-overview-site-rotation-1440.png` | `PlacementPreview.tsx`, `AdUnit.tsx` (preview mode) | V06 |
| O05 | MUST | The details column shows, top to bottom: status · name · advertiser; then a rotation block (position "N из M в круге" with earlier/later buttons, **time-on-screen control**, share of loop ≈ %, "Повтор каждые X сек"); then the three banner files with size checks; link and CTA; 30-day stats. Actions depend on state (table below). Drafts show the readiness ring and the missing items, each linking to the editor. | `#campaigns/c1`, `/c8`, `/c5`; `desktop-overview-not-in-rotation-1440.png`, `desktop-overview-draft-1440.png` | `CampaignEditor.tsx` readiness, `lib/model.ts` `campaignReadiness` | V03, V04 |
| E01 | MUST | The editor is a five-step wizard with icon steps that show ok/error/current state: Основное → Баннеры → Ссылка → Ротация → Проверка, with Назад/Далее and a sticky side panel (site preview + readiness + missing list). Placement, schedule, countdown, priority, targeting and format sections are removed from the UI. Основное shows a non-interactive "Показ везде, автоматически" illustration. | `#create`, `#edit/c5/creative`; `desktop-editor-banners-1440.png` | `features/advertising/components/CampaignEditor.tsx`, `app/admin/advertising/[id]/page.tsx` | V07, V08 |
| E02 | MUST | Баннеры asks for exactly three horizontal files: **Узкий · ПК** 728×90 or 970×90 (above the header), **Широкий · ПК** 970×250 (between sections and in articles), **Телефон** 320×100 or 320×50 (every slot on phones). Each upload area is drawn at the file's proportions; a wrong size shows the required and uploaded size. | `#edit/c5/creative` | `AssetPicker.tsx`, `server/media-validation.ts`, `lib/model.ts` | V07 |
| E03 | MUST | The Ротация step has two options, "Добавить в ротацию" (default; "Оставить в ротации" when already in it) and "Пока не показывать", plus the **time-on-screen control** and a preview of the loop that includes this campaign (dashed) with the loop total and its share. | `#edit/c3/rot`, `#create/rot`; `desktop-editor-rotation-1440.png`, `mobile-editor-rotation-375.png` | new | V07 |
| E04 | MUST | Проверка shows three check cards (rights, readability on ПК and телефон, no flashing) that together set the existing `creativeReviewed` boolean, plus a summary with edit buttons. The publish button reads "Добавить в ротацию", "Сохранить в ротации" or "Сохранить готовой", and is `aria-disabled` until ready; activating it jumps to the first missing item. | `#edit/c5/review` | `lib/model.ts` `creativeReviewed` | V07 |
| T01 | MUST | Time-on-screen control: preset buttons 15 / 20 / 25 / 30 сек plus a number field. New campaigns default to **25 сек**. The value is per campaign and appears wherever the campaign appears in the loop. **Proposal:** accepted range 10–60 сек, out-of-range input clamps, with a hint "От 10 до 60 сек". | details column and editor | new field (see D02) | V03, V07 |
| P01 | MUST | Public delivery: all ad slots on a page show the **same** campaign at the same time, each with the file for its slot (top → narrow; section/article → wide; viewport < 640px → phone). The existing `MAX_ADS_PER_PAGE` and layout slot rules still limit how many slots render. | `?pv=site` preview | `lib/model.ts` `planAds`, `server/queries.ts` `getPublicAdPlan`, `components/AdUnit.tsx` and its users (`features/articles/components/ArticleBody.tsx`, `ArticleDetailPage.tsx`, `features/site-layout/components/LayoutRenderer.tsx`) | V05, V06 |
| P02 | MUST | Each campaign stays for its own seconds; then every slot switches together to the next in loop order; after the last the loop restarts. No dates are involved. | strip + `?pv=site` | same | V05 |
| P03 | MUST | Auto-rotation has a visible pause/play control (WCAG 2.2.2), at least 24×24 px (44px on coarse pointers per APPROVED_ACTIONS), with `aria-pressed` and a Russian/English label. Rotation also stops while the tab is hidden. **Proposal:** also pause while the pointer or keyboard focus is inside a banner. | `.b-pause` in `?pv=site` | `AdUnit.tsx` already has an animation pause control (`updates` state) to extend | V06 |
| P04 | MUST | Reduced motion: no animated transitions or progress animation; rotation stays controllable by the pause button. | V09 | `AdUnit.tsx` `prefers-reduced-motion` handling | V09 |
| P05 | MUST | Statistics stay correct under rotation: delivery, viewable and click events are attributed to the campaign that was visible when they happened, not only to the first campaign of the page view. | — | `server/tokens.ts`, `/api/advertising/events`, `adEvents` | implementation |
| S01 | MUST | Размещения shows that placement is automatic everywhere ("Автоматически · везде"), per page type, with no slot choice. | `#placements` | `page.tsx` placements tab, `server/dashboard.ts` `readAdSlots` | V08 |
| S02 | SHOULD | Медиатека filters by Узкие · ПК / Широкие · ПК / Телефон and flags non-horizontal files "Не горизонтальный". | `#assets` | `AssetLibrary.tsx` | V08 |
| S03 | OPEN | Календарь: the reference replaces the dated calendar with "Один круг ротации", a 0–N seconds timeline per campaign with share % and loops per hour. See Q3. | `#calendar`; `desktop-loop-1440.png` | `page.tsx` calendar tab | V08 |
| D01 | MUST | States map onto the existing ones: **В ротации** = `active`; **Не в ротации** = `paused` (existing label "На паузе" changes to "Не в ротации"); **Черновик** = `draft`; **В архиве** = `archived`. `scheduled`/`ended`/`live` derived from dates no longer apply. | — | `lib/model.ts` `Campaign.state`, `effectiveStatus`; `lib/labels.ts` `statusLabels` | implementation |
| D02 | MUST | Additive data: per-campaign `rotationSeconds` (integer, default 25), a rotation order, and an asset id for the wide file (the current schema has only `desktopAssetId`/`mobileAssetId`). `campaignSchema` is `.strict()`, so the new fields need schema defaults that keep saved JSON valid. No SQL migration is needed if these live in `ad_campaigns.data`; any column or table change follows AGENTS.md (additive, tested on a disposable DB, never run on production in UI work). | — | `features/advertising/db/advertising-schema.ts`, `lib/model.ts` `campaignSchema` | implementation |
| D03 | MUST | Rotation mutations (add, remove, reorder, change seconds) use the existing authorized, revision-checked mutation path and write to the audit log. Removing asks for confirmation through ConfirmDialog. | V04 | `server/actions.ts` `mutateCampaignAction`, `ConfirmDialog` | V04 |
| X01 | OUT OF SCOPE | Deleting stored targeting, schedule, priority or video fields, or uploaded files. They stay in saved JSON and are ignored by the rotation planner. | — | — | — |

### Actions in the details column (O05)

| State | Primary area | Secondary |
|---|---|---|
| В ротации | Редактировать (secondary button) | Убрать из ротации (quiet, confirm) · Копия (icon) |
| Не в ротации | Добавить в ротацию (secondary) · Редактировать | Копия · В архив (icons) |
| Черновик | Продолжить заполнение | Копия · В архив |
| В архиве | Редактировать | Копия |

The page has one primary button: "Создать кампанию" in the page header (APPROVED_ACTIONS).

## Responsive rules

| Width | Layout |
|---|---|
| ≥ 1280px | Rotation strip full width. Columns 300px · fluid · 330px; preview and details sticky at top 16px; the list scrolls inside its column. |
| 1024–1279px | Columns 280px · fluid; details move under the preview in column 2, not sticky. |
| 861–1023px | Same as above; the strip stacks into one column (title, loop, pause, bar). |
| ≤ 860px | One column in order: strip, list (not height-limited), preview, details. |
| 320–1440px | No document-level horizontal scroll. The loop scrolls horizontally inside the strip. Editor steps hide labels below 700px. |

## Interaction contracts

| ID | Given / when | Then | Constraints |
|---|---|---|---|
| T01 | Campaign selected / press a preset or enter a number and commit | The value is saved for that campaign; the loop total, share % and segment bar update; a toast confirms "Время показа: N сек". | Commit on change or Enter, not on every keystroke. **Proposal:** clamp to 10–60. Production must persist through D03. Q5 covers whether this edits the live campaign directly. |
| O02/P02 | Loop running | The current item shows a progress bar that fills over its seconds; at the end, the next item becomes current in the strip and in every banner. | The admin strip mirrors the public rotation; its Пауза affects only the admin page. |
| O05 | В ротации / press ← or → | The campaign swaps with its neighbour; position, strip and segment bar update. | The first or last position disables the matching button. |
| D03 | В ротации / Убрать из ротации | A ConfirmDialog opens: Escape or Отмена keeps it; Убрать sets `paused`, removes it from the loop and keeps the campaign ready. | Focus returns to the trigger. |
| O05 | Не в ротации / Добавить в ротацию | `active`, appended at the end of the loop. | Only for campaigns that pass readiness. |
| E04 | Editor / publish while incomplete | A toast says "Осталось N пунктов" and the editor moves to and focuses the first missing field. | `aria-disabled`, not `disabled`, so it stays focusable. |
| P03 | Public banner / press pause | All banners on the page stop on the current campaign; the button switches to play (`aria-pressed=true`). Play resumes from the remaining time. | Hidden tab pauses the timer. Reduced motion: no transitions (P04). |

## Verification scenarios

Reference checks were run on 2026-12-14 against `reference.html` (local static server, headless Chrome, synthetic data). They verify the reference, not production.

| Scenario | Requirement | Steps | Expected | Reference |
|---|---|---|---|---|
| V01 | O01, O03 | `?phase=8&paused=1#campaigns/c1` at 1440×900 | Three columns left to right: list, preview, details. | verified |
| V02 | O02 | Same | "Круг 75 сек" for 25 + 20 + 30. | verified |
| V03 | T01 | Select Salon Week 2027 → 30 сек; type 45; type 5; type 90 | Loop 85 → 100 сек; 5 clamps to 10, 90 clamps to 60. | verified |
| V04 | O05, D03 | Select Зимний уход за ногтями → Добавить; ←; Убрать → Escape; Убрать → confirm | Appended last, then moves up one; Escape keeps it; confirm removes it. | verified |
| V05 | O02, P02 | `?phase=24#campaigns/c1`, wait 1.4s | Current changes from Весенний релиз (25 сек) to Salon Week 2027. | verified |
| V06 | O04, P03 | Ротация на сайте → press pause | All banners show "Реклама · Atelier Nord" with counter "2 / 3" and one pause button; progress stops; `aria-pressed=true`. | verified |
| V07 | E01–E04, T01 | Create → fill name/advertiser → pick 3 files → link → Ротация → 20 сек → checks → publish | Default 25; loop preview "Круг 95 сек"; published campaign appears last with 20 сек. | verified |
| V08 | O01, E01, S01–S03 | All views and every editor step at 320/375/768/1024/1280/1440 | No horizontal overflow; no missing icons. | verified |
| V09 | P04 | Reduced motion, `?pv=site` | Banner progress transition is `0s`. | verified |

Screenshots in [`screenshots/`](screenshots) come from the same revision with `?phase=8&paused=1`: overview (1440, site-rotation mode, not-in-rotation, draft, 1024, 375), editor banners and rotation steps (1440, 375), and the loop view (1440). `reference-check.mjs` re-runs V01–V09 and the captures. Run it from the repo root against a local static server on port 4610 (`node docs/design/handoffs/advertising-rotation/reference-check.mjs docs/design/handoffs/advertising-rotation`).

## Open questions (affect implementation)

1. **Rotation phase.** **Proposal:** derive the current campaign from server UTC time modulo the loop length, so every visitor sees the same campaign at the same moment and nothing has to be stored. This matches the earlier request to "store current and next". The alternative is to start every page view at the first campaign.
2. **Order storage.** A dedicated rotation-position field versus reusing `priority` (0–100) as the order.
3. **Календарь tab.** Keep it as the one-loop view in the reference, rename it (e.g. "Ротация"), or remove it. Dates no longer exist.
4. **Existing campaigns.** Campaigns with `inline`/`video` formats, or without a wide file, cannot rotate until they have all three horizontal files. Confirm they become "Не в ротации" and show their missing files.
5. **Editing live seconds.** The reference applies seconds and order changes from the overview immediately. Confirm whether they apply live or go through the draft/publish versions like other campaign fields.
6. **Statistics attribution (P05).** Delivery tokens are currently signed per selected ad per page view. Rotation needs per-campaign tokens for every campaign that can appear during the page view.
