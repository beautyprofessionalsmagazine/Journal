# Velvet advertising review assets

Real decodable creatives made from the approved Velvet wordmark and illustration. They are labelled **LOCAL PREVIEW** and contain no advertiser claims. No database records are created by the generator.

| File | Format / dimensions |
| --- | --- |
| `velvet-top.gif` / `.png` | 970 × 90 leaderboard |
| `velvet-top-mobile.gif` / `.png` | 320 × 100 mobile leaderboard |
| `velvet-section.gif` / `.png` | 970 × 250 section banner |
| `velvet-rectangle.gif` / `.png` / `.jpeg` / `.webp` / `.avif` | 300 × 250 rectangle / mobile section banner |
| `velvet-video.mp4` / `.png` | 640 × 360 H.264 video / poster |
| `velvet-captions.vtt` | Matching WebVTT captions |

GIFs contain 16 frames with 125 ms delays and loop. The MP4 is three seconds. All files are below the existing 4 MiB upload limit. Regenerate with `node scripts/generate-velvet-ad-fixtures.mjs` from the repository root.

`features/advertising/server/media-validation.test.ts` decodes these files through the production validator. `tests/e2e/velvet-advertising.spec.ts` uploads them through the authenticated API, saves and publishes campaigns through the actual editor, verifies private previews and public desktop/mobile delivery, then pauses and removes the temporary records. The browser suite requires an explicit localhost database ending in `_test`; never run it against production.

`earth-in-feed.gif` is a 300 × 250 adaptation of Marvel’s [Rotating earth (large).gif](https://commons.wikimedia.org/wiki/File:Rotating_earth_(large).gif), based on NASA Blue Marble imagery. The 44-frame animation was resized and padded for the in-feed advertising test. This adaptation is available under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/).
