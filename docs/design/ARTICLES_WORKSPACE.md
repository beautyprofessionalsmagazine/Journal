# Articles workspace

The user-supplied [article reference](references/beauty-articles-final.html) governs the library/editor composition. Its sample records, demo storage, prompt dialogs, bulk-deletion helpers and alternative experimental layouts are illustrative, not production content or authorization to change publishing rules.

The library uses two compact recent-work panels (one recent draft and the last edit), status filters with scoped counts, search by title/author/tag, category/sort controls, a paginated thumbnail table and a cover grid. Statistics use actual measured counts, with manual display values shown separately. All committed filters, view, tab and pagination are URL state; edit/back preserves that state. Status links open the owning editor. Inline measured/displayed views open a native dialog that reuses the advanced view-settings form, authorized server action and validation; Auto retains the stored manual override. No dashboard Overview row is reused.

The editor uses section navigation, a central details/body/cover/publishing column and a live preview/readiness rail. Narrow screens wrap navigation and stack the rail below the form. Focus mode hides surrounding sections without unmounting the editor; Escape restores them. Live placement previews use the existing body renderer and canonical cover placements (articleHero 4:5, storyCard/homepageFeature 4:3), with Desktop/Mobile and an accessible expanded dialog. They are explicitly distinguished from the existing authenticated full-page private preview.

TipTap formatting, image uploads, alt text, cover cropping/derivatives, artwork preservation, tags, publication validation, view settings, and server authorization remain owned by their existing implementations. Saved slugs stay manual until an editor explicitly resets them. Publication inputs are UTC; an unchanged publication date submits the exact stored instant, including seconds and milliseconds. No content backfill, production seed, or new migration is included.

The later [admin ribbon refinement](ADMIN_RIBBON.md) adds the shared icon section navigation and global command palette. Focus hides the masthead as well as nonessential editor panels without remounting TipTap.

## Shared semantic pills

`shared/components/ui/Pill.tsx` owns passive status labels and URL-backed `PillLink`; `PillSelect.tsx` composes the existing authored `Select`, retaining its keyboard, focus, disabled and popup behavior. Visible labels carry meaning independently of color. Interactive pills retain the 44px minimum target and approved action focus treatment.

`app/globals.css` owns the semantic text/surface pairs:

| Tone | Text | Surface | Usage |
|---|---|---|---|
| Success | #216047 | #E5F1E9 | Published / live / ready |
| Warning | #805019 | #FBEFDA | Draft / paused / missing requirement |
| Info | #285B8A | #E7EFF9 | Scheduled |
| Danger | #A12D35 | #FBE9E9 | Failure / destructive context when needed |
| Neutral | #5D5862 | #EEECF0 | All / ended / archived |

These functional colors are the user's requested semantic exception to the editorial palette. They do not replace Chrome Nude surfaces, Plum actions or Inter admin typography. Advertising keeps Russian labels, campaign transitions, confirmation and revision checks.

## Reconciliation and compatibility

| Existing drift | Resolution |
|---|---|
| Article editor duplicated FormField and unsaved dialog | Shared FormField gains an optional action slot; editor uses shared ConfirmDialog |
| Saved headline changes could regenerate an existing slug | Existing article starts in manual-slug mode |
| Datetime input formatting depended on browser/server timezone | Explicit UTC formatting/parsing; exact unchanged timestamps preserved |
| Ad status colors described branding rather than state | Shared semantic pills across filters, status menus and inspectors |

Rollback is a code revert; no schema/data rollback is required. Existing URLs, IDs, uploads and cover settings remain compatible. Browser fixtures are isolated to an explicitly guarded localhost database ending in `_test`.
