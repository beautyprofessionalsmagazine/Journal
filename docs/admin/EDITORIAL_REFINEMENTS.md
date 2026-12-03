# December editorial refinements

Phase 1 extends existing article JSON with optional image `wrap: none | left | right`. Missing values remain standalone images. The editor and public renderer share wrapping and stack images at narrow widths; cover crops and uploaded derivatives are untouched. Subcategories remain the existing category-scoped article tags, with an explicit picker. No article migration or historical content rewrite is needed.

Migration `0017_subcategory_colors.sql` adds only a non-null JSON object with an empty default to category settings. Review SQL and back up the deployment database before applying through the existing Drizzle migration pipeline. The application can still read old category rows before migration; color writes explain the missing migration. Roll back application code without dropping the column, preserving new values for a later upgrade. Never seed or migrate production during UI verification.

Session renewal uses an authenticated no-store endpoint and a native dialog. Protected client writes check the session before sending and wait for renewed authentication while the mounted editor preserves input. Every mutation keeps its existing server authorization check. Full-page visits without a session still redirect to login. Network failures remain distinct from expired sessions.
