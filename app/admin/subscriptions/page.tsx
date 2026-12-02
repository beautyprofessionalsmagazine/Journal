import { SubscriptionAdminPage } from "@/features/subscriptions";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; channel?: string }>;
}) {
  const query = await searchParams;
  return (
    <SubscriptionAdminPage
      query={query.q?.slice(0, 200)}
      status={
        ["pending", "active", "canceled"].includes(query.status || "")
          ? query.status
          : "all"
      }
      channel={
        ["digital", "physical"].includes(query.channel || "")
          ? query.channel
          : "physical"
      }
    />
  );
}
