import { AudienceNav } from "@/features/admin/components/AudienceNav";
import { pendingNotifications } from "../server/notification-outcomes";
import { Mail, MapPin, Package } from "lucide-react";

import { AdminLayout } from "@/features/admin";
import { SubscriptionStatusControls } from "@/features/subscriptions/components/SubscriptionStatusControls";
import { isResendConfigured } from "@/features/subscriptions/server/subscription-email";
import { getGroupedSubscriptions } from "@/features/subscriptions/server/subscription-queries";
import {
  formatSubscriptionAddress,
  getSubscriptionDisplayName,
  organizationTypeLabels,
  subscriptionStatusLabels,
  subscriptionTypeLabels,
  subscriptionTypeShortLabels,
  type Subscription,
} from "@/features/subscriptions/types/subscription";
import { getUsStateName } from "@/shared/config/us-states";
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

export async function SubscriptionAdminPage({
  query = "",
  status = "all",
  channel = "physical",
}: {
  query?: string;
  status?: string;
  channel?: string;
}) {
  const { digital, physical, stats } = await getGroupedSubscriptions();
  const notifications = await pendingNotifications();
  const emailReady = isResendConfigured();

  const all = [...digital, ...physical];
  const matches = (s: Subscription) =>
    `${getSubscriptionDisplayName(s)} ${s.email} ${formatSubscriptionAddress(s)}`
      .toLowerCase()
      .includes(query.toLowerCase());
  const scoped = all.filter(matches);
  const filtered = (items: Subscription[]) =>
    items.filter(
      (s) => matches(s) && (status === "all" || s.status === status),
    );
  const shownDigital = filtered(digital);
  const shownPhysical = filtered(physical);
  const filterHref = (
    nextStatus: string,
    nextChannel = channel,
    nextQuery = query,
  ) => {
    const params = new URLSearchParams();
    if (nextQuery) params.set("q", nextQuery);
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextChannel !== "all") params.set("channel", nextChannel);
    return `/admin/subscriptions?${params}`;
  };
  return (
    <AdminLayout context={<AudienceNav active="subscriptions"/>}
      action={
        <ButtonLink href="/admin/distributors" size="lg" variant="secondary">
          <MapPin aria-hidden="true" size={15} />
          Дистрибьюторы
        </ButtonLink>
      }
      description="Заявки и доставка."
      title="Подписки"
    >
      <div className="workspace-stack workspace-collection">
        <WorkspaceMetrics
          items={[
            { label: "Подписки", value: stats.total },
            { label: "Ожидает решения", value: stats.pending },
            { label: "Активен", value: stats.active },
            { label: "Экземпляров на выпуск", value: stats.copiesPerIssue },
          ]}
        />
        <div className="workspace-panel workspace-filter-panel">
          <nav className="workspace-tabs" aria-label="Канал подписки">
            {[
              ["digital", "Цифровые", digital.length],
              ["physical", "Печатные", physical.length],
            ].map(([value, label, count]) => (
              <TextLink
                key={value}
                href={filterHref(status, String(value))}
                aria-current={channel === value ? "page" : undefined}
              >
                {label} <span>{count}</span>
              </TextLink>
            ))}
          </nav>
          <form method="get" className="workspace-search">
            <input type="hidden" name="status" value={status} />
            <input type="hidden" name="channel" value={channel} />
            <FormField id="subscription-search" label="Найти подписчика">
              <input
                className="input-control"
                id="subscription-search"
                key={query}
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Имя, почта или адрес"
              />
            </FormField>
            <Button type="submit" variant="secondary">
              Поиск
            </Button>
            {query && (
              <TextLink href={filterHref(status, channel, "")}>
                Очистить поиск
              </TextLink>
            )}
          </form>
          <nav className="workspace-filters" aria-label="Статус подписки">
            {(["all", "pending", "active", "canceled"] as const).map(
              (value) => (
                <PillLink
                  key={value}
                  href={filterHref(value)}
                  tone={
                    value === "active"
                      ? "success"
                      : value === "pending"
                        ? "warning"
                        : "neutral"
                  }
                  aria-current={status === value ? "page" : undefined}
                >
                  {value === "all" ? "Все" : subscriptionStatusLabels[value]}{" "}
                  <span>
                    {
                      scoped.filter(
                        (s) =>
                          (channel === "all" ||
                            (channel === "digital"
                              ? s.type === "individual"
                              : s.type !== "individual")) &&
                          (value === "all" || s.status === value),
                      ).length
                    }
                  </span>
                </PillLink>
              ),
            )}
          </nav>
        </div>
        {channel === "digital" && <section className="digital-connection"><Mail size={32}/><div><h2>Рассылка не подключена</h2><p>0 подписчиков в рассылке · подключение запланировано</p></div><Button disabled variant="secondary">Создать рассылку</Button></section>}
        <details
          className="workspace-disclosure"
          open={!notifications.ready || notifications.rows.length > 0}
        >
          <summary>
            Уведомления{" "}
            <Pill
              tone={
                !notifications.ready || notifications.rows.length || !emailReady
                  ? "warning"
                  : "neutral"
              }
            >
              {!notifications.ready
                ? "Недоступно"
                : notifications.rows.length
                  ? `${notifications.rows.length} pending`
                  : !emailReady
                    ? "Почта недоступна"
                    : "Нет ожидающих уведомлений"}
            </Pill>
          </summary>
          {!emailReady && (
            <p>
              Рассылка не подключена. С заявителями можно связаться вручную.
            </p>
          )}
          {!notifications.ready ? (
            <p>
              История доставки недоступна. Перед повторной отправкой проверьте результат у провайдера.
            </p>
          ) : (
            !notifications.rows.length && (
              <p>
                Нет ожидающих уведомлений. Для старых заявок история доставки отсутствует.
              </p>
            )
          )}
          {notifications.rows.map((row) => {
            const subscription = all.find((s) => s.id === row.subscriptionId);
            return (
              <p key={row.id}>
                {row.kind} · {row.status} ·{" "}
                {subscription ? (
                  <TextLink href={`mailto:${subscription.email}`}>
                    Контакт {getSubscriptionDisplayName(subscription)}
                  </TextLink>
                ) : (
                  "Проверить заявку"
                )}
              </p>
            );
          })}
          <p>
            Перед повторной отправкой проверьте историю доставки.
          </p>
        </details>
        {channel !== "physical" && (
          <SubscriptionGroup
            count={shownDigital.length}
            description="Заявки на цифровую подписку"
            icon={<Mail aria-hidden="true" size={16} />}
            title="Цифровые подписки"
          >
            {shownDigital.length === 0 ? (
              <EmptyState
                align="left"
                className="border-x-0 border-b-0"
                description={
                  query || status !== "all"
                    ? "Сбросьте фильтры."
                    : "Электронная подписка пока не подключена. Ранее поступившие заявки сохранены."
                }
                action={
                  query || status !== "all" ? (
                    <ButtonLink
                      href={filterHref("all", channel, "")}
                      variant="secondary"
                    >
                      Сбросить фильтры
                    </ButtonLink>
                  ) : undefined
                }
                kicker=""
                size="compact"
                title={
                  query || status !== "all"
                    ? "Подписки не найдены"
                    : "Цифровых подписок пока нет"
                }
              />
            ) : (
              <>
                <DigitalTable subscriptions={shownDigital} />
                <MobileList subscriptions={shownDigital} />
              </>
            )}
          </SubscriptionGroup>
        )}

        {channel !== "digital" && (
          <SubscriptionGroup
            count={shownPhysical.length}
            description="Печатные экземпляры"
            icon={<Package aria-hidden="true" size={16} />}
            title="Печатные подписки"
          >
            {shownPhysical.length === 0 ? (
              <EmptyState
                align="left"
                className="border-x-0 border-b-0"
                description={
                  query || status !== "all"
                    ? "Сбросьте фильтры."
                    : "Здесь появятся заявки на печатные экземпляры."
                }
                kicker=""
                size="compact"
                action={
                  query || status !== "all" ? (
                    <ButtonLink
                      href={filterHref("all", channel, "")}
                      variant="secondary"
                    >
                      Сбросить фильтры
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="/subscribe" variant="secondary">
                      Проверить форму печатной подписки
                    </ButtonLink>
                  )
                }
                title={
                  query || status !== "all"
                    ? "Подписки не найдены"
                    : "Печатных подписок пока нет"
                }
              />
            ) : (
              <>
                <PhysicalTable subscriptions={shownPhysical} />
                <MobileList subscriptions={shownPhysical} />
              </>
            )}
          </SubscriptionGroup>
        )}
      </div>
    </AdminLayout>
  );
}

type SubscriptionGroupProps = {
  title: string;
  description: string;
  count: number;
  icon: React.ReactNode;
  children: React.ReactNode;
};

function SubscriptionGroup({
  title,
  description,
  count,
  icon,
  children,
}: SubscriptionGroupProps) {
  return (
    <section className="workspace-panel">
      <header className="workspace-panel-heading">
        <div>
          <h2 className="workspace-icon-title">
            {icon}
            {title} <span>{count}</span>
          </h2>
          <p className="workspace-note">{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function DigitalTable({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <div className="workspace-table-scroll hidden lg:block">
      <table className="w-full min-w-[960px] border-collapse text-left">
        <thead className="workspace-table-head">
          <tr className="[font-family:var(--font-editorial-sans)] text-xs font-semibold">
            <th className="px-4 py-3">Подписчик</th>
            <th className="px-4 py-3">Профессия</th>
            <th className="px-4 py-3">Почтовый адрес</th>
            <th className="px-4 py-3">Получено</th>
            <th className="w-[19rem] px-4 py-3">Статус / доставка</th>
          </tr>
        </thead>
        <tbody>
          {subscriptions.map((subscription) => (
            <tr
              className="border-b border-[var(--border-subtle)] align-top last:border-b-0"
              key={subscription.id}
            >
              <td className="px-4 py-4">
                <p className="workspace-record-name">
                  {getSubscriptionDisplayName(subscription)}
                </p>
                <a
                  className="focus-ring link-transition mt-1 inline-block break-all py-1 text-xs text-[var(--text-muted)] underline decoration-black/20 underline-offset-4"
                  href={`mailto:${subscription.email}`}
                >
                  {subscription.email}
                </a>
                <ConsentBadge consent={subscription.emailConsent} />
              </td>
              <td className="px-4 py-4 text-sm">
                {subscription.profession ?? "—"}
              </td>
              <td className="px-4 py-4 text-sm text-black/70">
                <AddressBlock subscription={subscription} />
              </td>
              <td className="px-4 py-4 [font-family:var(--font-editorial-body-sans)] text-sm italic text-[var(--text-muted)]">
                {formatDate(subscription.createdAt)}
              </td>
              <td className="px-4 py-4">
                <SubscriptionStatusControls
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

function PhysicalTable({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <div className="workspace-table-scroll hidden lg:block">
      <table className="w-full min-w-[1040px] border-collapse text-left">
        <thead className="workspace-table-head">
          <tr className="[font-family:var(--font-editorial-sans)] text-xs font-semibold">
            <th className="px-4 py-3">Организация</th>
            <th className="px-4 py-3">Тип</th>
            <th className="px-4 py-3">Экземпляры</th>
            <th className="px-4 py-3">Адрес доставки</th>
            <th className="px-4 py-3">Получено</th>
            <th className="w-[19rem] px-4 py-3">Статус / доставка</th>
          </tr>
        </thead>
        <tbody>
          {subscriptions.map((subscription) => (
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
                <span className="inline-block whitespace-nowrap border border-black/15 px-2 py-1 text-xs">
                  {subscriptionTypeShortLabels[subscription.type]}
                </span>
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
                <AddressBlock subscription={subscription} />
              </td>
              <td className="px-4 py-4 [font-family:var(--font-editorial-body-sans)] text-sm italic text-[var(--text-muted)]">
                {formatDate(subscription.createdAt)}
              </td>
              <td className="px-4 py-4">
                <SubscriptionStatusControls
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

function MobileList({ subscriptions }: { subscriptions: Subscription[] }) {
  return (
    <div className="workspace-mobile-records lg:hidden">
      {subscriptions.map((subscription) => (
        <article className="py-6" key={subscription.id}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="whitespace-nowrap border border-black px-2 py-1 text-xs font-semibold">
              {subscriptionTypeLabels[subscription.type]}
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              {subscriptionStatusLabels[subscription.status]}
            </span>
            {subscription.copies ? (
              <span className="text-xs text-[var(--text-muted)]">
                {subscription.copies} copies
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
            {subscription.type === "individual" ? (
              <div>
                <dt className="font-semibold text-[var(--text-muted)]">
                  Профессия
                </dt>
                <dd className="mt-1">{subscription.profession ?? "—"}</dd>
              </div>
            ) : (
              <div>
                <dt className="font-semibold text-[var(--text-muted)]">
                  Контакт
                </dt>
                <dd className="mt-1">{subscription.contactPerson ?? "—"}</dd>
              </div>
            )}
            <div>
              <dt className="font-semibold text-[var(--text-muted)]">
                Получено
              </dt>
              <dd className="mt-1">{formatDate(subscription.createdAt)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-semibold text-[var(--text-muted)]">
                Адрес
              </dt>
              <dd className="mt-1 text-black/70">
                {formatSubscriptionAddress(subscription) || "—"}
              </dd>
            </div>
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

function AddressBlock({ subscription }: { subscription: Subscription }) {
  const stateName = getUsStateName(subscription.state);

  return (
    <>
      <span className="block">{subscription.addressLine1 ?? "—"}</span>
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
    </>
  );
}

function ConsentBadge({ consent }: { consent: boolean }) {
  return (
    <Pill className="mt-2" dot={false} tone={consent ? "success" : "neutral"}>
      {consent ? "Согласие на рассылку" : "Нет согласия"}
    </Pill>
  );
}

function formatDate(value: Date) {
  return value.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}
