import {
  Monitor,
  Smartphone,
  Tablet,
  Clock3,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import { AdminLayout } from "./AdminLayout";
import { WorkspaceBar, WorkspaceMetrics, WorkspacePanel } from "./Workspace";
import { getAdminStats, listArticles } from "@/features/articles";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { getTraffic } from "@/features/analytics/server/queries";
import { durationLabel } from "@/features/analytics/lib/measurement";
import { TrafficChart } from "@/features/analytics/components/TrafficChart";
const knownPages: Record<string, string> = {
  "/": "Главная",
  "/articles": "Все статьи",
  "/lookbook": "Журнал",
  "/current-issue": "Текущий выпуск",
  "/where-to-find": "Карта распространения",
  "/subscribe": "Подписка",
  "/about": "О журнале",
  "/contact": "Контакты",
  "/advertise": "Рекламодателям",
};
export async function AnalyticsPage({
  searchParams,
}: {
  searchParams: Promise<{ days?: string }>;
}) {
  const params = await searchParams,
    days = [7, 30, 90].includes(Number(params.days)) ? Number(params.days) : 30;
  const [stats, articles, traffic] = await Promise.all([
    getAdminStats(),
    listArticles(),
    getTraffic(days),
  ]);
  const ranked = articles
    .filter((a) => a.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 5);
  const delta = traffic.previous
    ? Math.round(((traffic.views - traffic.previous) / traffic.previous) * 100)
    : null;
  const names = new Map(articles.map((a) => [`/articles/${a.slug}`, a.title]));
  const deviceOrder = [
    { key: "desktop", label: "Компьютер", Icon: Monitor, color: "#694d78" },
    { key: "mobile", label: "Телефон", Icon: Smartphone, color: "#bc895c" },
    { key: "tablet", label: "Планшет", Icon: Tablet, color: "#888985" },
  ];
  let offset = 0;
  return (
    <AdminLayout
      title="Аналитика"
      action={
        <ButtonLink href="/admin/advertising?tab=analytics" variant="secondary">
          Статистика рекламы
        </ButtonLink>
      }
    >
      <div className="workspace-stack">
        <div className="analytics-toolbar">
          <nav aria-label="Период аналитики">
            {[7, 30, 90].map((n) => (
              <ButtonLink
                key={n}
                variant="pill"
                href={`/admin/analytics?days=${n}`}
                aria-current={days === n ? "page" : undefined}
              >
                {n} дней
              </ButtonLink>
            ))}
          </nav>
          <span>По UTC · повторные открытия включены</span>
        </div>
        {!traffic.ready && (
          <p className="editor-alert" role="status">
            Статистика посещений недоступна. Проверьте подключение и миграции.
          </p>
        )}
        <WorkspaceMetrics
          items={[
            {
              label: "Открытия сайта",
              value: traffic.ready ? traffic.views : "—",
              detail: `За ${days} дней`,
            },
            {
              label: "Открытия статей",
              value: traffic.ready ? traffic.readingCount : "—",
            },
            {
              label: "Время чтения ≈",
              value: traffic.readingCount
                ? durationLabel(traffic.readingMs)
                : "—",
              detail: "Активное время на статье",
            },
            {
              label: "Время на странице ≈",
              value: traffic.views ? durationLabel(traffic.averageMs) : "—",
            },
          ]}
        />
        <WorkspacePanel
          title="Посещаемость"
          action={
            delta !== null ? (
              <span className={`analytics-trend ${delta < 0 ? "down" : ""}`}>
                {delta < 0 ? (
                  <ArrowDownRight size={16} />
                ) : (
                  <ArrowUpRight size={16} />
                )}{" "}
                {Math.abs(delta)}% к прошлому периоду
              </span>
            ) : (
              <span className="workspace-note">Нет предыдущего периода</span>
            )
          }
        >
          {traffic.series.length ? (
            <TrafficChart series={traffic.series} />
          ) : (
            <div className="workspace-empty">
              <Clock3 />
              <h3>Ожидаем первые посещения</h3>
            </div>
          )}
          {traffic.ready && !traffic.views && (
            <p className="workspace-note analytics-empty-note">
              За выбранный период открытий пока нет.
            </p>
          )}
        </WorkspacePanel>
        <div className="workspace-columns workspace-analytics">
          <WorkspacePanel title="Страницы">
            <div
              className="analytics-pages"
              role="region"
              aria-label="Посещения страниц"
              tabIndex={0}
            >
              <table>
                <thead>
                  <tr>
                    <th>Страница</th>
                    <th>Открытия</th>
                    <th>Время ≈</th>
                  </tr>
                </thead>
                <tbody>
                  {traffic.pages.map((p) => (
                    <tr key={p.path}>
                      <td>
                        <span>
                          {names.get(p.path) ||
                            knownPages[p.path] ||
                            p.path.replace("/category/", "")}
                        </span>
                        <WorkspaceBar
                          value={p.views}
                          maximum={traffic.pages[0].views}
                        />
                      </td>
                      <td>{p.views.toLocaleString("ru-RU")}</td>
                      <td>{durationLabel(p.activeMs)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!traffic.pages.length && (
                <p className="workspace-note p-5">Нет данных за этот период.</p>
              )}
            </div>
          </WorkspacePanel>
          <WorkspacePanel title="Устройства">
            <div className="analytics-devices">
              <svg
                viewBox="0 0 160 160"
                role="img"
                aria-label="Доля открытий по устройствам"
              >
                <circle
                  cx="80"
                  cy="80"
                  r="58"
                  fill="none"
                  stroke="#e8e1dc"
                  strokeWidth="16"
                />
                {deviceOrder.map((d) => {
                  const views =
                    traffic.devices.find((v) => v.device === d.key)?.views || 0;
                  const share = traffic.views ? views / traffic.views : 0;
                  const start = offset;
                  offset += share;
                  return (
                    <circle
                      key={d.key}
                      cx="80"
                      cy="80"
                      r="58"
                      pathLength="100"
                      fill="none"
                      stroke={d.color}
                      strokeWidth="16"
                      strokeDasharray={`${share * 100} ${100 - share * 100}`}
                      strokeDashoffset={-start * 100}
                      transform="rotate(-90 80 80)"
                    />
                  );
                })}
                <text
                  x="80"
                  y="80"
                  textAnchor="middle"
                  className="device-total"
                >
                  {traffic.views.toLocaleString("ru-RU")}
                </text>
                <text x="80" y="98" textAnchor="middle">
                  открытий
                </text>
              </svg>
              <ul>
                {deviceOrder.map(({ key, label, Icon, color }) => {
                  const views =
                    traffic.devices.find((d) => d.device === key)?.views || 0;
                  return (
                    <li key={key}>
                      <Icon size={17} style={{ color }} />
                      <span>{label}</span>
                      <strong>
                        {traffic.views
                          ? Math.round((views / traffic.views) * 100)
                          : 0}
                        %
                      </strong>
                      <small>{views}</small>
                    </li>
                  );
                })}
              </ul>
            </div>
          </WorkspacePanel>
        </div>
        <WorkspacePanel
          title="Самые читаемые статьи · за всё время"
          action={
            <TextLink href="/admin/articles?tab=statistics&sort=views">
              Все статьи
            </TextLink>
          }
        >
          <ol className="workspace-ranking">
            {ranked.map((a, i) => (
              <li key={a.id}>
                <span className="workspace-rank">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <TextLink href={`/admin/articles/${a.id}/edit`}>
                    {a.title}
                  </TextLink>
                  <WorkspaceBar value={a.views} maximum={ranked[0].views} />
                  <small>{a.category}</small>
                </div>
                <strong>{a.views.toLocaleString("ru-RU")}</strong>
              </li>
            ))}
          </ol>
          {!ranked.length && (
            <p className="workspace-note p-5">Нет просмотров статей.</p>
          )}
          <div className="workspace-panel-footer">
            Всего измерено: {stats.totalViews.toLocaleString("ru-RU")}{" "}
            просмотров
          </div>
        </WorkspacePanel>
        <details className="workspace-disclosure">
          <summary>Как считаются данные</summary>
          <p>
            Открытие — показ страницы в активной вкладке, включая повторные
            посещения. Это не число уникальных людей. Предпросмотры редактора и
            известные поисковые роботы исключены. Время приблизительное:
            учитывается активная вкладка, после минуты без действий отсчёт
            приостанавливается; максимум 30 минут на открытие. Ручные значения
            просмотров статей не влияют на аналитику.
          </p>
          <p>
            Графики собираются с момента подключения. Старые просмотры статей не
            распределяются по дням задним числом. Идентификаторы посетителей,
            IP-адреса и поисковые параметры не сохраняются.
          </p>
          <details>
            <summary>Таблица по дням</summary>
            <table className="analytics-data-table">
              <thead>
                <tr>
                  <th>Дата</th>
                  <th>Открытия</th>
                  <th>Предыдущий период</th>
                </tr>
              </thead>
              <tbody>
                {traffic.series.map((d) => (
                  <tr key={d.day}>
                    <td>{d.day}</td>
                    <td>{d.views}</td>
                    <td>{d.previous}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </details>
      </div>
    </AdminLayout>
  );
}
