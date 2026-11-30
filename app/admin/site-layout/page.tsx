import { AdminLayout } from "@/features/admin/components/AdminLayout";
import { LayoutEditor } from "@/features/site-layout/components/LayoutEditor";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
export const dynamic = "force-dynamic";
export default async function SiteLayoutPage({
  searchParams,
}: {
  searchParams: Promise<{ history?: string }>;
}) {
  const query = await searchParams;
  const parsed = Number(query.history || 0);
  const offset =
    Number.isSafeInteger(parsed) && parsed >= 0 ? Math.min(parsed, 100000) : 0;
  const data = await getLayoutEditorState(offset);
  return (
    <AdminLayout
      title="Site Layout"
      description="Arrange the homepage, preview a saved draft, and publish when it’s ready."
    >
      <LayoutEditor {...data} historyOffset={offset} />
    </AdminLayout>
  );
}
