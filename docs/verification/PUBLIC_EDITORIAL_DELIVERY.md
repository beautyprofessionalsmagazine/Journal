# Public editorial redesign — delivery evidence

This is a local repository change on `codex/editorial-advertising-release`. No deployment, production migration, fabricated production records, original-media replacement, valid subscription submission or external message was performed. The user separately approved two exact editorial corrections, which were applied through the existing authenticated article editor and verified against before/after records.

## Final design intent

Prata is the final self-hosted display font, replacing the earlier Bodoni/Gella selections; EB Garamond remains the editorial secondary font and Inter remains the administrative control font. Both public font families retain their OFL licenses. Large uppercase typography is reserved for the main story dividers. Supporting information headings and article titles retain sentence case; the hero headline has a smaller scale.

The landing introduction uses the supplied full-bleed illustration. Its header's 90px expansion scrolls away with the document, leaving a 64px sticky desktop masthead without a white reservation gap; mobile remains 60px. Main section dividers use actual Prata glyph metrics to fill approximately 99% of their available width without stretching the lettering. Four-story grids form complete two-column rows, and a feature without an issue pairs its image and copy without an empty issue column.

The editorial desks use illustrated links only for categories with published content. About, advertising and printed-copy information use smaller headings and compact, responsive compositions. Partners use the supplied IBPA/NePOP marks and the existing Andreeva mark with its background extracted. Existing partner descriptions remain available through keyboard/touch disclosures and the shared native dialog.

The independent critique was followed by a separate fixing agent. All 27 implementation findings were addressed, covering category/tag filtering, English public controls, form error recovery and draft retention, data-aware availability messages, tablet row balance, heading hierarchy, archive chronology, contrast, text measure, and Safari focus/preview geometry. The approved palette was retained. Main homepage descriptions are fully visible; partner teasers retain their complete-description dialogs.

GSAP React owns the downward menu reveal, public route curtain and staggered section/story entrances; reduced motion and native link conventions remain supported. Iconoir supplies public menu, footer and utility icons. Public print requests have separate English labels, validation and receipt copy; Russian administrative copy remains separate. The article editor's unsaved hero preview shares the public `ArticleOpening` renderer and existing crop placement resolution.

## Verification ledger

- Final lint and TypeScript passed (`lint-release.log`, `types-release.log`).
- Final production Webpack build passed: 73 routes generated (`build-release.log`). The default Turbopack production build had stalled earlier; the Webpack build completed successfully.
- All **324 unit/integration tests passed**, with zero skips (`unit-release.log`). Both opt-in database suites ran against the explicitly disposable local database, covering publication/authorization/conflict/rollback behavior and article-view/date preservation.
- **All 19 Chrome scenarios passed** in the full release run (`chrome-release.log`). The final isolated preview correction received an additional passing built-source check (`chrome-preview-release.log`).
- **All 19 WebKit scenarios are verified:** 18 passed in the full release run (`webkit-release.log`), then the corrected preview case passed at 1440/768/375 in the final built-source rerun (`webkit-preview-release.log`). The comparison remains exact for font family, size, line height, title width and crop placement; tolerances were not relaxed.
- The suites cover header/menu behavior, responsive content, native dialogs/focus, unsaved preview, checkbox states, advertisement stability, route motion, English public filters/readers/maps, Russian admin controls, and repeated print-form error recovery/draft retention. All fixture mutations and invalid submissions stayed in the disposable environment; no email was sent.
- Header measurements at scroll positions 0,5,25,45,70,90 and back 80,20,0 showed no positive gap between the visible header and hero.
- The independent critique covered 22 entry/category routes and representative real article templates. The fixing pass checked 30 real-content route/viewport combinations at 320/375/768/1024/1440 with no horizontal overflow. All 27 implementation findings and both approved editorial corrections are closed; the legal-copy dependency is deferred as described below.

Browser mutation fixtures use only `journal_editorial_20261202_test` on local PostgreSQL. Secure production cookies are tested through a local HTTPS proxy; authentication was not weakened for the test harness. Final cleanup verified zero fixture articles, layouts, subscriptions, editions and previews. All task-owned preview servers were stopped; the user-owned servers on 3000/3001/3113 remain running. Automatically added temporary build-directory entries were removed from `tsconfig.json`, and TypeScript passed again with the restored configuration.

## Evidence locations

Real-content screenshots: `test-results/public-editorial/reference/`. Chrome/WebKit viewport captures: `test-results/public-editorial/chrome/` and `test-results/public-editorial/webkit/`. The browser suite covers 320,375,390,768,1024,1280 and 1440px; the hero additionally covers 1920px. Logs named above are in `/tmp/journal-redesign/`. Generated screenshots and traces are intentionally gitignored. Independent critique: `docs/verification/PUBLIC_IMPECCABLE_CRITIQUE.md`; complete closure ledger: `docs/verification/PUBLIC_IMPECCABLE_RESOLUTION.md`.

## Existing external content dependency

The user confirmed approved privacy-policy and user-agreement copy is not ready. This dependency is deferred from the current UI task and remains a release blocker. Existing honest availability notices remain; no policy was invented. Physical-device and assistive-technology certification, production email delivery and production Core Web Vitals are outside these local checks.

## Approved article corrections

“The End of Clean” now uses the existing complete-artwork presentation and five newly generated placement derivatives. The original URL/alt, saved crop settings, all other article fields and the five old derivative assets were preserved. Both old and new derivative URLs returned HTTP 200.

“The Cost of Blonde” received only the five approved paragraph joins in its opening. The saved TipTap JSON exactly matches the prepared transformation; every word, italic mark, blank paragraph boundary and following content is preserved. Publication dates, bylines, slugs, IDs and cover data were unchanged for both articles. See `EDITORIAL_CORRECTIONS_PROPOSAL.md` for the approved scope and `PUBLIC_IMPECCABLE_RESOLUTION.md` for the complete finding ledger.
