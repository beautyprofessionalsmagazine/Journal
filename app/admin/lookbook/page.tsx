import type { Metadata } from "next";

import { AdminLayout } from "@/features/admin";
import { LookbookAdminPage } from "@/features/lookbook/components/LookbookAdminPage";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";

export const metadata: Metadata = { title: "Управлять выпусками" };
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function AdminLookbookRoute() {
  const archive = await getLookbookArchive();

  return (
    <AdminLayout title="Выпуски журнала">
      <LookbookAdminPage
        databaseIssue={
          archive.status === "unavailable"
            ? "unavailable"
            : archive.schema === "legacy"
              ? "migration-required"
              : null
        }
        initialLookbooks={archive.lookbooks}
      />
    </AdminLayout>
  );
}
