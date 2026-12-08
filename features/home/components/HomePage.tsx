import { getPublicAdPlan } from "@/features/advertising/server/queries";
import { LayoutRenderer } from "@/features/site-layout/components/LayoutRenderer";
import { getPublishedLayout } from "@/features/site-layout/server/queries";
import { getLayoutInventory } from "@/features/site-layout/server/inventory";
import { JsonLd } from "@/shared/components/seo/JsonLd";
import {
  jsonLdGraph,
  organizationNode,
  periodicalNode,
  webPageNode,
  webSiteNode,
} from "@/shared/seo/json-ld";
import { SITE } from "@/shared/seo/site";

const homeJsonLd = jsonLdGraph([
  organizationNode(),
  webSiteNode(),
  periodicalNode(),
  webPageNode({
    path: "/",
    name: SITE.homeTitle,
    description: SITE.description,
  }),
]);

export async function HomePage() {
  const [inventory, layout] = await Promise.all([
    getLayoutInventory(),
    getPublishedLayout(),
  ]);
  const ads = await getPublicAdPlan();
  return (
    <main>
      <JsonLd data={homeJsonLd} />
      <LayoutRenderer layout={layout} inventory={inventory} ads={ads} />
    </main>
  );
}
