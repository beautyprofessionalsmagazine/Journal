export type PdfLocale = "en" | "ru";

const english = {
  edition: "Magazine edition",
  cover: (title: string) => `${title} cover`,
  open: "Open magazine",
  reader: (title: string) => `${title} PDF reader`,
  close: "Close reader",
  previousPage: "Previous page",
  previousSpread: "Previous spread",
  nextPage: "Next page",
  nextSpread: "Next spread",
  pages: (first: number, second: number | null, total: number) =>
    `${second ? "Pages" : "Page"} ${first}${second ? `–${second}` : ""} of ${total}`,
  preparingPages: "Preparing pages",
  zoomOut: "Zoom out",
  zoomIn: "Zoom in",
  download: (fileName: string) => `Download ${fileName}`,
  fullScreen: "Full screen",
  loadError: "The preview could not be opened.",
  loadRecovery: "Open the original PDF or refresh the page.",
  original: "Open original PDF",
  loading: (title: string) => `Loading ${title}`,
  page: (title: string, number: number) => `${title}, page ${number}`,
  renderError: "Preview unavailable",
  renderRecovery: "Open the original PDF using the download link.",
  preparingPage: "Preparing page…",
};

const russian: typeof english = {
  edition: "Выпуск журнала",
  cover: (title) => `Обложка: ${title}`,
  open: "Открыть журнал",
  reader: (title) => `Просмотр PDF: ${title}`,
  close: "Закрыть просмотр",
  previousPage: "Предыдущая страница",
  previousSpread: "Предыдущий разворот",
  nextPage: "Следующая страница",
  nextSpread: "Следующий разворот",
  pages: (first, second, total) =>
    `${second ? "Страницы" : "Страница"} ${first}${second ? `–${second}` : ""} из ${total}`,
  preparingPages: "Подготовка страниц",
  zoomOut: "Уменьшить",
  zoomIn: "Увеличить",
  download: (fileName) => `Скачать ${fileName}`,
  fullScreen: "На весь экран",
  loadError: "Не удалось открыть предпросмотр.",
  loadRecovery: "Откройте исходный PDF или обновите страницу.",
  original: "Открыть оригинал",
  loading: (title) => `Загрузка ${title}`,
  page: (title, number) => `${title}, страница ${number}`,
  renderError: "Предпросмотр недоступен",
  renderRecovery: "Откройте исходный PDF по ссылке скачивания.",
  preparingPage: "Подготовка страницы…",
};

/** Public callers choose English; the administration explicitly chooses Russian. */
export const pdfCopy: Record<PdfLocale, typeof english> = {
  en: english,
  ru: russian,
};
