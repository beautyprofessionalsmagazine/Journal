import { useEffect, useState, useRef } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

type Bitmap = { canvas: HTMLCanvasElement; ratio: number; width: number };
type Render = { promise: Promise<Bitmap>; cancel: () => void };

export function renderPage(
  pdf: PDFDocumentProxy,
  number: number,
  width: number,
  cover?: string,
): Render {
  let cancelled = false;
  let cancel = () => {
    cancelled = true;
  };
  const promise = (async () => {
    const page = await pdf.getPage(number);
    if (cancelled) throw new Error("Cancelled");
    const base = page.getViewport({ scale: 1 });
    const ratio = base.height / base.width;
    // Limit backing store size even for unusual paper sizes or high-DPI phones.
    const pixels = Math.min(
      width,
      4096,
      4096 / ratio,
      Math.sqrt(6000000 / ratio),
    );
    const viewport = page.getViewport({ scale: pixels / base.width });
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const bitmap = { canvas, ratio, width };
    if (number === 1 && cover) {
      const image = new Image();
      image.src = cover;
      try {
        await image.decode();
        const scale = Math.min(
          canvas.width / image.width,
          canvas.height / image.height,
        );
        const w = image.width * scale,
          h = image.height * scale;
        canvas
          .getContext("2d")!
          .drawImage(
            image,
            (canvas.width - w) / 2,
            (canvas.height - h) / 2,
            w,
            h,
          );
        return bitmap;
      } catch {
        /* A missing override falls back to the original first page. */
      }
    }
    if (cancelled) throw new Error("Cancelled");
    const task = page.render({ canvas, viewport });
    cancel = () => task.cancel();
    try {
      await task.promise;
      return bitmap;
    } finally {
      page.cleanup();
    }
  })();
  return { promise, cancel: () => cancel() };
}

// A window of at most three spreads. Keep the old pixels visible until
// higher-resolution replacements are ready, including while a leaf turns.
export function useMagazinePages(
  pdf: PDFDocumentProxy | null,
  numbers: string,
  width: number,
  cover?: string,
) {
  const [pages, setPages] = useState<Map<number, Bitmap>>(new Map());
  const cacheRef = useRef(new Map<number, Bitmap>());
  const [failure, setFailure] = useState("");
  useEffect(() => {
    if (!pdf || !numbers || !width) return;
    const wanted = numbers.split(",").map(Number);
    let disposed = false;
    let active: Render | undefined;
    const cache = cacheRef.current;
    for (const n of cache.keys()) if (!wanted.includes(n)) cache.delete(n);
    async function prepare(doc: PDFDocumentProxy) {
      for (const n of wanted) {
        if (disposed) return;
        const existing = cache.get(n);
        const size = wanted.indexOf(n) < 2 ? width : Math.min(width, 1152);
        if (existing && existing.width >= size) continue;
        else {
          active = renderPage(doc, n, size, cover);
          try {
            const bitmap = await active.promise;
            if (disposed) return;
            cache.set(n, bitmap);
          } catch {
            if (!disposed) setFailure(numbers);
            return;
          }
        }
        if (!disposed) setPages(new Map(cache));
      }
    }
    void prepare(pdf);
    return () => {
      disposed = true;
      active?.cancel();
    };
  }, [pdf, numbers, width, cover]);
  return { pages, failed: !!numbers && failure === numbers };
}

export function useThumbnail(
  pdf: PDFDocumentProxy,
  number: number,
  cover?: string,
) {
  const [host, setHost] = useState<HTMLSpanElement | null>(null);
  useEffect(() => {
    if (!host) return;
    let task: Render | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        task?.cancel();
        host.replaceChildren();
        if (entry.isIntersecting) {
          const next = renderPage(pdf, number, 100, cover);
          task = next;
          void next.promise
            .then(({ canvas }) => {
              if (next === task) host.replaceChildren(canvas);
            })
            .catch(() => {});
        } else task = undefined;
      },
      { root: host.closest(".salon-thumbs"), rootMargin: "120px" },
    );
    observer.observe(host);
    return () => {
      observer.disconnect();
      task?.cancel();
      task = undefined;
      host.replaceChildren();
    };
  }, [host, pdf, number, cover]);
  return setHost;
}
