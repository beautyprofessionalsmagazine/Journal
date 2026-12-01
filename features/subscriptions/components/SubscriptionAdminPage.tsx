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
  channel = "all",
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
    <AdminLayout
      action={
        <ButtonLink href="/admin/distributors" size="lg" variant="secondary">
          <MapPin aria-hidden="true" size={15} />
          Distributors
        </ButtonLink>
      }
      description="Requests, approval & delivery."
      title="Subscriptions"
    >
      <div className="workspace-stack workspace-collection">
        <WorkspaceMetrics
          items={[
            { label: "Subscriptions", value: stats.total },
            { label: "Pending approval", value: stats.pending },
            { label: "Active", value: stats.active },
            { label: "Copies per issue", value: stats.copiesPerIssue },
          ]}
        />
        <div className="workspace-panel workspace-filter-panel">
          <nav className="workspace-tabs" aria-label="Subscription channel">
            {[
              ["all", "All requests", all.length],
              ["digital", "Digital", digital.length],
              ["physical", "Print", physical.length],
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
            <FormField id="subscription-search" label="Find a subscriber">
              <input
                className="input-control"
                id="subscription-search"
                key={query}
                name="q"
                type="search"
                defaultValue={query}
                placeholder="Name, email or address"
              />
            </FormField>
            <Button type="submit" variant="secondary">
              Search
            </Button>
            {query && (
              <TextLink href={filterHref(status, channel, "")}>
                Clear search
              </TextLink>
            )}
          </form>
          <nav className="workspace-filters" aria-label="Subscription status">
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
                  {value === "all" ? "All" : subscriptionStatusLabels[value]}{" "}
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
        <details
          className="workspace-disclosure"
          open={!notifications.ready || notifications.rows.length > 0}
        >
          <summary>
            Notification follow-up{" "}
            <Pill
              tone={
                !notifications.ready || notifications.rows.length || !emailReady
                  ? "warning"
                  : "neutral"
              }
            >
              {!notifications.ready
                ? "Unavailable"
                : notifications.rows.length
                  ? `${notifications.rows.length} pending`
                  : !emailReady
                    ? "Email unavailable"
                    : "No pending outcomes"}
            </Pill>
          </summary>
          {!emailReady && (
            <p>
              Email delivery is unavailable. Contact applicants manually;
              individual signups remain paused.
            </p>
          )}
          {!notifications.ready ? (
            <p>
              Delivery outcome storage is unavailable. Check provider records
              before resending.
            </p>
          ) : (
            !notifications.rows.length && (
              <p>
                No recorded pending notifications. Older requests have no
                recorded delivery outcome.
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
                    Contact {getSubscriptionDisplayName(subscription)}
                  </TextLink>
                ) : (
                  "Review the request"
                )}
              </p>
            );
          })}
          <p>
            Verify provider history before a manual follow-up to avoid
            duplicates. Saved requests do not confirm email delivery.
          </p>
        </details>
        {channel !== "physical" && (
          <SubscriptionGroup
            count={shownDigital.length}
            description="Individual professionals · email delivery"
            icon={<Mail aria-hidden="true" size={16} />}
            title="Digital subscriptions"
          >
            {shownDigital.length === 0 ? (
              <EmptyState
                align="left"
                className="border-x-0 border-b-0"
                description={
                  query || status !== "all"
                    ? "Clear filters to see all digital requests."
                    : "Individual signups are paused. Existing requests remain available for review."
                }
                action={
                  query || status !== "all" ? (
                    <ButtonLink
                      href={filterHref("all", channel, "")}
                      variant="secondary"
                    >
                      Clear filters
                    </ButtonLink>
                  ) : undefined
                }
                kicker=""
                size="compact"
                title={
                  query || status !== "all"
                    ? "No matching digital subscriptions"
                    : "No digital subscriptions yet"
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
            description="Organizations · printed copies"
            icon={<Package aria-hidden="true" size={16} />}
            title="Physical subscriptions"
          >
            {shownPhysical.length === 0 ? (
              <EmptyState
                align="left"
                className="border-x-0 border-b-0"
                description={
                  query || status !== "all"
                    ? "Clear filters to see all printed-copy requests."
                    : "Printed-copy requests appear here for approval and delivery tracking."
                }
                kicker=""
                size="compact"
                action={
                  query || status !== "all" ? (
                    <ButtonLink
                      href={filterHref("all", channel, "")}
                      variant="secondary"
                    >
                      Clear filters
                    </ButtonLink>
                  ) : (
                    <ButtonLink href="/subscribe" variant="secondary">
                      Review printed request form
                    </ButtonLink>
                  )
                }
                title={
                  query || status !== "all"
                    ? "No matching print subscriptions"
                    : "No physical subscriptions yet"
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
            <th className="px-4 py-3">Subscriber</th>
            <th className="px-4 py-3">Profession</th>
            <th className="px-4 py-3">Postal address</th>
            <th className="px-4 py-3">Received</th>
            <th className="w-[19rem] px-4 py-3">Status / delivery</th>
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
            <th className="px-4 py-3">Organization</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Copies</th>
            <th className="px-4 py-3">Shipping address</th>
            <th className="px-4 py-3">Received</th>
            <th className="w-[19rem] px-4 py-3">Status / delivery</th>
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
                  Profession
                </dt>
                <dd className="mt-1">{subscription.profession ?? "—"}</dd>
              </div>
            ) : (
              <div>
                <dt className="font-semibold text-[var(--text-muted)]">
                  Contact
                </dt>
                <dd className="mt-1">{subscription.contactPerson ?? "—"}</dd>
              </div>
            )}
            <div>
              <dt className="font-semibold text-[var(--text-muted)]">
                Received
              </dt>
              <dd className="mt-1">{formatDate(subscription.createdAt)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="font-semibold text-[var(--text-muted)]">
                Address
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
      {consent ? "Email consent" : "No consent"}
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
