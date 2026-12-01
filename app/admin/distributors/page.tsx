import { DistributorsAdminPage } from "@/features/distribution";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; visibility?: string }>;
}) {
  const query = await searchParams;
  return (
    <DistributorsAdminPage
      query={query.q?.slice(0, 200)}
      visibility={
        ["published", "unpublished"].includes(query.visibility || "")
          ? query.visibility
          : "all"
      }
    />
  );
}
