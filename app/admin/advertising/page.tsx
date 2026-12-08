import { AdvertisingStatistics } from "@/features/advertising/components/AdvertisingStatistics";
import {
  Megaphone,
  Images,
  PanelsTopLeft,
  CalendarDays,
  ChartNoAxesCombined,
} from "lucide-react";
import { ArticleDraftTray } from "@/features/articles/components/ArticleDraftTray";
import Link from "next/link";
import { localMediaDirectory } from "@/shared/server/media-storage";
import {
  statusLabels,
  campaignStatusTone,
} from "@/features/advertising/lib/labels";
import { AdminLayout } from "@/features/admin";
import { readAdInventory } from "@/features/advertising/server/queries";
import { readAdSlots } from "@/features/advertising/server/dashboard";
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
                {(() => {
                  const Icon = {
                    campaigns: Megaphone,
                    assets: Images,
                    placements: PanelsTopLeft,
                    calendar: CalendarDays,
                    analytics: ChartNoAxesCombined,
                  }[key];
                  return <Icon size={16} aria-hidden="true" />;
                })()}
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
            <AdvertisingStatistics
              days={days}
              baseHref={advertisingUrl(params, { days: undefined })}
            />
          )}
        </div>
      )}
    </AdminLayout>
  );
}
