import { DistributorsAdminPage } from "@/features/distribution";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <DistributorsAdminPage query={(await searchParams).q?.slice(0, 200)} />
  );
}
