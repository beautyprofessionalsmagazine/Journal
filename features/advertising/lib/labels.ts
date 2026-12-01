import type { PillTone } from "@/shared/components/ui/Pill";
/** Russian admin copy only; stored editorial and advertiser content stays untouched. */
export const statusLabels: Record<string, string> = {
  draft: "Черновик",
  scheduled: "Запланировано",
  live: "Активно",
  paused: "На паузе",
  ended: "Завершено",
  archived: "В архиве",
};
export const assetLabels: Record<string, string> = {
  static: "Изображение",
  animated: "Анимация",
  video: "Видео",
  captions: "Субтитры",
};
export const sectionLabels: Record<string, string> = {
  hero: "вступления",
  coverInterview: "главного материала",
  professionalTopics: "профессиональных тем",
  latestStories: "последних статей",
  interviews: "интервью",
  featureIssue: "текущего выпуска",
  aboutMagazine: "блока о журнале",
  advertiseCTA: "блока о рекламе",
  events: "событий",
  partners: "партнёров",
  distribution: "распространения",
};
const messages: Record<string, string> = {
  "Save this draft first.": "Сначала сохраните черновик.",
  "Enter campaign details.": "Заполните данные кампании.",
  "Add campaign name and advertiser.":
    "Укажите название кампании и рекламодателя.",
  "Check the campaign fields, HTTPS destination and UTC schedule.":
    "Проверьте поля кампании, HTTPS-ссылку и расписание UTC.",
  "Choose available placements in the published layout.":
    "Выберите доступные места в опубликованном макете.",
  "Choose a future end time.": "Укажите окончание в будущем.",
  "Add destination, alternative text and CTA.":
    "Добавьте ссылку, альтернативный текст и подпись ссылки.",
  "Choose at least one page type.": "Выберите хотя бы один тип страницы.",
  "Upload a desktop creative.": "Загрузите основной материал.",
  "The creative does not match the format.":
    "Материал не соответствует формату.",
  "Animated artwork needs a static fallback.":
    "Для анимации нужна статичная версия.",
  "Supply separate mobile artwork.": "Добавьте отдельную мобильную версию.",
  "Top desktop artwork must fit 728×90 or 970×90 geometry.":
    "Материал над шапкой для ПК должен соответствовать пропорциям 728×90 или 970×90.",
  "Top mobile artwork must fit 320×50 or 320×100 geometry.":
    "Мобильный материал над шапкой должен соответствовать пропорциям 320×50 или 320×100.",
  "Section desktop artwork must fit 970×250 geometry.":
    "Материал между разделами для ПК должен соответствовать пропорциям 970×250.",
  "Section mobile artwork must fit 300×250 geometry.":
    "Мобильный материал между разделами должен соответствовать пропорциям 300×250.",
  "In-article artwork must fit 300×250 geometry for readable lettering.":
    "Материал внутри статьи должен соответствовать пропорциям 300×250.",
  "Mobile artwork must be an image.":
    "Мобильный материал должен быть изображением.",
  "Mobile animation needs a static fallback.":
    "Для мобильной анимации нужна статичная версия.",
  "Video needs a static poster.": "Добавьте статичный постер видео.",
  "Video must use a 16:9 frame.": "Используйте видео с пропорциями 16:9.",
  "Upload synchronized WebVTT captions.":
    "Загрузите синхронные субтитры WebVTT.",
  "Choose a compatible placement.": "Выберите место, подходящее для формата.",
  "Review lettering, mobile readability, rights, captions and flashing before publishing.":
    "Проверьте права, читаемость, субтитры и отсутствие вспышек.",
  "Sign in again. Your local changes are preserved.":
    "Войдите снова. Изменения остались в форме.",
  "Another editor changed this campaign. Reload before saving; copy your local changes first.":
    "Другой редактор изменил кампанию. Скопируйте свои изменения и обновите страницу перед сохранением.",
  "Draft saved. Live delivery is unchanged.":
    "Черновик сохранён. Опубликованная версия не изменилась.",
  "Campaign published; schedule and page limits apply.":
    "Кампания опубликована. Действуют расписание и ограничения страницы.",
  "Campaign paused.": "Кампания приостановлена.",
  "Campaign archived.": "Кампания архивирована.",
  "Campaign duplicated as a draft.": "Создана копия кампании в черновиках.",
  "Campaign storage is unavailable. Check setup and retry. Your changes are preserved.":
    "Хранилище кампаний недоступно. Проверьте подключение и повторите попытку. Изменения остались в форме.",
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
  if (result.startsWith("Homepage placement is hidden or unavailable:"))
    return "Место на главной странице скрыто или недоступно. Выберите другое размещение.";
  return result;
}

export function campaignStatusTone(status: string): PillTone {
  if (status === "live") return "success";
  if (status === "scheduled") return "info";
  if (status === "draft" || status === "paused") return "warning";
  return "neutral";
}
