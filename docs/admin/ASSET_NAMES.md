# Advertising asset names

`0018_ad_asset_names.sql` adds a name table keyed by the existing asset ID. It does not change original media, URLs, crop derivatives or campaigns. New uploads use the filename without its extension; editors can rename them in the media library through an authenticated, validated server action. Unnamed existing materials use their type and dimensions until renamed.

Deployment: review the two statements, back up the database, and run the normal migration process before enabling naming. Tested by executing both statements in a transaction against the disposable localhost `journal_advertising_dev_test` database and checking table creation. That pre-existing database has a drifted migration ledger (0017 is applied but unrecorded), so a normal full migration run there stops before 0018; do not copy that ledger repair into production. The complete 19-migration chain also passed on a new `journal_studio_migrations_test` database, with table existence and migration count verified. No production migration is part of this UI change.

Compatibility: reads and uploads remain available if this table is absent; rename reports a recoverable setup error. Rolling back the application requires no destructive SQL: leave the additive table in place so names survive a future upgrade. Old code ignores it.
