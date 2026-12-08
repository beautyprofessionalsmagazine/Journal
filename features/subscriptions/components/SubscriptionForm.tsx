"use client";

import { publicOrganizationLabels } from "../copy/public";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
import { Checkbox } from "@/shared/components/ui/Checkbox";

import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { useActionState, useEffect, useMemo, useRef } from "react";
import { getCurrentSubscriptionError } from "../lib/form-state";

import { createSubscriptionAction } from "@/features/subscriptions/server/subscription-actions";
import {
  initialSubscriptionFormState,
  salonCopiesOptions,
  schoolCopiesOptions,
  schoolOrganizationTypeValues,
  type SubscriptionFormValues,
  type SubscriptionType,
} from "@/features/subscriptions/types/subscription";
import { usStateSelectOptions } from "@/shared/config/us-states";
import { Button, FormField, Select } from "@/shared/components/ui";

type SubscriptionFormProps = {
  type: SubscriptionType;
  values: SubscriptionFormValues;
  onValuesChange: (values: SubscriptionFormValues) => void;
  /** Explicitly clears drafts and action state after a successful request. */
  onReset: () => void;
};

const submitLabels: Record<SubscriptionType, string> = {
  individual: "Submit request",
  salon: "Request salon copies",
  school: "Request printed copies",
};

export function SubscriptionForm({ type, values, onValuesChange, onReset }: SubscriptionFormProps) {
  const action = useMemo(
    () => createSubscriptionAction.bind(null, type),
    [type],
  );
  const [state, formAction, isPending] = useActionState(
    action,
    initialSubscriptionFormState,
  );
  const summaryRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.status !== "error") return;
    const frame = requestAnimationFrame(() => {
      summaryRef.current?.focus({ preventScroll: true });
      summaryRef.current?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [state]);

  const isOrganization = type !== "individual";
  const copiesOptions =
    type === "salon" ? salonCopiesOptions : schoolCopiesOptions;

  function updateField<Key extends keyof SubscriptionFormValues>(
    field: Key,
    value: SubscriptionFormValues[Key],
  ) {
    onValuesChange({ ...values, [field]: value });
  }

  function getError(field: keyof SubscriptionFormValues) {
    return getCurrentSubscriptionError(state, values, field);
  }

  function describedBy(field: keyof SubscriptionFormValues, id: string, hasHelp = false) {
    return getError(field) ? `${id}-error` : hasHelp ? `${id}-help` : undefined;
  }
  const errors = Object.entries(state.fieldErrors).filter(([field]) =>
    getError(field as keyof SubscriptionFormValues),
  );

  if (state.status === "success") {
    return (
      <div className="bg-[var(--surface-default)] p-[clamp(1.5rem,4vw,3rem)]" role="status">
        <span className="inline-flex size-11 items-center justify-center border border-black bg-black text-white">
          <EditorialIcon name="check" size={22} />
        </span>
        <h3 className="mt-6 [font-family:var(--font-editorial-title)] text-[clamp(2rem,4vw,3rem)] font-bold leading-[0.95]">
          Request received
        </h3>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[var(--text-muted)]">
          {state.message}
        </p>
        <Button
          className="mt-7"
          onClick={onReset}
          size="lg"
          variant="secondary"
        >
          Submit another request
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="min-w-0" noValidate>
      <div className="mb-8 flex items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <h3 className="mt-1 [font-family:var(--font-editorial-title)] text-[clamp(1.9rem,3vw,2.6rem)] font-normal leading-[1.1] tracking-[-0.03em]">
            Delivery details
          </h3>
        </div>
        <p className="hidden text-xs text-[var(--text-muted)] sm:block">
          * Required
        </p>
      </div>
      {state.status === "error" && state.message ? (
        <div
          className="mb-7 scroll-mt-24 border border-red-700 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900 focus:outline-2 focus:outline-offset-4"
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          aria-label="Request needs correction"
        >
          <p>{state.message}</p>
          {errors.length ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {errors.map(([field, message]) => (
                <li key={field}>
                  <a className="underline underline-offset-4" href={`#${fieldIds[field as keyof SubscriptionFormValues]}`} onClick={(event) => {
                    event.preventDefault();
                    const input = document.getElementById(fieldIds[field as keyof SubscriptionFormValues]);
                    input?.focus({ preventScroll: true });
                    input?.scrollIntoView({ block: "center", behavior: "instant" });
                  }}>{message}</a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <fieldset className="min-w-0 border-0 p-0" disabled={isPending}>
        <legend className="sr-only">
          {isOrganization ? "Organization" : "Your details"}
        </legend>

        <FieldsetHeading
          label={isOrganization ? "Organization" : "Professional"}
        />

        <div className="grid gap-5 md:grid-cols-2">
          {isOrganization ? (
            <>
              <FormField
                error={getError("organizationName")}
                id="subscription-organization-name"
                label={type === "salon" ? "Salon name" : "Organization name"}
                required
              >
                <input
                  aria-describedby={describedBy("organizationName", "subscription-organization-name")}
                  aria-invalid={Boolean(getError("organizationName"))}
                  autoComplete="organization"
                  className="input-control"
                  id="subscription-organization-name"
                  name="organizationName"
                  onChange={(event) =>
                    updateField("organizationName", event.target.value)
                  }
                  placeholder={
                    type === "salon" ? "Bella Beauty Salon" : "Luxury Med Spa"
                  }
                  required
                  value={values.organizationName}
                />
              </FormField>

              <FormField
                error={getError("contactPerson")}
                id="subscription-contact-person"
                label="Contact person"
                required
              >
                <input
                  aria-describedby={describedBy("contactPerson", "subscription-contact-person")}
                  aria-invalid={Boolean(getError("contactPerson"))}
                  autoComplete="name"
                  className="input-control"
                  id="subscription-contact-person"
                  name="contactPerson"
                  onChange={(event) =>
                    updateField("contactPerson", event.target.value)
                  }
                  placeholder="Full name"
                  required
                  value={values.contactPerson}
                />
              </FormField>
            </>
          ) : (
            <>
              <FormField
                error={getError("firstName")}
                id="subscription-first-name"
                label="First name"
                required
              >
                <input
                  aria-describedby={describedBy("firstName", "subscription-first-name")}
                  aria-invalid={Boolean(getError("firstName"))}
                  autoComplete="given-name"
                  className="input-control"
                  id="subscription-first-name"
                  name="firstName"
                  onChange={(event) =>
                    updateField("firstName", event.target.value)
                  }
                  placeholder="First name"
                  required
                  value={values.firstName}
                />
              </FormField>

              <FormField
                error={getError("lastName")}
                id="subscription-last-name"
                label="Last name"
                required
              >
                <input
                  aria-describedby={describedBy("lastName", "subscription-last-name")}
                  aria-invalid={Boolean(getError("lastName"))}
                  autoComplete="family-name"
                  className="input-control"
                  id="subscription-last-name"
                  name="lastName"
                  onChange={(event) =>
                    updateField("lastName", event.target.value)
                  }
                  placeholder="Last name"
                  required
                  value={values.lastName}
                />
              </FormField>
            </>
          )}

          <FormField
            error={getError("email")}
            help={
              isOrganization
                ? "We use this address for request and delivery updates."
                : undefined
            }
            id="subscription-email"
            label="Email"
            required
          >
            <input
              aria-describedby={describedBy("email", "subscription-email", isOrganization)}
                  aria-invalid={Boolean(getError("email"))}
              autoComplete="email"
              className="input-control"
              id="subscription-email"
              name="email"
              onChange={(event) => updateField("email", event.target.value)}
              placeholder="name@example.com"
              required
              type="email"
              value={values.email}
            />
          </FormField>

          {type === "individual" ? (
            <FormField
              error={getError("profession")}
              id="subscription-profession"
              label="Profession"
              required
            >
              <input
                aria-describedby={describedBy("profession", "subscription-profession")}
                  aria-invalid={Boolean(getError("profession"))}
                className="input-control"
                id="subscription-profession"
                list="subscription-profession-options"
                name="profession"
                onChange={(event) =>
                  updateField("profession", event.target.value)
                }
                placeholder="Hair stylist, esthetician, nail technician…"
                required
                value={values.profession}
              />
              <datalist id="subscription-profession-options">
                <option value="Hair stylist" />
                <option value="Barber" />
                <option value="Colorist" />
                <option value="Esthetician" />
                <option value="Nail technician" />
                <option value="Makeup artist" />
                <option value="Lash artist" />
                <option value="Massage therapist" />
                <option value="Salon owner" />
                <option value="Educator" />
              </datalist>
            </FormField>
          ) : null}

          {type === "school" ? (
            <FormField
              error={getError("organizationType")}
              id="subscription-organization-type"
              label="Organization type"
              required
            >
              <Select
                ariaDescribedBy={
                  getError("organizationType")
                    ? "subscription-organization-type-error"
                    : undefined
                }
                id="subscription-organization-type"
                invalid={Boolean(getError("organizationType"))}
                name="organizationType"
                onChange={(value) => updateField("organizationType", value)}
                options={schoolOrganizationTypeValues.map((value) => ({
                  label: publicOrganizationLabels[value],
                  value,
                }))}
                placeholder="Organization type"
                required
                value={values.organizationType}
              />
            </FormField>
          ) : null}
        </div>

        <FieldsetHeading
          className="mt-10"
          label={isOrganization ? "Delivery address" : "Mailing address"}
        />

        <div className="grid gap-5 md:grid-cols-2">
          <FormField
            className="md:col-span-2"
            error={getError("addressLine1")}
            id="subscription-address-line1"
            label="Street address"
            required
          >
            <input
              aria-describedby={describedBy("addressLine1", "subscription-address-line1")}
                  aria-invalid={Boolean(getError("addressLine1"))}
              autoComplete="address-line1"
              className="input-control"
              id="subscription-address-line1"
              name="addressLine1"
              onChange={(event) =>
                updateField("addressLine1", event.target.value)
              }
              placeholder="1200 Wilshire Blvd"
              required
              value={values.addressLine1}
            />
          </FormField>

          <FormField
            className="md:col-span-2"
            error={getError("addressLine2")}
            help="Apartment, suite or floor."
            id="subscription-address-line2"
            label="Apartment or suite"
          >
            <input
              aria-describedby={describedBy("addressLine2", "subscription-address-line2", true)}
              aria-invalid={Boolean(getError("addressLine2"))}
              autoComplete="address-line2"
              className="input-control"
              id="subscription-address-line2"
              name="addressLine2"
              onChange={(event) =>
                updateField("addressLine2", event.target.value)
              }
              placeholder="Suite 400"
              value={values.addressLine2}
            />
          </FormField>

          <FormField
            error={getError("city")}
            id="subscription-city"
            label="City"
            required
          >
            <input
              aria-describedby={describedBy("city", "subscription-city")}
                  aria-invalid={Boolean(getError("city"))}
              autoComplete="address-level2"
              className="input-control"
              id="subscription-city"
              name="city"
              onChange={(event) => updateField("city", event.target.value)}
              placeholder="Los Angeles"
              required
              value={values.city}
            />
          </FormField>

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              error={getError("state")}
              id="subscription-state"
              label="State"
              required
            >
              <Select
                ariaDescribedBy={
                  getError("state") ? "subscription-state-error" : undefined
                }
                id="subscription-state"
                invalid={Boolean(getError("state"))}
                name="state"
                onChange={(value) => updateField("state", value)}
                options={usStateSelectOptions}
                placeholder="Select a state"
                required
                value={values.state}
              />
            </FormField>

            <FormField
              error={getError("zipCode")}
              id="subscription-zip"
              label="ZIP code"
              required
            >
              <input
                aria-describedby={describedBy("zipCode", "subscription-zip")}
                  aria-invalid={Boolean(getError("zipCode"))}
                autoComplete="postal-code"
                className="input-control"
                id="subscription-zip"
                inputMode="numeric"
                name="zipCode"
                onChange={(event) => updateField("zipCode", event.target.value)}
                placeholder="90017"
                required
                value={values.zipCode}
              />
            </FormField>
          </div>
        </div>

        {isOrganization ? (
          <>
            <FieldsetHeading className="mt-10" label="Copies per issue" />
            <div className="grid gap-5 md:grid-cols-2">
              <FormField
                error={getError("copies")}
                help={
                  type === "salon"
                    ? "Copies of each new issue for your salon."
                    : "Printed copies for schools, brands, distributors and clinics."
                }
                id="subscription-copies"
                label="Number of copies"
                required
              >
                <Select
                  ariaDescribedBy={
                    describedBy("copies", "subscription-copies", true)
                  }
                  id="subscription-copies"
                  invalid={Boolean(getError("copies"))}
                  name="copies"
                  onChange={(value) => updateField("copies", value)}
                  options={copiesOptions.map((count) => ({
                    label: `${count} copies`,
                    value: String(count),
                  }))}
                  placeholder="Quantity"
                  required
                  value={values.copies}
                />
              </FormField>
            </div>
          </>
        ) : null}

        <div className="mt-10 border-t border-black/15 pt-7">
          <label
            className="flex cursor-pointer items-start gap-3 text-sm leading-6 text-black/70"
            htmlFor="subscription-email-consent"
          >
            <Checkbox
              aria-describedby={describedBy("emailConsent", "subscription-email-consent", true)}
                  aria-invalid={Boolean(getError("emailConsent"))}
              checked={values.emailConsent}
              className="mt-0.5 size-5 shrink-0 accent-black"
              id="subscription-email-consent"
              name="emailConsent"
              onChange={(event) =>
                updateField("emailConsent", event.target.checked)
              }
              required={type === "individual"}
            />
            <span>
              I agree to receive Beauty Professionals Magazine and related news
              by email.
              {type === "individual" ? (
                <span aria-hidden="true"> *</span>
              ) : (
                <span className="text-[var(--text-muted)]"> (optional)</span>
              )}
            </span>
          </label>
          {getError("emailConsent") ? (
            <p
              className="mt-2 text-xs leading-5 text-red-700"
              id="subscription-email-consent-error"
              role="alert"
            >
              {getError("emailConsent")}
            </p>
          ) : (
            <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]" id="subscription-email-consent-help">
              {type === "individual" ? "Required for email delivery." : "Optional — send me magazine news."}
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button
            className="min-w-56"
            feedback={state.status}
            feedbackLabel={state.message}
            isLoading={isPending}
            loadingLabel="Sending…"
            size="lg"
            type="submit"
          >
            <EditorialIcon name="send" size={20} />
            {submitLabels[type]}
          </Button>
          <HelpPopover title="About printed copies">Printed copies are free. Requests are reviewed by the editorial desk.</HelpPopover>
        </div>
      </fieldset>
    </form>
  );
}

type FieldsetHeadingProps = {
  label: string;
  className?: string;
};

function FieldsetHeading({ label, className }: FieldsetHeadingProps) {
  return (
    <p
      className={`editorial-kicker mb-5 border-b border-black/15 pb-3 text-[var(--text-muted)] ${className ?? ""}`}
    >
      {label}
    </p>
  );
}

const fieldIds: Record<keyof SubscriptionFormValues, string> = {
  firstName: "subscription-first-name",
  lastName: "subscription-last-name",
  email: "subscription-email",
  profession: "subscription-profession",
  organizationName: "subscription-organization-name",
  contactPerson: "subscription-contact-person",
  organizationType: "subscription-organization-type",
  addressLine1: "subscription-address-line1",
  addressLine2: "subscription-address-line2",
  city: "subscription-city",
  state: "subscription-state",
  zipCode: "subscription-zip",
  copies: "subscription-copies",
  emailConsent: "subscription-email-consent",
};
