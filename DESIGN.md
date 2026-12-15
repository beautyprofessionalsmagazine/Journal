---
version: alpha
name: "Beauty Professionals Magazine"
description: "Velvet / Olive editorial publication and light production workspace."
colors:
  primary: "#4F1226"
  plum-ink: "#4F1226"
  plum: "#801D3D"
  skin-nude: "#E8D6DC"
  liquid-chrome: "#D6B7C1"
  rose-mauve: "#626B4D"
  pearl: "#FFFFFF"
  blush-nude: "#F5EDEF"
  smoke: "#4A513B"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
  admin:
    fontFamily: "Instrument Sans, sans-serif"
  optional-display:
    fontFamily: "Playfair Display, Lora, Cormorant Garamond, Georgia, serif"
  body:
    fontFamily: "Instrument Sans, sans-serif"
rounded:
  DEFAULT: "0px"
  control: "12px"
  capsule: "999px"
spacing:
  page-gutter-mobile: "1rem"
  page-gutter-desktop: "3.5rem"
  control-gap: "0.75rem"
components:
  masthead:
    backgroundColor: "{colors.plum-ink}"
    textColor: "{colors.liquid-chrome}"
  navigation:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.pearl}"
  editorial-story:
    backgroundColor: "{colors.pearl}"
    textColor: "{colors.plum-ink}"
  alternate-section:
    backgroundColor: "{colors.blush-nude}"
    textColor: "{colors.smoke}"
  introduction:
    backgroundColor: "{colors.skin-nude}"
    textColor: "{colors.plum-ink}"
  editorial-accent:
    backgroundColor: "{colors.rose-mauve}"
    textColor: "{colors.pearl}"
  button:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.pearl}"
    height: "52px"
  field:
    textColor: "{colors.plum-ink}"
    height: "44px"
  dialog:
    backgroundColor: "{colors.pearl}"
    textColor: "{colors.plum-ink}"
---

# Beauty Professionals Magazine Design System

## Current identity — December 5, 2026

The user's Velvet / Olive redesign supersedes the historical Chrome Nude visual rules below, including public serif actions and Inter admin typography. [VELVET_OLIVE.md](docs/design/VELVET_OLIVE.md) records the current source mapping. Previous design documents remain historical references for behavior, crop safety and component ownership only.

Bricolage Grotesque owns brand statements and large section headings; Piazzolla owns editorial headlines and expressive italic text; Instrument Sans owns body, navigation, metadata and every action. Admin headings use Unbounded, with Instrument Sans for controls and text. Published custom font choices remain supported; new/default layouts use the new identity.

## Overview

### Creative North Star
Chrome Nude follows the approved PDF page 15: Plum Ink framing, Pearl reading surfaces, Skin Nude introduction, and quiet Liquid Chrome details. The signature is the transition from a warm magazine introduction to a dark editorial spread with unobscured photography. Content determines the composition.

### Product context and register
English-language US beauty professionals read on mobile and desktop; editors manage publication in a compact, light workspace. The advertising workspace uses Russian UI copy per the approved placement reference; public content and other admin workflows retain their language. Public routes are editorial; admin routes are operational. No invented events, issues, authors or legal claims. Existing data/services remain authoritative.

### Token ownership/runtime mapping
Model B: app/globals.css owns primitive → semantic → component values. This document mirrors accepted primitives; docs/design/CHROME_NUDE.md documents aliases and specifications. Existing aliases remain compatibility adapters. User-selected actions in docs/design/APPROVED_ACTIONS.md and its preserved HTML reference supersede earlier button, link and row styles; the line row is admin Overview only. The reference gallery does not change page composition. The approved redesign intentionally supersedes the earlier charcoal/champagne identity and dark admin rail.

## Colors
Eight approved values above. --surface-default uses Pearl; --surface-alt Blush Nude; --text-primary Plum Ink; --text-muted Smoke; --border-subtle derived Plum Ink; --button-primary-bg Plum. The PDF p15 hero gradient #F8ECE4 → #C99A86 is retained through --surface-introduction-start/end. It is an approved introduction-only surface, not a ninth general palette color. Small text uses accessible dark tones rather than Rose Mauve on tinted surfaces.

## Typography
Prata 400 for public display; EB Garamond 400/500 for editorial body, secondary titles, navigation, captions and metadata. Inter 400/500/600 remains the admin and shared operational control font. Main editorial dividers use the container-relative, font-metric-aware `EditorialTitle` in capitals and fill their available width. Informational sections, article headlines and the hero keep sentence case; supporting section headings stay between 30–46px; category titles can reach 260px, while the publication opening is capped at 84px. Article headlines use the shared `ArticleOpening` renderer and natural wrapping. Article measure is 68ch with comfortable 20–22px text. Admin headings are compact Inter. Only the public landing composition uses Prata 400 at 19px for primary actions. All admin buttons (including primary) and other public actions use Inter 600 at 13px. Controls are at least 12px, inputs 16px. See `docs/design/PUBLIC_EDITORIAL.md` for composition ownership.

## Layout
1440px maximum editorial frame; 48–56px desktop gutters and 16–24px mobile gutters. Square editorial surfaces, 12px action corners and precise rules. Homepage introduction, editorial feature, issue pairing, asymmetric stories and portraits have different reading rhythms. The desktop header starts at 154px. Its 90px expansion scrolls away in sync with the document while a 64px masthead remains sticky, keeping the hero flush beneath it without shifting document content. It expands only when returning through those first 90px. Mobile uses a constant 60px. Landing section titles and the full-bleed hero use the full viewport width, without the 1440px reading-frame constraint. Admin uses a horizontal top bar and wrapping navigation, with no permanent sidebar. See EDITORIAL_COMPOSITION.md for PDF mapping and crop invariants.

## Elevation & Depth

Hierarchy comes from contrast, scale, dividers, and tonal surfaces. Static editorial content is flat. Lookbook covers may use a print-object shadow, while admin panels use only a near-flat one-pixel separation. Strong shadows remain reserved for dialogs, floating controls, and the full-screen reader.

## Shapes

Public editorial surfaces remain square with hairline rules. Shared actions and fields use 12px corners; capsule filters use 999px. These control shapes do not authorize rounded article cards. The admin production desk permits a subtle `0.25rem` panel radius to separate operational groups without turning the page into a dashboard tile grid. Focus rings sit outside the component so they remain visible against both light and dark surfaces.

## Components

### Foundational visual states

Enabled controls have explicit hover, focus-visible, and active treatments. Disabled and busy states retain geometry and remove misleading interaction. Errors are written inline and announced. Loading surfaces reserve the final content footprint; skeletons are used only where the existing site already owns them.

### Buttons and actions

Use the eight selected styles documented in docs/design/APPROVED_ACTIONS.md: Plum primary (serif only on the landing page), paper inverse primary, Quiet Chrome secondary, inverse outline secondary, Paper Quiet tertiary, persistent fine underline, Nude Capsule and the dashboard-only Plum hover row. Default primary actions are 52px tall; other full actions are 48px, compact/icon/capsule targets at least 44px. Preserve explicit destructive labels and confirmation; the compatibility destructive variant uses Paper Quiet, with red error/removal context retained. Busy labels preserve button dimensions. No arrows in capsules or dashboard line rows.

### Navigation and data display

The masthead uses the Plum Ink surface and thin translucent rules. Category navigation stays in the header. Active links use an underline or rule, not a pill. Editorial story lists become a natural vertical reading order on mobile.

### Forms and overlays

Fields use 12px corners, a paper surface, a strong border and explicit sentence-case labels. Select inherits Quiet Chrome; its options retain keyboard and selection semantics. ConfirmDialog uses a paper surface, nude heading area and shared action variants. These supporting treatments integrate the selected actions; the HTML supplies no replacement form or dialog behavior. Lookbook edition selectors use the shared authored Select and are locked while an unpublished upload is pending, so a PDF cannot silently move between dates. Uploads expose file type and size before selection, validate on both client and server, show a preview, and preserve retry/removal paths. Destructive removal uses the shared app-owned confirmation dialog. Dialogs trap focus through native modal semantics, close with Escape, restore focus, and keep actions reachable on narrow screens.

### PDF reader

The shared Paper Salon reader displays the front cover, two-page spreads at every width, and the back cover. Thumbnails, zoom, gestures, keyboard navigation, a download link and fullscreen with a modal fallback preserve access on small screens. The reader uses real PDF outlines when available. A custom cover replaces page one. Loading, rendering failure and odd page counts keep stable geometry.

### Iconography

Iconoir is the public editorial icon family, with a 1.5px stroke on a 24px grid. Shared EditorialIcon owns menu, footer, partner and article utility icons. Lucide remains the admin icon family. Icons support text labels unless the control has a universally understood symbol and a clear accessible name.

### Motion

GSAP owns the interruptible header, top-to-bottom native navigation dialog reveal, horizontal page curtain, and staggered article/section entrances. The Exhibition reference informs 0.75-second rise/fade entrances with 0.075-second stagger, and an eased page wipe. Menu opening lasts 0.55 seconds and closing 0.35 seconds. Media crop transforms remain untouched; animation targets enclosing frames. Keyboard focus reveals an unfinished entrance immediately. Selected actions use stationary 260ms color/border and 300ms shadow transitions (links 240ms), easing cubic-bezier(.22,.72,.2,1); active feedback is 110ms. Reduced motion removes transitions and reveals all content immediately. Scoped useGSAP contexts and matchMedia cleanup remove listeners, tweens and ScrollTriggers on route changes. The About page is the exception to the no-pinning and no-parallax rule. Its Premiere sequence uses sticky illustration and edition stages with scroll-driven depth on desktop and mobile. Reduced motion keeps both in normal document flow.

### Content and data visualization

Copy is plain, publication-aware, and action-led. Article metadata uses concise date/author labels. Administrative success and failure messages name what changed and how to recover.

## Do's and Don'ts

- **Do:** Let one story dominate the homepage and keep its secondary rail compact.
- **Do:** Reuse the shared button, field, navigation, and upload infrastructure across admin workflows.
- **Don't:** turn editorial content into rounded cards or a dashboard grid.
- **Don't:** use Chrome for small body copy, hide scrollbars, or make animation necessary to understand the page.

Action/field focus adds a two-tone paper/plum contrast keyline inside the selected pink outline (reversed on dark surfaces). The supplied pink alone falls below 3:1 on Nude and the introduction gradient, so the keyline preserves visible focus there.

The admin articles library/editor follows `docs/design/ARTICLES_WORKSPACE.md` and its preserved supplied HTML. Shared semantic status pills use functional success (green), warning (amber), info (blue), danger (red) and neutral text/surface tokens in `app/globals.css`; this user-approved exception communicates status in articles and advertising while preserving Chrome Nude identity elsewhere. Pills use Inter, written labels and capsule geometry; interactive variants retain shared action/Select behavior and at least 44px targets.

Remaining admin workspaces extend the article/ad composition through compact paper panels, shared semantic pills, visual rankings and section thumbnails. See `docs/design/DASHBOARD_WORKSPACES.md`; the Overview line remains exclusive to Overview and all stored content stays authoritative.

### Published typography settings

Editors may choose Prata, EB Garamond, Playfair Display, Lora, Cormorant Garamond or Inter independently for the public hero, large divider titles, article headings, body and information sections. Fonts are self-hosted with their licenses. Legacy layouts retain Prata/EB Garamond defaults; only published settings affect public pages. Preview samples and the live layout preview use draft settings. Admin controls always remain Inter.

The compact draft tray and two-source view counter follow the supplied December HTML references within the existing article row and heading. Their smaller inner radii, nude/lavender tints and green/red save feedback are scoped exceptions for these controls; they do not replace public editorial styling.

The December admin collection refinement follows `docs/design/ADMIN_COLLECTIONS_UPDATE.md`: horizontal category ribbon with a color inspector, dedicated article statistics, compact campaign trays and versioned material previews, inline collection heading metrics, and collection subpage navigation. The later Layout Studio v2 request fixes those subpages to the left header gutter. Existing admin Inter and shared actions take precedence over illustrative serif and undersized controls in the supplied HTML.

The Layout Studio v2 composition follows `docs/design/LAYOUT_STUDIO_V2.md` and its preserved supplied HTML: a single toolbar, adjacent section list/canvas/inspector, separate typography/navigation views, and real renderer previews. Shared admin components and production content retain authority.
