import { Megaphone, Images, PanelsTopLeft, CalendarDays, ChartNoAxesCombined } from "lucide-react";
import { ArticleDraftTray } from "@/features/articles/components/ArticleDraftTray";
import Link from "next/link";
import { localMediaDirectory } from "@/shared/server/media-storage";
import {
  statusLabels,
  campaignStatusTone,
} from "@/features/advertising/lib/labels";
import { AdminLayout } from "@/features/admin";
import { readAdInventory } from "@/features/advertising/server/queries";
import {
  readAdMeasurement,
  readAdSlots,
} from "@/features/advertising/server/dashboard";
import { effectiveStatus } from "@/features/advertising/lib/model";
import {
  AD_STATUSES,
  AD_TABS,
  advertisingUrl,
  campaignDisplay,
  editorUrl,
  filterCampaigns,
  utcLabel,
  type AdParams,
} from "@/features/advertising/lib/dashboard";
import {
  CampaignTable,
  CampaignStatus,
} from "@/features/advertising/components/CampaignTable";
import { AdvertisingFilters } from "@/features/advertising/components/AdvertisingFilters";
import { AssetPreview } from "@/features/advertising/components/AssetPreview";
import { AssetLibrary } from "@/features/advertising/components/AssetLibrary";
import { ButtonLink, TextLink, PillLink } from "@/shared/components/ui";
export const dynamic = "force-dynamic";
export default async function AdvertisingPage({
  searchParams,
}: {
  searchParams: Promise<AdParams>;
}) {
  const params = await searchParams;
  const inventory = await readAdInventory();
  const now = new Date();
  const tab = AD_TABS.some(([key]) => key === params.tab)
    ? params.tab!
    : "campaigns";
  const days = [7, 30, 90].includes(Number(params.days))
    ? Number(params.days)
    : 30;
  const since = new Date(now.getTime() - days * 86400000);
  const slots = inventory.ready
    ? await readAdSlots(inventory.campaigns, now)
    : [];
  const all = filterCampaigns(inventory.campaigns, params, now);
  const pages = Math.max(1, Math.ceil(all.length / 6));
  const requestedPage = Number(params.page);
  const page = Number.isFinite(requestedPage)
    ? Math.max(1, Math.min(pages, Math.floor(requestedPage) || 1))
    : 1;
  const campaigns = all.slice((page - 1) * 6, page * 6);
  const returnTo = advertisingUrl(params);
  const upcoming = inventory.campaigns
    .filter((c) => effectiveStatus(c, now) === "scheduled")
    .sort((a, b) => Date.parse(a.data.startsAt) - Date.parse(b.data.startsAt));
  const measurement =
    tab === "analytics" && inventory.ready
      ? await readAdMeasurement(since, now)
      : { ready: true, rows: [] };
  const total = (event: string) =>
    measurement.rows
      .filter((r) => r.event === event)
      .reduce((sum, r) => sum + r.total, 0);
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(params.date || "") &&
    Number.isFinite(Date.parse(`${params.date}T00:00:00Z`))
      ? params.date!
      : now.toISOString().slice(0, 10);
  const calendarStart = Date.parse(`${date}T00:00:00Z`),
    calendarEnd = calendarStart + 14 * 86400000;
  const calendar = all.filter(
    (c) =>
      Date.parse(campaignDisplay(c).startsAt) < calendarEnd &&
      (!campaignDisplay(c).endsAt ||
        Date.parse(campaignDisplay(c).endsAt!) > calendarStart),
  );
  function statusFilters() {
    return (
      <nav className="ad-status-filters" aria-label="Статус кампании">
        {["", ...AD_STATUSES].map((status) => (
          <PillLink
            key={status}
            tone={campaignStatusTone(status)}
            size="sm"
            aria-current={(params.status || "") === status ? "page" : undefined}
            href={advertisingUrl(params, { status, page: undefined })}
          >
            {status ? statusLabels[status] : "Все"}{" "}
            <span>
              {
                inventory.campaigns.filter(
                  (c) => !status || effectiveStatus(c, now) === status,
                ).length
              }
            </span>
          </PillLink>
        ))}
      </nav>
    );
  }
  return (
    <AdminLayout
      locale="ru"
      title="Реклама"
      context={
        inventory.ready ? (
          <nav className="ad-subnav" aria-label="Разделы рекламы">
            {AD_TABS.map(([key, label]) => (
              <Link
                key={key}
                href={advertisingUrl(params, { tab: key, page: undefined })}
                aria-current={tab === key ? "page" : undefined}
              >
                {(() => { const Icon = { campaigns: Megaphone, assets: Images, placements: PanelsTopLeft, calendar: CalendarDays, analytics: ChartNoAxesCombined }[key]; return <Icon size={16} aria-hidden="true" />; })()}
                {label}
              </Link>
            ))}
          </nav>
        ) : undefined
      }
      action={
        inventory.ready ? (
          <div className="article-heading-actions ad-heading-trays">
            {tab === "campaigns" &&
              [
                {
                  label: "Недавно редактировали",
                  recentLabel: "Последние изменения",
                  items: [...inventory.campaigns].sort(
                    (a, b) =>
                      new Date(b.updatedAt).getTime() -
                      new Date(a.updatedAt).getTime(),
                  ),
                  allHref: advertisingUrl({}),
                },
                {
                  label: "Скоро",
                  recentLabel: "Ближайшие запуски",
                  items: upcoming,
                  allHref: advertisingUrl({
                    tab: "calendar",
                    status: "scheduled",
                  }),
                },
              ].map((group) => (
                <ArticleDraftTray
                  key={group.label}
                  label={group.label}
                  recentLabel={group.recentLabel}
                  resumeLabel={
                    group.label === "Скоро"
                      ? "Ближайший запуск"
                      : "Продолжить работу"
                  }
                  allHref={group.allHref}
                  count={group.items.length}
                  drafts={group.items.slice(0, 4).map((c) => ({
                    id: c.id,
                    title: (c.draft || c.data).name,
                    href: editorUrl(c.id, returnTo),
                    date: `${utcLabel(group.label === "Скоро" ? c.data.startsAt : new Date(c.updatedAt).toISOString())} UTC`,
                    cover: (
                      <AssetPreview
                        asset={inventory.assets.find(
                          (a) => a.id === (c.draft || c.data).desktopAssetId,
                        )}
                        compact
                      />
                    ),
                  }))}
                />
              ))}
            <ButtonLink href={editorUrl("new", returnTo)}>
              Создать кампанию
            </ButtonLink>
          </div>
        ) : undefined
      }
    >
      {!inventory.ready ? (
        <p className="editor-alert" role="alert">
          Хранилище кампаний недоступно. Попросите администратора проверить
          миграции. Редакционные страницы работают без рекламы.
        </p>
      ) : (
        <div className="advertising-workspace">
          {localMediaDirectory() && (
            <p className="ad-dev-notice">
              Среда разработки · тестовые материалы отмечены DEV / ТЕСТ
            </p>
          )}

          {tab === "campaigns" && (
            <>
              <section className="ad-panel ad-campaigns">
                {statusFilters()}
                <AdvertisingFilters key={returnTo} params={params} />
                <CampaignTable
                  campaigns={campaigns}
                  assets={inventory.assets}
                  slots={slots}
                  now={now.toISOString()}
                  returnTo={returnTo}
                />
                <footer className="ad-pagination">
                  <p>
                    {all.length} кампаний · страница {page} из {pages}
                  </p>
                  <nav aria-label="Страницы кампаний">
                    {page > 1 && (
                      <ButtonLink
                        variant="tertiary"
                        size="sm"
                        href={advertisingUrl(params, {
                          page: String(page - 1),
                        })}
                      >
                        Назад
                      </ButtonLink>
                    )}
                    {page < pages && (
                      <ButtonLink
                        variant="tertiary"
                        size="sm"
                        href={advertisingUrl(params, {
                          page: String(page + 1),
                        })}
                      >
                        Далее
                      </ButtonLink>
                    )}
                  </nav>
                </footer>
              </section>
            </>
          )}
          {tab === "assets" && (
            <AssetLibrary
              key={returnTo}
              assets={inventory.assets}
              campaigns={inventory.campaigns}
              query={params.assetq || ""}
              returnTo={returnTo}
            />
          )}
          {tab === "placements" && (
            <div className="ad-pages-grid">
              {(["home", "category", "article"] as const).map((target) => {
                const relevant = inventory.campaigns
                  .filter(
                    (c) =>
                      campaignDisplay(c).pages.includes(target) &&
                      !["archived", "ended"].includes(effectiveStatus(c, now)),
                  )
                  .sort(
                    (a, b) =>
                      campaignDisplay(b).priority - campaignDisplay(a).priority,
                  );
                return (
                  <section className="ad-panel" key={target}>
                    <header className="ad-section-heading">
                      <h2>
                        {
                          {
                            home: "Главная",
                            category: "Категории",
                            article: "Статьи",
                          }[target]
                        }
                      </h2>
                      <strong>
                        {
                          relevant.filter(
                            (c) => effectiveStatus(c, now) === "live",
                          ).length
                        }{" "}
                        в эфире
                      </strong>
                    </header>
                    <div className="ad-page-diagram" aria-hidden="true">
                      <i />
                      <b />
                      <span />
                      <span />
                      <em />
                    </div>
                    {relevant.length ? (
                      <div className="ad-page-campaigns">
                        {relevant.map((c) => (
                          <div key={c.id}>
                            <AssetPreview
                              compact
                              asset={inventory.assets.find(
                                (a) =>
                                  a.id === campaignDisplay(c).desktopAssetId,
                              )}
                            />
                            <TextLink href={editorUrl(c.id, returnTo)}>
                              {(c.draft || c.data).name}
                            </TextLink>
                            <CampaignStatus status={effectiveStatus(c, now)} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="ad-note">Нет кампаний</p>
                    )}
                  </section>
                );
              })}
            </div>
          )}
          {tab === "calendar" && (
            <section className="ad-panel">
              <header className="ad-section-heading">
                <h2>Календарь размещений</h2>
                <span>14 дней · UTC</span>
              </header>
              <AdvertisingFilters key={returnTo} params={params} />
              {statusFilters()}
              <nav className="ad-calendar-nav" aria-label="Период календаря">
                <ButtonLink
                  variant="tertiary"
                  size="sm"
                  href={advertisingUrl(params, {
                    date: new Date(calendarStart - 14 * 86400000)
                      .toISOString()
                      .slice(0, 10),
                  })}
                >
                  Предыдущие 14 дней
                </ButtonLink>
                <strong>
                  {date} —{" "}
                  {new Date(calendarEnd - 1).toISOString().slice(0, 10)}
                </strong>
                <ButtonLink
                  variant="tertiary"
                  size="sm"
                  href={advertisingUrl(params, { date: undefined })}
                >
                  Сегодня
                </ButtonLink>
                <ButtonLink
                  variant="tertiary"
                  size="sm"
                  href={advertisingUrl(params, {
                    date: new Date(calendarEnd).toISOString().slice(0, 10),
                  })}
                >
                  Следующие 14 дней
                </ButtonLink>
              </nav>

              <div
                className="ad-calendar-scroll"
                role="region"
                aria-label="График кампаний"
                tabIndex={0}
              >
                <div className="ad-calendar-grid">
                  <div className="ad-calendar-label">Кампания</div>
                  {Array.from({ length: 14 }, (_, i) => (
                    <div className="ad-calendar-day" key={i}>
                      {new Intl.DateTimeFormat("ru-RU", {
                        month: "short",
                        day: "numeric",
                        timeZone: "UTC",
                      }).format(new Date(calendarStart + i * 86400000))}
                    </div>
                  ))}
                  {calendar.map((c) => {
                    const d = campaignDisplay(c),
                      left = Math.max(
                        0,
                        (Date.parse(d.startsAt) - calendarStart) / 86400000,
                      ),
                      right = Math.min(
                        14,
                        d.endsAt
                          ? (Date.parse(d.endsAt) - calendarStart) / 86400000
                          : 14,
                      );
                    return (
                      <div className="ad-calendar-row" key={c.id}>
                        <div className="ad-calendar-label">
                          <TextLink href={editorUrl(c.id, returnTo)}>
                            {(c.draft || c.data).name}
                          </TextLink>
                          <CampaignStatus status={effectiveStatus(c, now)} />
                          <small>
                            {utcLabel(d.startsAt)} —{" "}
                            {d.endsAt ? utcLabel(d.endsAt) : "Без окончания"}
                          </small>
                        </div>
                        <div className="ad-calendar-track">
                          <Link
                            href={editorUrl(c.id, returnTo)}
                            className={`ad-calendar-event ${effectiveStatus(c, now) === "live" ? "is-live" : ""}`}
                            style={{
                              left: `${(left / 14) * 100}%`,
                              width: `${Math.max(0.5, ((right - left) / 14) * 100)}%`,
                            }}
                            aria-label={`Изменить: ${(c.draft || c.data).name}, ${utcLabel(d.startsAt)} UTC`}
                          >
                            {(c.draft || c.data).name}
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {!calendar.length && (
                <div className="ad-empty">
                  <h3>Нет кампаний в этом периоде</h3>
                  <p>Измените период или фильтры либо создайте черновик.</p>
                </div>
              )}
            </section>
          )}
          {tab === "analytics" && (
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
                      href={advertisingUrl(params, { days: String(n) })}
                    >
                      {n} дней
                    </ButtonLink>
                  ))}
                </nav>
              </header>
              <p className="ad-note">
                {since.toISOString().slice(0, 10)} —{" "}
                {now.toISOString().slice(0, 10)} UTC · все кампании
              </p>
              {!measurement.ready ? (
                <p className="editor-alert" role="alert">
                  Статистика недоступна. Обновите страницу. Редактирование
                  кампаний доступно.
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
                  Доставка: загруженный блок появился в видимой вкладке. Видимый
                  показ: не менее 50% блока непрерывно видны одну секунду (две
                  для видео). Доля кликов рассчитывается от доставок. События
                  дедуплицируются по просмотру страницы, материалу и месту. Это
                  приблизительная внутренняя статистика, а не сертифицированные
                  оплачиваемые показы. Межсайтовые идентификаторы и пиксели
                  рекламодателей не используются.
                </p>
              </details>
            </section>
          )}
        </div>
      )}
    </AdminLayout>
  );
}
