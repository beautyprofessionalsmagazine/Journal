# Chrome Nude

Approved authority: reference PDF p15; application tokens live in app/globals.css (runtime ownership model B). DESIGN.md mirrors them. Legacy variable names remain aliases during migration, never independent colors.

| Token | Value | Use |
|---|---|---|
| plum-ink | #2B1B2F | primary text, header/footer |
| plum | #3A2640 | elevated dark surfaces, navigation, primary button |
| skin-nude | #EED5C6 | editorial accent |
| liquid-chrome | #D3CBDC | quiet dividers, accent buttons |
| rose-mauve | #9A5B72 | editorial accent; use darker derived tone for small text |
| pearl | #FBF7F4 | default surface |
| blush-nude | #F5EAE4 | alternate surface |
| smoke | #6E5A68 | secondary text on light surfaces |

Semantic aliases: surface-default→pearl; surface-alt→blush-nude; text-primary→plum-ink; text-muted→smoke; border-subtle→plum-ink at 20%; button-primary-bg→plum. Hero-only gradient #F8ECE4→#C99A86. No unverified gold token. Plum surfaces use Pearl text and Chrome rules; white remains a functional admin/input surface.

Bodoni Moda 400/500 for editorial display; EB Garamond 400/500 for public reading, secondary headlines, navigation and metadata. Inter 400/500/600 remains the operational UI font. Locally served font files avoid runtime third-party font requests. Container-relative monumental headings reach 144px; article titles remain 38–88px. Long titles scale down, never truncate. Public body 18–22px/1.55; long-form reading 22px/1.65 at 65ch. Controls/metadata at least 12px; inputs 16px on touch devices. Admin headings use Inter at 26–32px.

1440px maximum frame, desktop gutters 48–56px, mobile 16–24px; 12-column editorial grid. Spacing scale 4/8/12/16/24/32/48/64/80. Square public editorial surfaces. Actions follow APPROVED_ACTIONS.md: 12px corners, 52px editorial primary, 48px other full actions, at least 44px compact/icon/capsule controls. Only landing-page primary actions use Bodoni Moda 500 19px. Admin buttons and all other actions use Inter 600 13px; primary colors and shape remain shared. Capsule filters are fully rounded. The line row is exclusive to admin Overview. No moving text on hover; precise rules and whitespace carry hierarchy. Action focus uses the approved 3px #B47A96 outline at 4px offset; inverse surfaces use #F0CEDA. Existing editorial navigation retains its own visible focus rules. Native scrollbar remains usable.

Motion is optional: editorial entrances 160–220ms; selected actions use stationary 260ms color/border and 300ms shadow, links 240ms, no content hidden without JS, no scroll-jacking. Respect prefers-reduced-motion. Header reserves expanded document space while its fixed surface collapses; anchors reserve 80px.

Examples: opening uses a full-width typographic masthead above a conceptual illustration and editorial introduction; cover interview uses Plum + separate image frame; latest uses Pearl + asymmetrical story rhythm; administration uses compact white work panels on Pearl.

The user-selected action reference extends the identity with documented interaction-state values (including #2E1D34 hover, #DED3D8 lines and #6A5266 strong borders). These are component roles, not a replacement editorial palette. The preserved source and exact mapping are in APPROVED_ACTIONS.md.

Action/field focus adds a two-tone paper/plum contrast keyline inside the selected pink outline (reversed on dark surfaces). The supplied pink alone falls below 3:1 on Nude and the introduction gradient, so the keyline preserves visible focus there.
