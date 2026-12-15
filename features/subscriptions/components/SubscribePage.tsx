import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { getSubscriptionReadingAction } from "../copy/public";
import { digitalSubscriptionsEnabled } from "../types/subscription";
import { SubscriptionPlans } from "@/features/subscriptions/components/SubscriptionPlans";
import { ButtonLink } from "@/shared/components/ui";

const subscriptionFacts = [
  { label: "Cost", value: "Free for every working professional" },
  { label: "Delivery", value: "Printed copies mailed across the U.S." },
  { label: "Approval", value: "Requests reviewed by the editorial desk" },
];

export async function SubscribePage() {
  const archive = await getLookbookArchive();
  const readingAction = getSubscriptionReadingAction(archive.lookbooks.length > 0);
  return (
    <main className="bg-[var(--surface-default)]">
      <section className="page-opening border-b border-black bg-[var(--color-blush-nude)]">
        <div className="site-container grid gap-5 py-8 sm:gap-8 sm:py-12 lg:gap-16 lg:py-16 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <header className="reveal" suppressHydrationWarning>
            <h1 className="max-w-[16ch] text-balance [font-family:var(--font-editorial-title)] text-[clamp(2.4rem,5.8vw,5.75rem)] font-normal leading-[1.1] tracking-[-0.025em]">
              Made for the people behind beauty.
            </h1>
          </header>

          <div
            className="reveal reveal-delay-1 lg:border-l lg:border-black/20 lg:pl-[clamp(2rem,5vw,5rem)]"
            suppressHydrationWarning
          >
            <p className="max-w-xl text-[clamp(1.05rem,1.7vw,1.3rem)] leading-8 text-black/68">
              {digitalSubscriptionsEnabled
                ? "Receive the magazine free of charge — as a working professional, a salon distribution partner, or an organization serving the beauty industry."
                : "Request free printed copies for your salon, school, or organization serving the beauty industry."}
            </p>
            <ButtonLink className="mt-5" href="#print-request">Request copies</ButtonLink>
            <details className="mt-5 border-y border-black/20 py-3">
              <summary className="cursor-pointer text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-4">Print request information</summary>
              <dl className="mt-3 grid divide-y divide-black/15 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              {subscriptionFacts.map((fact) => (
                <div
                  className="flex flex-col gap-2 py-5 sm:px-5 sm:first:pl-0 sm:last:pr-0"
                  key={fact.label}
                >
                  <dt className="editorial-kicker text-[var(--text-muted)]">
                    {fact.label}
                  </dt>
                  <dd className="text-xs leading-5 text-black/68">
                    {fact.value}
                  </dd>
                </div>
              ))}
              </dl>
            </details>
          </div>
        </div>
      </section>

      <section className="site-container scroll-mt-24 py-8 sm:py-12 lg:py-16" id="print-request">
        <div className="reveal" suppressHydrationWarning>
          <SubscriptionPlans />
        </div>

        <div
          className="reveal reveal-delay-2 mt-[clamp(4rem,8vw,8rem)] grid gap-6 border-t border-black pt-9 md:grid-cols-[0.72fr_1.28fr] md:items-start"
          suppressHydrationWarning
        >
          <p className="editorial-kicker text-[var(--text-muted)]">
            Already a partner
          </p>
          <div className="max-w-xl">
            <h2 className="[font-family:var(--font-editorial-title)] text-[clamp(1.9rem,3.5vw,2.85rem)] font-normal leading-[1.12]">
              Explore print distribution.
            </h2>
            <p className="mt-5 text-sm leading-7 text-[var(--text-muted)]">
              Available pickup locations appear in the distribution directory.
              If none are listed yet, you can request copies for your
              organization.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <ButtonLink href="/where-to-find">
                View distribution directory
              </ButtonLink>
              <ButtonLink href={readingAction.href} variant="secondary">
                {readingAction.label}
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
