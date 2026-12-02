import { pageKeySchema } from "@/features/site-layout/lib/pages";
import { AdminLayout } from "@/features/admin/components/AdminLayout";
import { LayoutEditor } from "@/features/site-layout/components/LayoutEditor";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
export const dynamic = "force-dynamic";
export default async function SiteLayoutPage({
  searchParams,
}: {
  searchParams: Promise<{ history?: string; page?: string }>;
}) {
  const query = await searchParams;
  const parsed = Number(query.history || 0);
  const offset =
    Number.isSafeInteger(parsed) && parsed >= 0 ? Math.min(parsed, 100000) : 0;
  const page = pageKeySchema.safeParse(query.page || "home");
  const data = await getLayoutEditorState(
    offset,
    page.success ? page.data : "home",
  );
  return (
    <AdminLayout
      title="Site Layout"
      description="Compose pages and review changes before publishing."
    >
      <LayoutEditor
        key={`${data.state.draft.pageKey}:${offset}`}
        {...data}
        historyOffset={offset}
      />
    </AdminLayout>
  );
}
