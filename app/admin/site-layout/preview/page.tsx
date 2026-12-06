import { readAdInventory } from "@/features/advertising/server/queries";
import { redirect } from "next/navigation";
import { hasAdminSession } from "@/features/admin/server/admin-auth";
import {
  getPublishedLayout,
  getLayoutEditorState,
} from "@/features/site-layout/server/queries";
import { InteractivePreview } from "@/features/site-layout/components/InteractivePreview";
import { NativePreviewContent } from "@/features/site-layout/server/preview-content";
import { pageKeySchema } from "@/features/site-layout/lib/pages";
import { PreviewDiagnostics } from "@/features/site-layout/components/PreviewDiagnostics";
import { getPublicNavigation } from "@/shared/server/public-navigation";
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const metadata = {
  title: "Предпросмотр макета",
  robots: { index: false, follow: false },
};
export default async function LayoutPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  if (!(await hasAdminSession())) redirect("/admin/login");
  const query = await searchParams;
  const pageKey = pageKeySchema.safeParse(query.page || "home");
  const { state, inventory } = await getLayoutEditorState(
    0,
    pageKey.success ? pageKey.data : "home",
  );
  const homeLayout = await getPublishedLayout();
  const navigation = await getPublicNavigation([], state.draft.pageKey === "home" ? undefined : homeLayout, state.draft.pageKey === "home");
  return (
    <>
      <PreviewDiagnostics />
      <InteractivePreview
        adInventory={state.draft.pageKey === "home" ? await readAdInventory() : {campaigns:[],assets:[]}}
        initial={state.draft}
        inventory={inventory}
        nativeContent={
          <NativePreviewContent
            pageKey={state.draft.pageKey}
            inventory={inventory}
          />
        }
        navigation={navigation}
      />
    </>
  );
}
