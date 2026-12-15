import { useState, useEffect } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
type PdfLoadState =
  | { status: "loading"; document: null }
  | { status: "ready"; document: PDFDocumentProxy }
  | { status: "error"; document: null };

export function usePdfDocument(
  src: string | null,
  fileSize?: number,
): PdfLoadState {
  const [snapshot, setSnapshot] = useState<{
    src: string;
    state: PdfLoadState;
  }>({
    src: "",
    state: loadingPdfState,
  });

  useEffect(() => {
    if (!src) return;

    const pdfUrl = src;
    let isCancelled = false;

    const loading = openPdfDocument(pdfUrl, fileSize);
    loading
      .then((document) => {
        if (isCancelled) return;
        setSnapshot({
          src: pdfUrl,
          state: { status: "ready", document },
        });
      })
      .catch((error: unknown) => {
        if (isCancelled) return;

        console.error("[lookbook] Failed to load PDF preview.", error);
        setSnapshot({
          src: pdfUrl,
          state: {
            status: "error",
            document: null,
          },
        });
      });

    return () => {
      isCancelled = true;
      void loading.then((pdf) => pdf.loadingTask.destroy()).catch(() => {});
    };
  }, [src, fileSize]);

  return src && snapshot.src === src ? snapshot.state : loadingPdfState;
}

const RANGE_CHUNK_SIZE = 256 * 1024;
const RANGE_FETCH_ATTEMPTS = 3;

async function openPdfDocument(url: string, fileSize?: number) {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

  // Vercel Blob answers byte ranges but does not expose Accept-Ranges to
  // scripts, so pdf.js's own range detection falls back to downloading the
  // whole (often 40 MB+) file. Feeding it ranges ourselves means a cover
  // needs only the few chunks that hold page one.
  if (fileSize && fileSize > RANGE_CHUNK_SIZE * 2) {
    const initialData = await fetchPdfRange(url, 0, RANGE_CHUNK_SIZE).catch(
      () => null,
    );

    if (initialData) {
      const transport = new pdfjs.PDFDataRangeTransport(fileSize, initialData);
      let rejectRange: (reason: Error) => void;
      const rangeFailure = new Promise<never>((_, reject) => {
        rejectRange = reject;
      });
      transport.requestDataRange = (begin: number, end: number) => {
        void fetchPdfRangeWithRetry(url, begin, end).then((chunk) => {
          if (chunk) transport.onDataRange(begin, chunk);
          else rejectRange(new Error("Не удалось загрузить фрагмент PDF."));
        });
      };
      const task = pdfjs.getDocument({
        range: transport,
        rangeChunkSize: RANGE_CHUNK_SIZE,
        disableAutoFetch: true,
      });
      // Later page failures also terminate pending render work instead of hanging.
      void rangeFailure.catch(() => task.destroy());
      return Promise.race([task.promise, rangeFailure]);
    }
  }

  return pdfjs.getDocument({ url }).promise;
}

/** Resolves to the requested bytes, or null when the server ignored the range. */
async function fetchPdfRange(url: string, begin: number, end: number) {
  const response = await fetch(url, {
    headers: { Range: `bytes=${begin}-${end - 1}` },
    signal: AbortSignal.timeout(20000),
  });

  if (response.status !== 206) {
    void response.body?.cancel();
    return null;
  }

  return new Uint8Array(await response.arrayBuffer());
}

async function fetchPdfRangeWithRetry(url: string, begin: number, end: number) {
  let lastError: unknown = null;

  for (let attempt = 0; attempt < RANGE_FETCH_ATTEMPTS; attempt += 1) {
    try {
      const chunk = await fetchPdfRange(url, begin, end);
      if (chunk) return chunk;
    } catch (error) {
      lastError = error;
    }
  }

  console.error("[lookbook] Failed to load a PDF byte range.", lastError);
  return null;
}

const loadingPdfState: PdfLoadState = {
  status: "loading",
  document: null,
};
