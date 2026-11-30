/* eslint-disable @next/next/no-img-element -- Static fallback thumbnails from validated creative assets. */
import Link from "next/link";
import { sql, gte } from "drizzle-orm";
import { AdminLayout } from "@/features/admin";
import { readAdInventory } from "@/features/advertising/server/queries";
import { effectiveStatus } from "@/features/advertising/lib/model";
import { adEvents } from "@/features/advertising/db/advertising-schema";
import { db } from "@/shared/lib/db";
import { Button, ButtonLink } from "@/shared/components/ui";
export const dynamic = "force-dynamic";
export default async function AdvertisingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const inventory = await readAdInventory();
  const q = (params.q || "").slice(0, 100);
  const now = new Date();
  const days = [7, 30, 90].includes(Number(params.days))
    ? Number(params.days)
    : 30;
  const since = new Date(now.getTime() - days * 86400000);
  const counts = inventory.ready
    ? await db
        .select({ event: adEvents.event, total: sql<number>`count(*)::int` })
        .from(adEvents)
        .where(gte(adEvents.createdAt, since))
        .groupBy(adEvents.event)
    : [];
  const all = inventory.campaigns
    .filter(
      (c) =>
        (!q ||
          `${c.data.name} ${c.data.advertiser}`
            .toLowerCase()
            .includes(q.toLowerCase())) &&
        (!params.status || effectiveStatus(c, now) === params.status),
    )
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  const pages = Math.max(1, Math.ceil(all.length / 20));
  const page = Math.max(1, Math.min(pages, Number(params.page) || 1));
  const campaigns = all.slice((page - 1) * 20, page * 20);
  const total = (event: string) =>
    counts.find((c) => c.event === event)?.total || 0;
  return (
    <AdminLayout
      title="Advertising"
      description="Direct campaigns, reusable creative assets and internal measurement."
      action={
        inventory.ready ? (
          <ButtonLink href="/admin/advertising/new">Create campaign</ButtonLink>
        ) : undefined
      }
    >
      {!inventory.ready ? (
        <p className="editor-alert" role="alert">
          Campaign storage is unavailable. Ask the administrator to review and
          apply the advertising migration. Editorial pages remain available with
          no advertising.
        </p>
      ) : (
        <>
          <form
            method="get"
            noValidate
            className="flex flex-wrap gap-3 items-end"
          >
            <label className="flex-1 min-w-48">
              Campaign or advertiser
              <input
                className="input-control mt-2"
                name="q"
                type="search"
                defaultValue={q}
              />
            </label>
            <Button type="submit">Search</Button>
            {q && (
              <ButtonLink variant="text" href="/admin/advertising">
                Clear search
              </ButtonLink>
            )}
          </form>
          <nav
            className="my-4 flex flex-wrap gap-4"
            aria-label="Campaign status"
          >
            {[
              "",
              "draft",
              "scheduled",
              "live",
              "paused",
              "ended",
              "archived",
            ].map((status) => (
              <Link
                key={status}
                className="underline py-2"
                aria-current={
                  (params.status || "") === status ? "page" : undefined
                }
                href={`/admin/advertising?status=${status}&q=${encodeURIComponent(q)}`}
              >
                {status || "All statuses"}
              </Link>
            ))}
          </nav>
          <p className="my-3 text-sm">
            {all.length} campaigns · page {page} of {pages}
          </p>
          <div className="admin-article-table">
            <table>
              <thead>
                <tr>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th>Schedule (UTC)</th>
                  <th>Placements</th>
                </tr>
              </thead>
              <tbody>
                {campaigns.map((c) => {
                  const d = c.draft || c.data;
                  const asset = inventory.assets.find(
                    (a) => a.id === d.desktopAssetId,
                  );
                  return (
                    <tr key={c.id}>
                      <td>
                        <div className="flex items-start gap-3">
                          {asset &&
                            asset.kind !== "video" &&
                            asset.kind !== "captions" && (
                              <img
                                src={asset.fallbackUrl || asset.url}
                                alt=""
                                width={80}
                                height={50}
                                className="h-12 w-20 object-contain"
                              />
                            )}
                          <div>
                            <Link
                              className="underline"
                              href={`/admin/advertising/${c.id}`}
                            >
                              {d.name}
                            </Link>
                            <small className="block">{d.advertiser}</small>
                          </div>
                        </div>
                      </td>
                      <td data-label="Status">
                        {effectiveStatus(c, now)}
                        {c.draft &&
                          JSON.stringify(c.draft) !==
                            JSON.stringify(c.data) && (
                            <small className="block">Unpublished changes</small>
                          )}
                      </td>
                      <td data-label="Schedule">
                        {c.data.startsAt.slice(0, 16).replace("T", " ")}
                        <br />
                        {c.data.endsAt
                          ? `to ${c.data.endsAt.slice(0, 16).replace("T", " ")}`
                          : "No end date"}
                      </td>
                      <td data-label="Placements">
                        {c.data.format} ·{" "}
                        {c.data.slots.join(", ") || "Not placed"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {!campaigns.length && (
            <p className="border-y py-8">
              No matching campaigns. Create a draft or clear the filters.
            </p>
          )}
          <nav className="my-5 flex gap-4" aria-label="Campaign pagination">
            {page > 1 && (
              <Link
                href={`?${new URLSearchParams({ ...params, page: String(page - 1) })}`}
              >
                Previous
              </Link>
            )}
            {page < pages && (
              <Link
                href={`?${new URLSearchParams({ ...params, page: String(page + 1) })}`}
              >
                Next
              </Link>
            )}
          </nav>
          <section className="my-8 border-t pt-5">
            <h2 className="text-xl">Internal campaign measurement</h2>
            <p className="my-3 text-sm">
              {since.toISOString().slice(0, 10)} to{" "}
              {now.toISOString().slice(0, 10)} UTC ·{" "}
              <Link className="underline" href="?days=7">
                7 days
              </Link>{" "}
              ·{" "}
              <Link className="underline" href="?days=30">
                30 days
              </Link>{" "}
              ·{" "}
              <Link className="underline" href="?days=90">
                90 days
              </Link>
            </p>
            <dl className="grid gap-5 sm:grid-cols-3">
              {[
                ["Delivered", total("delivered")],
                ["Viewable", total("viewable")],
                ["Clicks", total("click")],
                ["Video plays", total("play")],
                ["Video completions", total("complete")],
                [
                  "Click / delivered",
                  total("delivered")
                    ? `${((100 * total("click")) / total("delivered")).toFixed(1)}%`
                    : "No delivery yet",
                ],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd className="text-2xl mt-1">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 max-w-[80ch] text-sm leading-6">
              Delivered means the loaded unit was observed in a visible tab.
              Viewable means at least 50% continuously visible for one second
              (two seconds for video). Click rate uses delivered units as its
              denominator. Each event type is deduplicated per page view,
              creative and slot. These are internal, best-effort counts, not
              certified or guaranteed billable impressions. No cross-site
              identifiers or advertiser pixels are used.
            </p>
          </section>
          <p className="text-sm">
            {inventory.assets.length} reusable assets. Assets are selected in
            campaign editors and retained when a campaign is archived.
          </p>
        </>
      )}
    </AdminLayout>
  );
}
