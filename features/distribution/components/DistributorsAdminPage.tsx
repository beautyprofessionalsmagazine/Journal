import { UsersRound, MapPin, Map, BookOpen } from "lucide-react";
import { MapPreview } from "./MapPreview";

import { AdminLayout } from "@/features/admin";
import { AddDistributorButton } from "@/features/distribution/components/AddDistributorButton";
import { distributionPointIssueLabels } from "@/features/distribution/types/distribution";
import type { Distributor } from "@/features/distribution/server/distribution-queries";
import { getDistributorDirectory } from "@/features/distribution/server/distribution-queries";
import { SubscriptionStatusControls } from "@/features/subscriptions/components/SubscriptionStatusControls";
import {
  formatSubscriptionAddress,
  getSubscriptionDisplayName,
  organizationTypeLabels,
} from "@/features/subscriptions/types/subscription";
import {
  Button,
  ButtonLink,
  EmptyState,
  FormField,
  Pill,
  PillLink,
  TextLink,
} from "@/shared/components/ui";

import { WorkspaceMetrics } from "@/features/admin/components/Workspace";

export async function DistributorsAdminPage({
  query = "",
  visibility = "all",
}: {
  query?: string;
  visibility?: string;
}) {
  const { distributors: allDistributors, stats } =
    await getDistributorDirectory();
  const searched = allDistributors.filter((d) =>
    `${getSubscriptionDisplayName(d.subscription)} ${d.subscription.email} ${formatSubscriptionAddress(d.subscription)}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  const matches = searched.filter(
    (d) =>
      visibility === "all" ||
      (visibility === "published" ? !d.issue : Boolean(d.issue)),
  );
  const distributors = matches.slice(0, 100);
  const filterHref = (value: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (value !== "all") params.set("visibility", value);
    return `/admin/distributors?${params}`;
  };
  return (
    <AdminLayout
      count={stats.total}
      action={
        <>
          <MapPreview
            locations={allDistributors.flatMap((d) =>
              d.location ? [d.location] : [],
            )}
          />
          <AddDistributorButton />
        </>
      }
      description="Партнёры и адреса на карте распространения."
      statistics={
        <WorkspaceMetrics
          items={[
            {
              label: "Дистрибьюторы",
              icon: <UsersRound size={16} aria-hidden="true" />,
              value: stats.total,
            },
            {
              label: "На карте",
              icon: <MapPin size={16} aria-hidden="true" />,
              value: stats.onMap,
            },
            {
              label: "Штатов",
              icon: <Map size={16} aria-hidden="true" />,
              value: stats.states,
            },
            {
              label: "Экземпляров на выпуск",
              icon: <BookOpen size={16} aria-hidden="true" />,
              value: stats.copiesPerIssue,
            },
          ]}
        />
      }
      title="Дистрибьюторы"
    >
      <div className="workspace-stack workspace-collection">
        <section className="workspace-filter-panel">
          <form method="get" className="workspace-search">
            <input type="hidden" name="visibility" value={visibility} />
            <FormField id="distributor-search" label="Найти дистрибьютора">
              <input
                name="q"
                type="search"
                id="distributor-search"
                key={query}
                className="input-control"
                defaultValue={query}
                placeholder="Имя, почта или адрес"
              />
            </FormField>
            <Button type="submit" variant="secondary">
              Поиск
            </Button>
            {query && (
              <TextLink
                href={
                  visibility === "all"
                    ? "/admin/distributors"
                    : `/admin/distributors?visibility=${visibility}`
                }
              >
                Очистить поиск
              </TextLink>
            )}
          </form>
          <nav className="workspace-filters" aria-label="На карте">
            {[
              ["all", "Все партнёры", searched.length],
              [
                "published",
                "На карте",
                searched.filter((d) => !d.issue).length,
              ],
              [
                "unpublished",
                "Нужна проверка",
                searched.filter((d) => d.issue).length,
              ],
            ].map(([value, label, count]) => (
              <PillLink
                key={value}
                href={filterHref(String(value))}
                tone={
                  value === "published"
                    ? "success"
                    : value === "unpublished"
                      ? "warning"
                      : "neutral"
                }
                aria-current={visibility === value ? "page" : undefined}
              >
                {label} <span>{count}</span>
              </PillLink>
            ))}
          </nav>
        </section>
        <section className="workspace-panel">
          {matches.length > 100 && (
            <p className="workspace-note statistics-note">
              Показано 100 из {matches.length} адресов · уточните поиск
            </p>
          )}
          {distributors.length === 0 ? (
            <EmptyState
              kicker=""
              align="left"
              className="border-0"
              description={
                query || visibility !== "all"
                  ? "Сбросьте фильтры."
                  : "Добавьте дистрибьютора или обработайте заявки на печатные экземпляры."
              }
              size="compact"
              title={
                query || visibility !== "all"
                  ? "Дистрибьюторы не найдены"
                  : "Дистрибьюторов пока нет"
              }
              action={
                query || visibility !== "all" ? (
                  <ButtonLink href="/admin/distributors" variant="secondary">
                    Сбросить фильтры
                  </ButtonLink>
                ) : undefined
              }
            />
          ) : (
            <>
              <DistributorTable distributors={distributors} />
              <DistributorList distributors={distributors} />
            </>
          )}
        </section>
      </div>
    </AdminLayout>
  );
}

function DistributorTable({ distributors }: { distributors: Distributor[] }) {
  return (
    <div className="workspace-table-scroll hidden lg:block">
      <table className="w-full min-w-[1100px] border-collapse text-left">
        <thead className="workspace-table-head">
          <tr className="[font-family:var(--font-editorial-sans)] text-xs font-semibold">
            <th className="px-4 py-3">Дистрибьютор</th>
            <th className="px-4 py-3">Тип</th>
            <th className="px-4 py-3">Экземпляры</th>
            <th className="px-4 py-3">Точка на карте</th>
            <th className="px-4 py-3">На карте</th>
            <th className="px-4 py-3">Статус</th>
            <th className="px-4 py-3">Доставка</th>
          </tr>
        </thead>
        <tbody>
          {distributors.map(({ subscription, location, issue, stateName }) => (
            <tr
              className="border-b border-[var(--border-subtle)] align-top last:border-b-0"
              key={subscription.id}
            >
              <td className="px-4 py-4">
                <p className="workspace-record-name">
                  {getSubscriptionDisplayName(subscription)}
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {subscription.contactPerson ?? "—"}
                </p>
                <a
                  className="focus-ring link-transition mt-1 inline-block break-all py-1 text-xs text-[var(--text-muted)] underline decoration-black/20 underline-offset-4"
                  href={`mailto:${subscription.email}`}
                >
                  {subscription.email}
                </a>
              </td>
              <td className="px-4 py-4 text-sm">
                <span className="mt-2 block text-xs text-[var(--text-muted)]">
                  {subscription.organizationType
                    ? organizationTypeLabels[subscription.organizationType]
                    : "—"}
                </span>
              </td>
              <td className="px-4 py-4 text-lg font-medium">
                {subscription.copies ?? "—"}
              </td>
              <td className="px-4 py-4 text-sm text-black/70">
                <span className="block">
                  {subscription.addressLine1 ?? "—"}
                </span>
                {subscription.addressLine2 ? (
                  <span className="block">{subscription.addressLine2}</span>
                ) : null}
                <span className="block text-[var(--text-muted)]">
                  {[subscription.city, subscription.state, subscription.zipCode]
                    .filter(Boolean)
                    .join(", ")}
                </span>
                {stateName ? (
                  <span className="block text-xs text-[var(--text-muted)]">
                    {stateName}
                  </span>
                ) : null}
              </td>
              <td className="px-4 py-4">
                <MapPointBadge issue={issue} />
                {location ? (
                  <MapPreview
                    locations={[location]}
                    focusId={location.id}
                    icon
                  />
                ) : null}
              </td>
              <td className="px-4 py-4">
                <SubscriptionStatusControls
                  only="status"
                  deliveryStatus={subscription.deliveryStatus}
                  id={subscription.id}
                  status={subscription.status}
                />
              </td>
              <td className="px-4 py-4">
                <SubscriptionStatusControls
                  only="delivery"
                  deliveryStatus={subscription.deliveryStatus}
                  id={subscription.id}
                  status={subscription.status}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DistributorList({ distributors }: { distributors: Distributor[] }) {
  return (
    <div className="workspace-mobile-records lg:hidden">
      {distributors.map(({ subscription, location, issue }) => (
        <article className="py-6" key={subscription.id}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill dot={false}>
              {subscription.organizationType
                ? organizationTypeLabels[subscription.organizationType]
                : "Организация"}
            </Pill>
            {subscription.copies ? (
              <span className="text-xs text-[var(--text-muted)]">
                {subscription.copies} экз.
              </span>
            ) : null}
          </div>
          <h3 className="mt-3 [overflow-wrap:anywhere] text-lg font-medium leading-[1.02]">
            {getSubscriptionDisplayName(subscription)}
          </h3>
          <a
            className="focus-ring link-transition mt-1 inline-block break-all py-1 text-xs text-[var(--text-muted)] underline decoration-black/20 underline-offset-4"
            href={`mailto:${subscription.email}`}
          >
            {subscription.email}
          </a>
          <dl className="mt-4 grid gap-3 border-y border-[var(--border-subtle)] py-4 text-xs sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="font-semibold text-[var(--text-muted)]">
                Точка на карте
              </dt>
              <dd className="mt-1 text-black/70">
                {formatSubscriptionAddress(subscription) || "—"}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--text-muted)]">
                На карте
              </dt>
              <dd className="mt-2">
                <MapPointBadge issue={issue} />
              </dd>
            </div>
            {location ? (
              <div className="self-end">
                <dt className="sr-only">Точка на карте</dt>
                <dd>
                  <MapPreview
                    locations={[location]}
                    focusId={location.id}
                    icon
                  />
                </dd>
              </div>
            ) : null}
          </dl>
          <div className="mt-4">
            <SubscriptionStatusControls
              deliveryStatus={subscription.deliveryStatus}
              id={subscription.id}
              layout="row"
              status={subscription.status}
            />
          </div>
        </article>
      ))}
    </div>
  );
}

function MapPointBadge({ issue }: { issue: Distributor["issue"] }) {
  return (
    <Pill tone={issue ? "warning" : "success"}>
      {issue ? distributionPointIssueLabels[issue] : "Опубликовано"}
    </Pill>
  );
}
