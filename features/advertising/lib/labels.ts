import type { PillTone } from "@/shared/components/ui/Pill";
/** Russian admin copy only; stored editorial and advertiser content stays untouched. */
export const statusLabels: Record<string, string> = {
  draft: "Черновик",
  active: "В ротации",
  paused: "Не в ротации",
  archived: "В архиве",
};
export const assetLabels: Record<string, string> = {
  static: "Изображение",
  animated: "Анимация",
  video: "Видео",
  captions: "Субтитры",
};
const messages: Record<string, string> = {
  "Sign in to upload campaign media.": "Войдите, чтобы загрузить материал.",
  "Invalid request origin.":
    "Запрос отклонён. Обновите страницу и повторите попытку.",
  "Maximum upload size is 4 MB.": "Максимальный размер файла — 4 МБ.",
  "Choose a creative under 4 MB.": "Выберите материал размером до 4 МБ.",
  "Choose a file between 1 byte and 4 MB.":
    "Выберите непустой файл размером до 4 МБ.",
  "Provide a valid synchronized WebVTT caption file.":
    "Загрузите корректный файл синхронных субтитров WebVTT.",
  "Use MP4 H.264, optional AAC audio, at most 1920 × 1080 and 30 seconds.":
    "Используйте MP4 H.264 со звуком AAC, до 1920 × 1080 и 30 секунд.",
  "Cannot decode this MP4. Upload an intact H.264 file within the documented limits.":
    "Не удалось прочитать MP4. Загрузите исправный файл H.264 в пределах указанных ограничений.",
  "Cannot decode this creative. Use JPG, PNG, WebP, AVIF or GIF; maximum 4 MB, 4000px per side, 100 frames and 30 seconds.":
    "Не удалось прочитать материал. Используйте JPG, PNG, WebP, AVIF или GIF: до 4 МБ, 4000 пикселей по стороне, 100 кадров и 30 секунд.",
  "Upload failed. Check media storage setup and retry; the campaign has not changed.":
    "Загрузка не удалась. Проверьте хранилище и повторите попытку. Кампания не изменилась.",
  "Upload timed out. Choose the file again to retry.":
    "Время загрузки истекло. Выберите файл ещё раз.",
  "Upload interrupted. Choose the file again to retry.":
    "Загрузка прервана. Выберите файл ещё раз.",
  "Upload failed. Please retry.": "Загрузка не удалась. Повторите попытку.",
  "Upload failed.": "Загрузка не удалась.",
};
export function adMessage(message: string) {
  let result = message;
  for (const [source, target] of Object.entries(messages))
    result = result.replaceAll(source, target);
  if (result.startsWith("Video validation is unavailable"))
    return "Проверка видео недоступна. Загрузите изображение или попросите администратора настроить обработку видео.";
  return result;
}
export function campaignStatusTone(status: string): PillTone {
  return status === "draft" ? "warning" : "neutral";
}
