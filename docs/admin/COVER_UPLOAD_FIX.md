# Article cover upload repair — December 10, 2026

Closing the cover cropper could leave the document locked because an inactive
ConfirmDialog captured the parent modal's `overflow: hidden` and restored it
during unmount. Modal and ConfirmDialog now acquire independent shared scroll
locks only while open. The last lock restores the original overflow value,
including when nested dialogs unmount in parent-first order.

Cover uploads retain original bytes, format and dimensions through the existing
direct-to-Blob multipart integration. The existing server limit was already
25 MiB; client file validation now uses that same limit. The previous automatic
WebP compression and 3840px resizing above 8 MiB have been removed. Existing
placement derivative generation and stored articles remain compatible.

The inline cover section keeps the image, change/crop/delete controls and alt
text. Its device, placement and context preview controls are temporarily removed.
The cropper shows a thirds guide immediately while decoding and in whole-image
mode; the interactive crop frame continues to own its own grid.

## Verification

- `npm run lint` and `npx tsc --noEmit`: passed.
- `npm test`: 337 passed, 2 optional database tests skipped.
- `npm run build -- --webpack`, with `JOURNAL_DIST_DIR=.next-cover-build`: passed.
- `tests/e2e/cover-upload.spec.ts`: both create/edit checks passed against the
  development server and the final production build. Each checks 320, 375, 768,
  1024 and 1440px, grid visibility without gestures, scrolling after Escape/apply,
  focus return, nested discard cancellation/confirmation, and unchanged body JSON.
- Browser upload checks reconstruct the multipart request bytes and compare them
  with a 25 MiB original; a file one byte larger is rejected before a token request.
  Blob token/storage and image responses are mocked. Live Blob writes were not
  exercised, and no article save or database migration was performed.
- Chrome screenshots at mobile and desktop widths were inspected. Artifacts are
  under the ignored `test-results/cover-upload/` directory.

Run the browser test against a localhost server with
`JOURNAL_TEST_URL` and `JOURNAL_TEST_ADMIN_PASSWORD` configured. It reads an
existing article from the library for the edit case and keeps changes unsaved.

## Rollback

Revert the repair commit to restore the previous controls and upload behavior.
No migration, seed, stored-cover rewrite or published-layout change is required.
