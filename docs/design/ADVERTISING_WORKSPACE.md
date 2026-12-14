# Advertising workspace

The December advertising-rotation handoff supersedes the placement prototype. The five Russian tabs are Кампании, Медиатека, Размещения, Календарь and Статистика. The overview combines the current loop, a searchable list, a site diagram and campaign details. The calendar shows one loop. The diagram illustrates the three contexts together. Actual published layouts and the shared two-unit cap determine which contexts appear on a page.

The wizard collects identity, three horizontal images, a destination and accessible text, rotation settings and review. Save a draft to keep edits separate. The private website preview uses the saved version with no measurement. Publishing validates all three decoded files, an HTTPS destination, alternative text, CTA and review. Changing files clears creative review. A ready campaign can stay out of rotation.

The four states are active (В ротации), paused (Не в ротации), draft and archived. Active records lacking valid creatives are treated as paused on read and remain editable. The system does not rewrite old records. Schedule, priority, targeting, countdown and legacy format settings are retained and ignored by delivery. The library retains old media, previews, names and upload validation.

Seconds and order changes in the overview take effect on new public requests immediately. Reordering checks and audits both affected versions in a transaction. Activating a paused campaign appends it and uses its published creative. Editor changes require explicit publication. The UTC phase is shared by routes. Pausing the admin preview only affects that window. See [the operating guide](../admin/ADVERTISING.md).

## Local verification and rollback

Run the existing migration chain only against an isolated localhost database ending in `_test`. The optional `npm run seed:advertising:dev` command requires that DATABASE_URL and a local JOURNAL_LOCAL_MEDIA_DIR. It creates seven labeled test campaigns, 21 image files and synthetic events. Start the app with the same environment and an isolated admin password. Never use fixture commands with production data.

No new tables or migrations are needed. Before rollback, export campaign JSON and drafts. The previous strict parser rejects new keys. Restore a pre-change snapshot in a disposable environment to verify compatibility or deploy a reader that accepts the additive fields before rolling back. Keep assets and audit history. Do not re-enable pre-rotation schedules without editorial review.
