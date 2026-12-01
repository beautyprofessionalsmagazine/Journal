# Advertising workspace

The user approved `references/beauty-advertising-placement.html` for the advertising dashboard and editor, then requested Russian copy, the reference's placement flow, and local test advertisements. The HTML is a visual/interaction reference; its fabricated records and browser-only state transitions do not define production behavior.

The five URL-backed views are Кампании, Медиатека, Размещения, Календарь and Статистика. Campaigns have a continuation queue, upcoming launches, status counts, search/sort/priority filters, six-row pagination and a hover/focus/touch inspector. Quick actions use the existing authorized, revision-checked server mutations. Ended status derives from the real end date; the prototype's unrestricted state changes are not copied.

The editor retains all six sections, uploads, targeting, UTC dates, countdown, review, duplicate, pause, archive, history and separate saved/live versions. Section navigation, an interactive placement schematic and readiness stay alongside the form on desktop. Manual selection permits multiple compatible slots. Automatic selection resolves the currently least-occupied compatible position for each selected home/article context into explicit saved slot IDs. It does not reserve inventory or change delivery priority. Reopening defaults to manual selection of those saved IDs. Top promotion covers the selected page types; other-page/category content has no invented interior slots. Disabled/empty sections come from the actual published layout. The current-edit schematic is explicitly labeled; the saved preview uses the real website, admin authorization, no-store/noindex and excludes measurement.

Chrome Nude tokens, Inter admin typography, shared Button/ButtonLink/TextLink/FormField/Select/ConfirmDialog and light horizontal admin navigation remain canonical. Panels retain the approved compact 4px admin radius; actions retain 12px corners. This surface never uses the Overview-only line-row component. Russian locale is scoped to advertising and its admin shell. Existing titles, advertiser names, article text and public routes are preserved. Native date/time controls retain browser/OS formatting; all schedule labels explicitly say UTC.

AssetPicker and AssetUpload share the existing validated upload endpoint. ResponsivePreview is extracted from the existing Site Layout preview for both editors. Confirmation dialogs accept Russian chrome through an optional locale, defaulting to the existing English behavior elsewhere. Runtime primitive ownership remains `app/globals.css`; no palette or global typography changed.

The later [admin ribbon refinement](ADMIN_RIBBON.md) adds icon section navigation, grouped slot cards and candidate diagnostics in the real saved-page preview. Candidates are evaluated through the public planner and kept separate from the effective placements; they never render duplicate same-campaign ads.

## Local review

`npm run dev:advertising` starts the configured local review at `http://localhost:3110/admin/advertising`. Default database: `journal_advertising_dev_test` on localhost port 55457, local role `journal_test`; this disposable database was copied from existing local test editorial data. Local review password: `journal-local-review` (override with `JOURNAL_TEST_ADMIN_PASSWORD`). Media is in `/tmp/journal-local-media`. The launcher refuses a remote/non-test database and does not read production credentials from `.env` into its database configuration.

To recreate the seven labeled placeholder campaigns and fourteen PNG assets in an existing migrated disposable database:

```sh
DATABASE_URL=postgresql://journal_test@127.0.0.1:55457/journal_advertising_dev_test JOURNAL_LOCAL_MEDIA_DIR=/tmp/journal-local-media npm run seed:advertising:dev
```

The seed refuses remote databases, names without `_test`, and production mode. It upserts only its fixed `81000000…` IDs and adds clearly synthetic aggregate events. Artwork says DEV / ТЕСТ. It never runs automatically on app startup, build, migration or deployment. It does not rewrite editorial content. The dashboard development notice identifies the test environment. No production migration, seed or publication is part of this work.

Rollback: revert the UI commit; retain all advertising records, uploaded originals, revisions and existing schema. No migration is required. Existing APIs and saved campaign JSON remain compatible.
