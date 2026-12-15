import { getPublicNavigation } from "@/shared/server/public-navigation";
import { editablePageKey } from "@/features/site-layout/lib/pages";
import { LayoutEditor } from "@/features/site-layout/components/LayoutEditor";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
export const dynamic = "force-dynamic";
export default async function SiteLayoutPage({
  searchParams,
}: {
  searchParams: Promise<{ history?: string; page?: string; view?: string }>;
}) {
  const query = await searchParams;
  const parsed = Number(query.history || 0);
  const offset =
    Number.isSafeInteger(parsed) && parsed >= 0 ? Math.min(parsed, 100000) : 0;
  const page = editablePageKey.safeParse(query.page || "home");
  const data = await getLayoutEditorState(
    offset,
    page.success ? page.data : "home",
  );
  return (
    <LayoutEditor
      key={`${data.state.draft.pageKey}:${offset}`}
      {...data}
      navigation={await getPublicNavigation([], undefined, true)}
      initialView={
        ["typography", "navigation"].includes(query.view || "")
          ? query.view
          : "layout"
      }
      historyOffset={offset}
    />
  );
}
