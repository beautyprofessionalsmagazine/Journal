import type { Metadata } from "next";

import { AdminLayout } from "@/features/admin";
import { LookbookAdminPage } from "@/features/lookbook/components/LookbookAdminPage";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";

export const metadata: Metadata = { title: "Manage magazine editions" };
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function AdminLookbookRoute() {
  const archive = await getLookbookArchive();

  return (
    <AdminLayout
      description="Published issues & PDF files."
      title="Magazine editions"
    >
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
