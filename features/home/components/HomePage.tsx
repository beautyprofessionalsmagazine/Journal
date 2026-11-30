import { LayoutRenderer } from "@/features/site-layout/components/LayoutRenderer";
import { DEFAULT_LAYOUT } from "@/features/site-layout/lib/registry";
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
  const inventory = await getLayoutInventory();
  return <main><JsonLd data={homeJsonLd} /><LayoutRenderer layout={DEFAULT_LAYOUT} inventory={inventory} /></main>;
}
