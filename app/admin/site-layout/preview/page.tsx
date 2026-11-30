import { redirect } from "next/navigation";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
import { LayoutRenderer } from "@/features/site-layout/components/LayoutRenderer";
import { PreviewDiagnostics } from "@/features/site-layout/components/PreviewDiagnostics";
import { getPublicNavigation } from "@/shared/server/public-navigation";
import { SiteHeader } from "@/shared/components/public/SiteHeader";
import { SiteFooter } from "@/shared/components/public/SiteFooter";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = {
  title: "Private layout preview",
  robots: { index: false, follow: false },
};
export default async function LayoutPreviewPage() {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const { state, inventory } = await getLayoutEditorState();
  const navigation = await getPublicNavigation(state.draft.hiddenNavigation);
  return (
    <>
      <PreviewDiagnostics />
      <SiteHeader navigation={navigation} />
      <div className="preview-banner">
        Saved draft preview · Not the published site
      </div>
      <main>
        <LayoutRenderer layout={state.draft} inventory={inventory} />
      </main>
      <SiteFooter navigation={navigation} />
    </>
  );
}
