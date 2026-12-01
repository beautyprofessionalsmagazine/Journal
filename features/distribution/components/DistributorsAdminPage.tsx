import { ExternalLink, MapPin } from "lucide-react";
import Link from "next/link";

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
  subscriptionStatusLabels,
  subscriptionTypeShortLabels,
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
      action={<AddDistributorButton />}
      description="Distribution partners & public map locations."
      title="Distributors"
    >
      <div className="workspace-stack workspace-collection">
        <WorkspaceMetrics
          items={[
            { label: "Distributors", value: stats.total },
            { label: "On the map", value: stats.onMap },
            { label: "States covered", value: stats.states },
            { label: "Copies per issue", value: stats.copiesPerIssue },
          ]}
        />
        <section className="workspace-panel workspace-filter-panel">
          <form method="get" className="workspace-search">
            <input type="hidden" name="visibility" value={visibility} />
            <FormField id="distributor-search" label="Find a distributor">
              <input
                name="q"
                type="search"
                id="distributor-search"
                key={query}
                className="input-control"
                defaultValue={query}
                placeholder="Name, email or address"
              />
            </FormField>
            <Button type="submit" variant="secondary">
              Search
            </Button>
            {query && (
              <TextLink
                href={
                  visibility === "all"
                    ? "/admin/distributors"
                    : `/admin/distributors?visibility=${visibility}`
                }
              >
                Clear search
              </TextLink>
            )}
          </form>
          <nav className="workspace-filters" aria-label="Map visibility">
            {[
              ["all", "All partners", searched.length],
              [
                "published",
                "On the map",
                searched.filter((d) => !d.issue).length,
              ],
              [
                "unpublished",
                "Needs review",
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
          <header className="workspace-panel-heading">
            <div>
              <h2 className="workspace-icon-title">
                <MapPin size={20} aria-hidden="true" />
                Distribution partners <span>{matches.length}</span>
              </h2>
              <p className="workspace-note">
                {distributors.length} of {matches.length} matching address
                records
                {matches.length > 100
                  ? " · refine your search to see more"
                  : ""}
              </p>
            </div>
            <ButtonLink size="sm" variant="secondary" href="/where-to-find">
              View public map
            </ButtonLink>
          </header>
          {distributors.length === 0 ? (
            <EmptyState
              kicker=""
              align="left"
              className="border-0"
              description={
                query || visibility !== "all"
                  ? "Clear filters to see all partners."
                  : "Add a distributor or review incoming printed-copy requests."
              }
              size="compact"
              title={
                query || visibility !== "all"
                  ? "No matching distributors"
                  : "No distributors yet"
              }
              action={
                query || visibility !== "all" ? (
                  <ButtonLink href="/admin/distributors" variant="secondary">
                    Clear filters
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
        <details className="workspace-disclosure">
          <summary>How map publishing works</summary>
          <p>
            Active distributors with valid addresses appear on Where to Find.
            Canceling takes their point down. Adding a distributor publishes its
            address immediately, without an approval step.
          </p>
        </details>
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
            <th className="px-4 py-3">Distributor</th>
            <th className="px-4 py-3">Type</th>
            <th className="px-4 py-3">Copies</th>
            <th className="px-4 py-3">Address point</th>
            <th className="px-4 py-3">On the map</th>
            <th className="w-[19rem] px-4 py-3">Status / delivery</th>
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
                  <MapPointLink className="mt-3" id={location.id} />
                ) : null}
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

function DistributorList({ distributors }: { distributors: Distributor[] }) {
  return (
    <div className="workspace-mobile-records lg:hidden">
      {distributors.map(({ subscription, location, issue }) => (
        <article className="py-6" key={subscription.id}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="whitespace-nowrap border border-black px-2 py-1 text-xs font-semibold">
              {subscriptionTypeShortLabels[subscription.type]}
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
            <div className="sm:col-span-2">
              <dt className="font-semibold text-[var(--text-muted)]">
                Address point
              </dt>
              <dd className="mt-1 text-black/70">
                {formatSubscriptionAddress(subscription) || "—"}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[var(--text-muted)]">
                On the map
              </dt>
              <dd className="mt-2">
                <MapPointBadge issue={issue} />
              </dd>
            </div>
            {location ? (
              <div className="self-end">
                <dt className="sr-only">Public location</dt>
                <dd>
                  <MapPointLink id={location.id} />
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
      {issue ? distributionPointIssueLabels[issue] : "Published"}
    </Pill>
  );
}

/** Opens the public map with this point highlighted. */
function MapPointLink({ className, id }: { className?: string; id: string }) {
  return (
    <Link
      className={`focus-ring link-transition inline-flex items-center gap-1.5 py-1 text-xs text-[var(--text-muted)] underline decoration-black/20 underline-offset-4 hover:text-black ${className ?? ""}`}
      href={`/where-to-find?location=${encodeURIComponent(id)}`}
    >
      <ExternalLink aria-hidden="true" size={13} />
      View on map
    </Link>
  );
}
