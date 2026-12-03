import type { OrganizationType, SubscriptionType } from "../types/subscription";

/** Public English copy is deliberately independent of the Russian admin labels. */
export const publicOrganizationLabels: Record<OrganizationType, string> = {
  salon: "Salon",
  beauty_school: "Beauty school",
  brand: "Brand",
  distributor: "Distributor",
  med_spa: "Medical spa",
  clinic: "Clinic",
};
export const publicSubscriptionLabels: Record<SubscriptionType, string> = {
  individual: "Individual",
  salon: "Salon",
  school: "School / company",
};
export const publicDigitalUnavailableMessage =
  "Email delivery is currently paused. Salons, schools and clinics can request printed copies.";

export type SubscriptionPlan = {
  type: SubscriptionType;
  name: string;
  audience: string;
  /** The one figure that sets this route apart, shown on the selector. */
  fact: string;
  description: string;
  points: string[];
  note: string;
};

const plans: SubscriptionPlan[] = [
  {
    type: "individual",
    name: "Individual",
    audience: "For professionals",
    fact: "One digital copy by email",
    description:
      "Licensed professionals can receive the magazine free of charge.",
    points: [
      "Free for licensed professionals",
      "Issues and news by email",
      "Cancel at any time",
    ],
    note: "Free delivery by email.",
  },
  {
    type: "salon",
    name: "Salon",
    audience: "For salons",
    fact: "3–20 copies per issue",
    description: "Printed copies for your salon.",
    points: [
      "3, 5, 10, or 20 copies per issue",
      "Distribution partner after approval",
      "Listed in the distribution directory",
    ],
    note: "Once approved, your salon is listed in the magazine’s distribution directory.",
  },
  {
    type: "school",
    name: "School / company",
    audience: "For schools and clinics",
    fact: "25–250 copies per issue",
    description:
      "Printed copies for beauty schools, brands, distributors and clinics.",
    points: [
      "25 to 250 copies per issue",
      "Delivery to one address",
      "Listed in the distribution directory",
    ],
    note: "Once approved, your organization is listed in the magazine’s distribution directory.",
  },
];

/** Availability affects the whole offer, including its selector and details. */
export function getSubscriptionPlans(digitalEnabled: boolean): SubscriptionPlan[] {
  return plans.map((plan) => plan.type === "individual" && !digitalEnabled ? {
    ...plan,
    fact: "Email delivery paused",
    description: "Individual email subscriptions are not currently available.",
    points: [
      "Salons can request 3–20 printed copies per issue",
      "Schools and companies can request 25–250 printed copies per issue",
      "Print requests are reviewed by the editorial desk",
    ],
    note: "Choose a printed format if you are requesting copies for an organization.",
  } : plan).sort((a, b) =>
    Number(a.type === "individual" && !digitalEnabled) -
    Number(b.type === "individual" && !digitalEnabled),
  );
}

export function getSubscriptionReadingAction(hasEdition: boolean) {
  return hasEdition
    ? { href: "/current-issue", label: "See the current issue" }
    : { href: "/articles", label: "Read the latest stories" };
}
