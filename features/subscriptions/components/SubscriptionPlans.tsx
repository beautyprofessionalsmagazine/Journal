"use client";

import { useState } from "react";
import { Button } from "@/shared/components/ui";
import { getSubscriptionPlans } from "../copy/public";
import { createSubscriptionDrafts, updateSubscriptionDrafts } from "../lib/form-state";

import { DigitalUnavailableNotice } from "@/features/subscriptions/components/DigitalUnavailableNotice";
import { SubscriptionForm } from "@/features/subscriptions/components/SubscriptionForm";
import {
  digitalSubscriptionsEnabled,
  type SubscriptionType,
} from "@/features/subscriptions/types/subscription";

export function SubscriptionPlans() {
  const [activeType, setActiveType] = useState<SubscriptionType>(
    digitalSubscriptionsEnabled ? "individual" : "salon",
  );
  const [formKey, setFormKey] = useState(0);
  const [drafts, setDrafts] = useState(createSubscriptionDrafts);
  const orderedPlans = getSubscriptionPlans(digitalSubscriptionsEnabled);
  const activePlan = orderedPlans.find((plan) => plan.type === activeType) ?? orderedPlans[0];
  const isDigitalPaused =
    activePlan.type === "individual" && !digitalSubscriptionsEnabled;

  return (
    <div className="min-w-0">
      <div className="mb-5 border-b border-[var(--border-subtle)] pb-4">
        <h2 className="[font-family:var(--font-editorial-title)] text-[clamp(1.9rem,3.5vw,2.85rem)] font-normal leading-[1.12] tracking-[-0.025em]">
          Choose your format
        </h2>
      </div>

      <div aria-label="Subscription types" className="flex flex-wrap gap-2" role="tablist">
        {orderedPlans.map((plan, index) => {
          const isActive = plan.type === activeType;
          const paused = plan.type === "individual" && !digitalSubscriptionsEnabled;
          return (
            <Button
              aria-controls="subscription-panel"
              aria-selected={isActive}
              id={`subscription-tab-${plan.type}`}
              key={plan.type}
              onClick={() => setActiveType(plan.type)}
              onKeyDown={(event) => {
                let next = index;
                if (event.key === "ArrowRight") next = (index + 1) % orderedPlans.length;
                else if (event.key === "ArrowLeft") next = (index + orderedPlans.length - 1) % orderedPlans.length;
                else if (event.key === "Home") next = 0;
                else if (event.key === "End") next = orderedPlans.length - 1;
                else return;
                event.preventDefault();
                setActiveType(orderedPlans[next].type);
                document.getElementById(`subscription-tab-${orderedPlans[next].type}`)?.focus();
              }}
              role="tab"
              tabIndex={isActive ? 0 : -1}
              variant="pill"
            >
              {plan.name}{paused ? " · Paused" : ""}
            </Button>
          );
        })}
      </div>

      <div
        aria-labelledby={`subscription-tab-${activePlan.type}`}
        className="grid gap-6 pt-5 lg:grid-cols-[0.62fr_1.38fr] lg:items-start lg:gap-12 lg:pt-8"
        id="subscription-panel"
        role="tabpanel"
        tabIndex={-1}
      >
        <div className="lg:sticky lg:top-32">
          <p className="text-lg leading-7 text-[var(--text-primary)]">
            {activePlan.fact}. {isDigitalPaused ? activePlan.description : "Free; requests reviewed by the editorial desk."}
          </p>
          <details className="mt-3 border-y border-[var(--border-subtle)] py-3">
            <summary className="cursor-pointer text-sm font-medium text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-4">
              {isDigitalPaused ? "Available print alternatives" : "Delivery and distribution details"}
            </summary>
            <div className="pt-3 text-base leading-7 text-[var(--text-muted)]">
              <p>{activePlan.description}</p>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                {activePlan.points.map((point) => <li key={point}>{point}</li>)}
              </ul>
              <p className="mt-3">{activePlan.note}</p>
            </div>
          </details>
        </div>

        <div className="min-w-0 border border-black/18 bg-[var(--color-pearl)] p-[clamp(1.25rem,3vw,3rem)]">
          {isDigitalPaused ? (
            <DigitalUnavailableNotice
              onChoosePrint={() => setActiveType("salon")}
            />
          ) : (
            <SubscriptionForm
              key={`${activePlan.type}-${formKey}`}
              values={drafts[activePlan.type]}
              onValuesChange={(values) => setDrafts((current) => updateSubscriptionDrafts(current, activePlan.type, values))}
              onReset={() => {
                setDrafts(createSubscriptionDrafts());
                setFormKey((current) => current + 1);
              }}
              type={activePlan.type}
            />
          )}
        </div>
      </div>
    </div>
  );
}
