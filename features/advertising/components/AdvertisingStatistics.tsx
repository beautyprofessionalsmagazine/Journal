import { ButtonLink } from "@/shared/components/ui";
import { readAdMeasurement } from "../server/dashboard";

/** Shared by campaign statistics and the central analytics workspace. */
export async function AdvertisingStatistics({
  days = 30,
  baseHref = "/admin/advertising?tab=analytics",
}: {
  days?: number;
  baseHref?: string;
}) {
  const now = new Date();
  const since = new Date(now.getTime() - days * 86400000);
  const measurement = await readAdMeasurement(since, now);
  const total = (event: string) =>
    measurement.rows
      .filter((row) => row.event === event)
      .reduce((sum, row) => sum + row.total, 0);
  return (
    <section className="ad-panel">
      <header className="ad-section-heading">
        <h2>Внутренняя статистика</h2>
        <nav className="ad-periods" aria-label="Период статистики">
          {[7, 30, 90].map((n) => (
            <ButtonLink
              key={n}
              variant="pill"
              size="sm"
              aria-current={n === days ? "page" : undefined}
              href={`${baseHref}${baseHref.includes("?") ? "&" : "?"}days=${n}`}
            >
              {n} дней
            </ButtonLink>
          ))}
        </nav>
      </header>
      <p className="ad-note">
        {since.toISOString().slice(0, 10)} — {now.toISOString().slice(0, 10)}{" "}
        UTC · все кампании
      </p>
      {!measurement.ready ? (
        <p className="editor-alert" role="alert">
          Статистика недоступна. Обновите страницу. Редактирование кампаний
          доступно.
        </p>
      ) : (
        <>
          <dl className="ad-metrics">
            {[
              ["Доставлено", total("delivered")],
              ["Видимые показы", total("viewable")],
              ["Клики", total("click")],
              ["Запуски видео", total("play")],
              ["Досмотры видео", total("complete")],
              [
                "Клики / доставка",
                total("delivered")
                  ? `${((100 * total("click")) / total("delivered")).toFixed(2)}%`
                  : "—",
              ],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  {typeof value === "number"
                    ? value.toLocaleString("ru-RU")
                    : value}
                </dd>
              </div>
            ))}
          </dl>
          <h3>Доставки по дням</h3>
          <div
            className="ad-delivery-chart"
            role="img"
            aria-label={`Доставки за ${days} дней: ${total("delivered")}. Точные значения доступны в таблице ниже.`}
          >
            {Array.from({ length: days + 1 }, (_, i) => {
              const day = new Date(since.getTime() + i * 86400000)
                  .toISOString()
                  .slice(0, 10),
                count =
                  measurement.rows.find(
                    (r) => r.day === day && r.event === "delivered",
                  )?.total || 0,
                max = Math.max(
                  1,
                  ...measurement.rows
                    .filter((r) => r.event === "delivered")
                    .map((r) => r.total),
                );
              return (
                <div
                  key={day}
                  title={`${day}: ${count}`}
                  style={{ height: `${(count / max) * 100}%` }}
                />
              );
            })}
          </div>
          <div className="ad-section-heading ad-note">
            <span>{since.toISOString().slice(0, 10)}</span>
            <span>{now.toISOString().slice(0, 10)}</span>
          </div>
          {!measurement.rows.length && (
            <p className="ad-note">
              За этот период нет событий. Данные появятся после показов
              рекламных материалов.
            </p>
          )}
          <details className="ad-measurement-details">
            <summary>Показатели по дням</summary>
            <div
              className="ad-table-scroll"
              role="region"
              aria-label="Статистика по дням"
              tabIndex={0}
            >
              <table className="ad-table">
                <thead>
                  <tr>
                    <th>Дата · UTC</th>
                    <th>Доставлено</th>
                    <th>Видимые показы</th>
                    <th>Клики</th>
                    <th>Запуски</th>
                    <th>Досмотры</th>
                  </tr>
                </thead>
                <tbody>
                  {[...new Set(measurement.rows.map((r) => r.day))].map(
                    (day) => (
                      <tr key={day}>
                        <th scope="row">{day}</th>
                        {[
                          "delivered",
                          "viewable",
                          "click",
                          "play",
                          "complete",
                        ].map((event) => (
                          <td key={event}>
                            {measurement.rows.find(
                              (r) => r.day === day && r.event === event,
                            )?.total || 0}
                          </td>
                        ))}
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
      <details className="ad-measurement-details">
        <summary>Как считаются показатели</summary>
        <p>
          Доставка: загруженный блок появился в видимой вкладке. Видимый показ:
          не менее 50% блока непрерывно видны одну секунду (две для видео). Доля
          кликов рассчитывается от доставок. События дедуплицируются по
          просмотру страницы, материалу и месту. Это приблизительная внутренняя
          статистика, а не сертифицированные оплачиваемые показы. Межсайтовые
          идентификаторы и пиксели рекламодателей не используются.
        </p>
      </details>
    </section>
  );
}
