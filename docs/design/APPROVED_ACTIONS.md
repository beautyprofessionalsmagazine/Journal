# Selected shared actions

Approved by the user on 2026-11-30 from `journal_selected_components.html`. The immutable [supplied reference](references/journal_selected_components.html) is authoritative for actions. It supersedes earlier square, uppercase button rules in the Chrome Nude documents; the PDF still governs publication identity and editorial composition. The user's explicit restriction overrides the HTML's illustrative list placement: **the line component is only for the admin Overview dashboard**. A subsequent user clarification limits editorial serif button text to the public landing page; admin primary buttons retain the approved shape/colors but use Inter.

## Runtime mapping

| Reference | Shared API | Treatment |
|---|---|---|
| Primary · Editorial Serif | `Button` / `ButtonLink`, `primary` | Plum #3A2640, paper text, 52px minimum; Inter 600 13px by default, Bodoni Moda 500 19px only within `.editorial-home` |
| Primary · Inverse Plum | `primaryInverse` | Paper on dark, plum Inter 600 13px, 48px minimum |
| Secondary · Quiet Chrome | `secondary` | Translucent paper, #776176 outline, plum text |
| Secondary · Inverse Outline | `secondaryInverse` | Transparent on dark, #E4D0D7 border, paper text |
| Tertiary · Paper Quiet | `tertiary` | #FFFDFC with #CCB8C5 outline, ink text |
| Underline · Persistent Fine | `TextLink`; `Button variant="text"` for actions | Persistent 1px underline at 5px offset; 2px on hover |
| Pill · Nude Capsule | `pill` | Fully rounded filter/toggle, no arrow; aria-pressed for toggle state |
| Line · Plum hover | `AdminDashboardRow` | Overview only, top/bottom rule, 12px corners, min 60px, no arrow |

`app/globals.css` owns styling and aliases the existing Chrome Nude tokens. Default action corners are 12px, typography is sentence case and normal tracking. Admin buttons always use Inter, including primary, login, modal and editor controls. Only primary actions inside the public landing composition (`.editorial-home`, including its live content preview) use Bodoni Moda. Other public actions use Inter. The reference's 42px capsule is raised to 44px to retain the application's operational target contract. Compact actions are 44px (landing primary font 17px); icon actions are 44px square. Existing `outline` aliases Quiet Chrome; `icon` and `destructive` alias Paper Quiet. Explicit removal labels, confirmation and error context continue to carry destructive intent.

Use inverse variants on dark surfaces. Existing `.surface-plum` sections adapt primary/secondary automatically; other dark surfaces choose explicit variants. Never reintroduce per-call black/white backgrounds, uppercase labels or square button overrides. Main navigation continues to use native links and active underlines; it is not a capsule filter. Use `TextLink` for standalone reading/action links, not for every story title or full-card anchor.

The line component lives in `features/admin/components`, is imported only by `OverviewPage`, and its CSS is scoped to `.admin-dashboard`. Do not export it from shared UI or use it in public lists, archives, article tables or other admin pages. The reference gallery, copied sample copy, fake links and forced-hover classes are not product components.

## Interaction and supporting primitives

Hover changes color/border at 260ms and shadow at 300ms with cubic-bezier(.22,.72,.2,1); links use 240ms, pressed feedback 110ms. No translation, scaling or layout shift. Focus is a 3px #B47A96 ring at 4px offset; dark variants use #F0CEDA. Disabled controls have .48 opacity, no hover shadow and native disabled behavior. Busy buttons lock duplicate submits, announce their state and retain the original label's footprint. Reduced motion removes transitions and spinner motion.

The reference supplies actions, not form/dialog behavior. `FormField`, `Select` and `ConfirmDialog` retain their accessibility and workflows. Supporting controls use paper/nude surfaces, 12px corners and sentence-case labels. Select uses Quiet Chrome, 16px trigger text, a keyboard-operated popup and plum selected state. Dialog cancellation uses Paper Quiet. Field errors retain written descriptions and semantic error color. Native dialogs retain focus containment, Escape, inert background, return focus and scroll cleanup.

Keep both homepage opening sections and their independent Site Layout visibility controls. This action update changes neither saved/published layout configuration nor content, IDs, assets, authentication or server mutation rules.

Action/field focus adds a two-tone paper/plum contrast keyline inside the selected pink outline (reversed on dark surfaces). The supplied pink alone falls below 3:1 on Nude and the introduction gradient, so the keyline preserves visible focus there.

## December 2026 workspace refinement
The current user request supersedes the earlier dashboard control sizes: 36px desktop actions, 32px filter pills and 22px passive statuses; coarse-pointer actions retain 44px targets. Header underline treatments are exclusive to navigation. Dashboard in-page actions use filled, outlined, warm, lavender or quiet controls with icons where identifiable. Prefer one primary action per page. All dashboard workflows are Russian; category names and editorial content remain original. Shared Modal and DeviceSwitch own preview accessibility and device controls.
