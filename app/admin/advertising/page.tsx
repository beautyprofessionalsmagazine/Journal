import { AdvertisingStatistics } from "@/features/advertising/components/AdvertisingStatistics";
import {
  Megaphone,
  Images,
  PanelsTopLeft,
  CalendarDays,
  ChartNoAxesCombined,
} from "lucide-react";
import { Plus } from "lucide-react";
import Link from "next/link";
import { AdminLayout } from "@/features/admin";
import {
  readAdInventory,
  pageAdContext,
} from "@/features/advertising/server/queries";
import { campaignTotals } from "@/features/advertising/server/dashboard";
import { rotation } from "@/features/advertising/lib/model";
import {
  AD_TABS,
  advertisingUrl,
  editorUrl,
  type AdParams,
} from "@/features/advertising/lib/dashboard";
import { CampaignOverview } from "@/features/advertising/components/CampaignOverview";
import {
  Timeline,
  Placements,
} from "@/features/advertising/components/RotationPages";
import { AssetLibrary } from "@/features/advertising/components/AssetLibrary";
import { ButtonLink } from "@/shared/components/ui";
import "@/features/advertising/components/rotation.css";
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

  const { campaigns, assets } = inventory;
  const loop = rotation(campaigns, assets);
  const back = advertisingUrl(params);
  return (
    <AdminLayout
      locale="ru"
      title={AD_TABS.find(([key]) => key === tab)![1]}
      count={
        tab === "campaigns"
          ? campaigns.length
          : tab === "assets"
            ? assets.length
            : undefined
      }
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
        inventory.ready &&
        tab === "campaigns" && (
          <ButtonLink href={editorUrl("new", back)}>
            <Plus size={16} />
            Создать кампанию
          </ButtonLink>
        )
      }
    >
      <div className="rotation-ui">
        {!inventory.ready ? (
          <p role="alert">
            Хранилище рекламы недоступно. Проверьте подключение и миграции.
          </p>
        ) : tab === "campaigns" ? (
          <CampaignOverview
            campaigns={campaigns}
            assets={assets}
            params={params}
            serverTime={now.getTime()}
            totals={await campaignTotals(now)}
          />
        ) : tab === "placements" ? (
          <Placements
            loop={loop}
            assets={assets}
            home={(await pageAdContext("/")).slots}
            now={now.getTime()}
          />
        ) : tab === "calendar" ? (
          <Timeline loop={loop} assets={assets} />
        ) : tab === "assets" ? (
          <AssetLibrary
            assets={assets}
            campaigns={campaigns}
            query={params.assetq || ""}
            banner={params.banner}
            returnTo={back}
          />
        ) : (
          <AdvertisingStatistics days={days} />
        )}
      </div>
    </AdminLayout>
  );
}
