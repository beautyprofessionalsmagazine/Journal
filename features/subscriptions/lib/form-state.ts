import {
  emptySubscriptionFormValues,
  subscriptionTypeValues,
  type SubscriptionFormState,
  type SubscriptionFormValues,
  type SubscriptionType,
} from "../types/subscription";

export type SubscriptionDrafts = Record<SubscriptionType, SubscriptionFormValues>;

const commonFields = [
  "firstName", "lastName", "email", "profession", "contactPerson",
  "addressLine1", "addressLine2", "city", "state", "zipCode", "emailConsent",
] as const;

export function createSubscriptionDrafts(): SubscriptionDrafts {
  return {
    individual: { ...emptySubscriptionFormValues },
    salon: { ...emptySubscriptionFormValues },
    school: { ...emptySubscriptionFormValues },
  };
}

/** Contact/address details travel with the reader; package and organization choices stay per format. */
export function updateSubscriptionDrafts(
  drafts: SubscriptionDrafts,
  type: SubscriptionType,
  values: SubscriptionFormValues,
): SubscriptionDrafts {
  const next = { ...drafts, [type]: values };
  for (const other of subscriptionTypeValues) {
    if (other === type) continue;
    next[other] = { ...drafts[other] };
    for (const field of commonFields) {
      Object.assign(next[other], { [field]: values[field] });
    }
  }
  return next;
}

/** A correction hides only an error for an older value, never a later response. */
export function getCurrentSubscriptionError(
  state: SubscriptionFormState,
  values: SubscriptionFormValues,
  field: keyof SubscriptionFormValues,
) {
  return state.submittedValues?.[field] === values[field]
    ? state.fieldErrors[field]
    : undefined;
}
