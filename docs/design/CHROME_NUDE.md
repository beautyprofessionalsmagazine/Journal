# Chrome Nude

Approved authority: reference PDF p15; application tokens live in app/globals.css (runtime ownership model B). DESIGN.md mirrors them. Legacy variable names remain aliases during migration, never independent colors.

| Token | Value | Use |
|---|---|---|
| plum-ink | #2B1B2F | primary text, header/footer, primary button |
| plum | #3A2640 | elevated dark surfaces, navigation |
| skin-nude | #EED5C6 | editorial accent |
| liquid-chrome | #D3CBDC | quiet dividers, accent buttons |
| rose-mauve | #9A5B72 | editorial accent; use darker derived tone for small text |
| pearl | #FBF7F4 | default surface |
| blush-nude | #F5EAE4 | alternate surface |
| smoke | #6E5A68 | secondary text on light surfaces |

Semantic aliases: surface-default→pearl; surface-alt→blush-nude; text-primary→plum-ink; text-muted→smoke; border-subtle→plum-ink at 20%; button-primary-bg→plum-ink. Hero-only gradient #F8ECE4→#C99A86. No unverified gold token. Plum surfaces use Pearl text and Chrome rules; white remains a functional admin/input surface.

Playfair Display 400/500 (intentional italics) for editorial display; Inter 400/500/600 for text and UI. Locally served font files avoid runtime third-party font requests. H1 fluid 38–80px, H2 32–60px, H3 22–28px. Long titles scale down, never truncate. Body 16px/1.6; reading 18–20px/1.75 at 68ch. Controls/metadata at least 12px; inputs 16px on touch devices. Admin headings use Inter at 26–32px.

1440px maximum frame, desktop gutters 48–56px, mobile 16–24px; 12-column editorial grid. Spacing scale 4/8/12/16/24/32/48/64/80. Square public surfaces and 50–52px buttons (compact controls 44px). Primary solid Plum, secondary outlined, Chrome conversion accent. No moving text on hover; precise rules and whitespace carry hierarchy. Focus uses a high-contrast 2px outline; inverse surfaces use Chrome. Native scrollbar remains usable.

Motion is optional: 160–220ms color/opacity/transform, no content hidden without JS, no scroll-jacking. Respect prefers-reduced-motion. Header reserves expanded document space while its fixed surface collapses; anchors reserve 80px.

Examples: hero uses gradient + copy beside real image; cover interview uses Plum + separate image frame; latest uses Pearl + asymmetrical story rhythm; administration uses compact white work panels on Pearl.
