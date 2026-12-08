import { readAdInventory } from "@/features/advertising/server/queries";
import { effectiveStatus } from "@/features/advertising/lib/model";
import { statusLabels } from "@/features/advertising/lib/labels";
import { notFound } from "next/navigation";
import {
  UsersRound,
  Monitor,
  BookOpen,
  Clock3,
  CircleCheck,
  CircleX,
  MapPin,
  Map as MapIcon,
  Files,
} from "lucide-react";
import { AdminLayout } from "./AdminLayout";
import { AnalyticsNav, analyticsSections } from "./AnalyticsNav";
import { WorkspaceMetrics, WorkspacePanel, WorkspaceBar } from "./Workspace";
import { ArticleStatistics } from "@/features/articles/components/ArticleStatistics";
import { AdvertisingStatistics } from "@/features/advertising/components/AdvertisingStatistics";
import { getGroupedSubscriptions } from "@/features/subscriptions/server/subscription-queries";
import { getDistributorDirectory } from "@/features/distribution/server/distribution-queries";
import { distributionPointIssueLabels } from "@/features/distribution/types/distribution";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import { ButtonLink } from "@/shared/components/ui";

export async function AnalyticsSectionPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ days?: string }>;
}) {
  const [{ section }, query] = await Promise.all([params, searchParams]);
  const definition = analyticsSections.find(
    ([key]) => key === section && key !== "traffic",
  );
  if (!definition) notFound();
  const days = [7, 30, 90].includes(Number(query.days))
    ? Number(query.days)
    : 30;
  const href = {
    articles: "/admin/articles?tab=statistics",
    advertising: "/admin/advertising?tab=analytics",
    subscriptions: "/admin/subscriptions",
    distribution: "/admin/distributors",
    editions: "/admin/lookbook",
  }[
    section as
      "articles" | "advertising" | "subscriptions" | "distribution" | "editions"
  ];
  return (
    <AdminLayout
      title={`Аналитика · ${definition[1]}`}
      context={<AnalyticsNav active={definition[0]} days={days} />}
      action={
        <ButtonLink variant="secondary" href={href}>
          Открыть раздел
        </ButtonLink>
      }
    >
      <div className="workspace-stack">
        {section !== "advertising" && (
          <p className="workspace-note">
            {section === "articles"
              ? "Накопленные просмотры за всё время и текущее состояние статей."
              : "Текущие данные · без фильтра по периоду"}
          </p>
        )}
        {section === "articles" && <ArticleStatistics />}
        {section === "advertising" && <AdvertisingAnalytics days={days} />}
        {section === "subscriptions" && <SubscriptionStatistics />}
        {section === "distribution" && <DistributionStatistics />}
        {section === "editions" && <EditionStatistics />}
      </div>
    </AdminLayout>
  );
}

async function SubscriptionStatistics() {
  const { stats, digital, physical } = await getGroupedSubscriptions();
  return (
    <>
      <WorkspaceMetrics
        items={[
          {
            label: "Подписки",
            value: stats.total,
            icon: <UsersRound size={16} aria-hidden="true" />,
          },
          {
            label: "Цифровые",
            value: stats.digital,
            icon: <Monitor size={16} aria-hidden="true" />,
          },
          {
            label: "Печатные",
            value: stats.physical,
            icon: <BookOpen size={16} aria-hidden="true" />,
          },
          {
            label: "Ожидает решения",
            value: stats.pending,
            icon: <Clock3 size={16} aria-hidden="true" />,
          },
          {
            label: "Активен",
            value: stats.active,
            icon: <CircleCheck size={16} aria-hidden="true" />,
          },
          {
            label: "Отменено",
            value: stats.canceled,
            icon: <CircleX size={16} aria-hidden="true" />,
          },
          {
            label: "Экземпляров на выпуск",
            value: stats.copiesPerIssue,
            icon: <Files size={16} aria-hidden="true" />,
          },
        ]}
      />
      <WorkspacePanel title="Статусы по каналам">
        <div
          className="workspace-table-scroll"
          role="region"
          aria-label="Подписки по каналам"
          tabIndex={0}
        >
          <table className="analytics-data-table">
            <thead>
              <tr>
                <th>Канал</th>
                <th>Всего</th>
                <th>Ожидает решения</th>
                <th>Активен</th>
                <th>Отменено</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Цифровые", digital],
                ["Печатные", physical],
              ].map(([label, rows]) => {
                const items = rows as typeof digital;
                return (
                  <tr key={String(label)}>
                    <th scope="row">{String(label)}</th>
                    <td>{items.length}</td>
                    {["pending", "active", "canceled"].map((status) => (
                      <td key={status}>
                        {items.filter((item) => item.status === status).length}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </WorkspacePanel>
    </>
  );
}

async function DistributionStatistics() {
  const { stats, distributors } = await getDistributorDirectory();
  const states = new Map<
    string,
    { total: number; onMap: number; copies: number }
  >();
  const issues = new Map<string, number>();
  for (const distributor of distributors) {
    const name = distributor.stateName || "Штат не указан";
    const row = states.get(name) || { total: 0, onMap: 0, copies: 0 };
    row.total++;
    if (distributor.location) {
      row.onMap++;
      row.copies += distributor.subscription.copies ?? 0;
    }
    states.set(name, row);
    if (distributor.issue) {
      const reason = distributionPointIssueLabels[distributor.issue];
      issues.set(reason, (issues.get(reason) || 0) + 1);
    }
  }
  return (
    <>
      <WorkspaceMetrics
        items={[
          {
            label: "Дистрибьюторы",
            value: stats.total,
            icon: <UsersRound size={16} aria-hidden="true" />,
          },
          {
            label: "На карте",
            value: stats.onMap,
            icon: <MapPin size={16} aria-hidden="true" />,
          },
          {
            label: "Штатов",
            value: stats.states,
            icon: <MapIcon size={16} aria-hidden="true" />,
          },
          {
            label: "Экземпляров на выпуск",
            value: stats.copiesPerIssue,
            icon: <BookOpen size={16} aria-hidden="true" />,
          },
        ]}
      />
      <WorkspacePanel title="Распространение по штатам">
        <div
          className="workspace-table-scroll"
          role="region"
          aria-label="Распространение по штатам"
          tabIndex={0}
        >
          <table className="analytics-data-table">
            <thead>
              <tr>
                <th>Штат</th>
                <th>Партнёры</th>
                <th>На карте</th>
                <th>Экземпляры</th>
              </tr>
            </thead>
            <tbody>
              {[...states]
                .sort((a, b) => b[1].onMap - a[1].onMap)
                .map(([name, row]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    <td>{row.total}</td>
                    <td>{row.onMap}</td>
                    <td>{row.copies}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        {!states.size && (
          <p className="statistics-note">Дистрибьюторов пока нет.</p>
        )}
      </WorkspacePanel>
      <WorkspacePanel title="Не опубликованы на карте">
        {issues.size ? (
          <dl className="analytics-reason-list">
            {[...issues].map(([reason, count]) => (
              <div key={reason}>
                <dt>{reason}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="statistics-note">Нет адресов, требующих исправления.</p>
        )}
      </WorkspacePanel>
    </>
  );
}

async function EditionStatistics() {
  const archive = await getLookbookArchive();
  if (archive.status !== "ready")
    return (
      <p className="editor-alert" role="alert">
        Архив недоступен. Обновите страницу.
      </p>
    );
  const years = new Map<number, number>();
  for (const issue of archive.lookbooks)
    years.set(issue.issueYear, (years.get(issue.issueYear) || 0) + 1);
  return (
    <>
      <WorkspaceMetrics
        items={[
          {
            label: "Выпуски",
            value: archive.lookbooks.length,
            icon: <BookOpen size={16} aria-hidden="true" />,
          },
        ]}
      />
      <WorkspacePanel title="Выпуски по годам">
        <dl className="analytics-reason-list">
          {[...years]
            .sort((a, b) => b[0] - a[0])
            .map(([year, count]) => (
              <div key={year}>
                <dt>
                  {year}
                  <WorkspaceBar
                    value={count}
                    maximum={Math.max(...years.values())}
                  />
                </dt>
                <dd>{count}</dd>
              </div>
            ))}
        </dl>
        {!years.size && (
          <p className="statistics-note">Выпуски пока не загружены.</p>
        )}
      </WorkspacePanel>
      <WorkspacePanel title="Архив">
        <div
          className="workspace-table-scroll"
          role="region"
          aria-label="Данные выпусков"
          tabIndex={0}
        >
          <table className="analytics-data-table">
            <thead>
              <tr>
                <th>Выпуск</th>
                <th>Дата выпуска</th>
                <th>Страницы</th>
                <th>PDF · МБ</th>
              </tr>
            </thead>
            <tbody>
              {archive.lookbooks.map((issue) => (
                <tr key={issue.id}>
                  <th scope="row">
                    {issue.title || getLookbookIssueLabel(issue)}
                  </th>
                  <td>
                    {issue.issuedOn ||
                      `${issue.issueYear}-${String(issue.issueMonth).padStart(2, "0")}`}
                  </td>
                  <td>{issue.pageCount ?? "—"}</td>
                  <td>{(issue.fileSize / 1024 / 1024).toFixed(1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </WorkspacePanel>
    </>
  );
}

async function AdvertisingAnalytics({ days }: { days: number }) {
  const inventory = await readAdInventory();
  if (!inventory.ready)
    return (
      <p className="editor-alert" role="alert">
        Рекламные данные недоступны. Обновите страницу.
      </p>
    );
  const now = new Date();
  return (
    <>
      <WorkspacePanel title="Кампании сейчас">
        <WorkspaceMetrics
          items={[
            { label: "Все кампании", value: inventory.campaigns.length },
            ...(
              [
                "draft",
                "scheduled",
                "live",
                "paused",
                "ended",
                "archived",
              ] as const
            ).map((status) => ({
              label: statusLabels[status],
              value: inventory.campaigns.filter(
                (campaign) => effectiveStatus(campaign, now) === status,
              ).length,
            })),
            { label: "Материалы", value: inventory.assets.length },
          ]}
        />
      </WorkspacePanel>
      <AdvertisingStatistics
        days={days}
        baseHref="/admin/analytics/advertising"
      />
    </>
  );
}
