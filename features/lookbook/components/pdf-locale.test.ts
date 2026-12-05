import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PdfCover, PdfReader, PdfReaderLaunch } from "./PdfViewer";
import { pdfCopy } from "../lib/pdf-copy";

const edition = { src: "/fixture.pdf", fileName: "Edition.pdf", title: "November 2002" };

describe("PDF reader locale boundary", () => {
  it("renders English public launch, fallback cover, loading and accessible controls", () => {
    const html = [
      createElement(PdfCover, { ...edition, locale: "en" }),
      createElement(PdfReader, { ...edition, locale: "en" }),
      createElement(PdfReaderLaunch, { ...edition, locale: "en" }),
    ].map((element) => renderToStaticMarkup(element)).join("");
    assert.doesNotMatch(html, /[А-Яа-яЁё]/);
    for (const text of ["Magazine edition", "Open magazine", "Previous spread", "Next spread", "Zoom out", "Zoom in", "Full screen", "Download Edition.pdf", "Loading November 2002"]) {
      assert.ok(html.includes(text), `Missing public reader label: ${text}`);
    }
  });

  it("keeps the admin reader in Russian", () => {
    const html = renderToStaticMarkup(createElement(PdfReader, { ...edition, locale: "ru" }));
    for (const text of ["Предыдущий разворот", "Следующий разворот", "Уменьшить", "Увеличить", "На весь экран", "Скачать Edition.pdf", "Загрузка November 2002"]) {
      assert.ok(html.includes(text), `Missing admin reader label: ${text}`);
    }
    assert.doesNotMatch(html, /Previous spread|Preparing pages|Download Edition/);
  });

  it("describes a single page, complete spread and odd final page accurately", () => {
    assert.equal(pdfCopy.en.pages(1, null, 3), "Page 1 of 3");
    assert.equal(pdfCopy.en.pages(1, 2, 3), "Pages 1–2 of 3");
    assert.equal(pdfCopy.en.pages(3, null, 3), "Page 3 of 3");
    assert.equal(pdfCopy.ru.pages(1, 2, 3), "Страницы 1–2 из 3");
    assert.match(pdfCopy.en.loadRecovery, /original PDF|refresh/);
    assert.match(pdfCopy.en.renderRecovery, /download link/);
  });
});
