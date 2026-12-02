# Magazine editions archive shelf

The approved `references/02-archive-shelf.html` governs the admin composition: a year-filtered cover shelf, PDF reader beneath it, and a selected-edition summary and settings column. Production covers come from the existing PdfCover component and saved derivatives; illustrative cover artwork and sample records are not copied. Admin typography stays Inter and controls use the shared 12px variants, as required by AGENTS.md.

The Add edition dialog chooses an issue date before opening the existing file picker. If that month already exists, the dialog explains replacement. The existing upload → review → save-and-publish and discard paths remain authoritative. Pending uploads lock edition switching; failed uploads retain the original published PDF. The original PDF URL, public edition URL, static cover preparation and explicit destructive removal confirmation remain available. The unchanged PdfReader/PdfReaderLaunch own actual pages, spread/mobile behavior, zoom, download and modal focus cleanup.

No schema, storage, URL or publication semantics changed. No production PDF is uploaded or deleted as part of UI verification. Browser checks use a localhost test database and a valid locally fulfilled PDF. Remote Vercel Blob writes require a dedicated integration environment and are not simulated as successful uploads.
