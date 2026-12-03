"use client";

import { Checkbox } from "@/shared/components/ui/Checkbox";

import { AlertCircle, Check, Send } from "lucide-react";
import { useActionState, useMemo, useState } from "react";

import { createSubscriptionAction } from "@/features/subscriptions/server/subscription-actions";
import {
  emptySubscriptionFormValues,
  initialSubscriptionFormState,
  organizationTypeLabels,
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
  /** Remounts the form so the action state and every field start clean. */
  onReset: () => void;
};

const submitLabels: Record<SubscriptionType, string> = {
  individual: "Отправить заявку",
  salon: "Заказать для салона",
  school: "Заказать тираж",
};

export function SubscriptionForm({ type, onReset }: SubscriptionFormProps) {
  const action = useMemo(
    () => createSubscriptionAction.bind(null, type),
    [type],
  );
  const [state, formAction, isPending] = useActionState(
    action,
    initialSubscriptionFormState,
  );
  const [values, setValues] = useState<SubscriptionFormValues>(
    emptySubscriptionFormValues,
  );
  const [touched, setTouched] = useState<
    Partial<Record<keyof SubscriptionFormValues, boolean>>
  >({});

  const isOrganization = type !== "individual";
  const copiesOptions =
    type === "salon" ? salonCopiesOptions : schoolCopiesOptions;

  function updateField<Key extends keyof SubscriptionFormValues>(
    field: Key,
    value: SubscriptionFormValues[Key],
  ) {
    setValues((current) => ({ ...current, [field]: value }));
    setTouched((current) => ({ ...current, [field]: true }));
  }

  function getError(field: keyof SubscriptionFormValues) {
    return touched[field] ? undefined : state.fieldErrors[field];
  }

  if (state.status === "success") {
    return (
      <div className="bg-white p-[clamp(1.5rem,4vw,3rem)]" role="status">
        <span className="inline-flex size-11 items-center justify-center border border-black bg-black text-white">
          <Check aria-hidden="true" size={20} strokeWidth={2} />
        </span>
        <h3 className="mt-6 [font-family:var(--font-editorial-title)] text-[clamp(2rem,4vw,3rem)] font-bold leading-[0.95]">
          Заявка получена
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
          Отправить ещё заявку
        </Button>
      </div>
    );
  }

  return (
    <form action={formAction} className="min-w-0" noValidate>
      <div className="mb-8 flex items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="editorial-kicker text-[var(--text-muted)]">Шаг 2</p>
          <h3 className="mt-1 [font-family:var(--font-editorial-title)] text-[clamp(1.9rem,3vw,2.6rem)] font-bold leading-none tracking-[-0.03em]">
            Данные для доставки
          </h3>
        </div>
        <p className="hidden text-xs text-[var(--text-muted)] sm:block">
          * Обязательно
        </p>
      </div>
      {state.status === "error" && state.message ? (
        <div
          className="mb-7 flex items-start gap-3 border border-red-700 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-1 shrink-0" size={18} />
          <p>{state.message}</p>
        </div>
      ) : null}

      <fieldset className="min-w-0 border-0 p-0" disabled={isPending}>
        <legend className="sr-only">
          {isOrganization ? "Организация" : "Ваши данные"}
        </legend>

        <FieldsetHeading
          label={isOrganization ? "Организация" : "Специалист"}
        />

        <div className="grid gap-5 md:grid-cols-2">
          {isOrganization ? (
            <>
              <FormField
                error={getError("organizationName")}
                id="subscription-organization-name"
                label={type === "salon" ? "Название салона" : "Название организации"}
                required
              >
                <input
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
                label="Контактное лицо"
                required
              >
                <input
                  aria-invalid={Boolean(getError("contactPerson"))}
                  autoComplete="name"
                  className="input-control"
                  id="subscription-contact-person"
                  name="contactPerson"
                  onChange={(event) =>
                    updateField("contactPerson", event.target.value)
                  }
                  placeholder="Имя и фамилия"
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
                label="Имя"
                required
              >
                <input
                  aria-invalid={Boolean(getError("firstName"))}
                  autoComplete="given-name"
                  className="input-control"
                  id="subscription-first-name"
                  name="firstName"
                  onChange={(event) =>
                    updateField("firstName", event.target.value)
                  }
                  placeholder="Имя"
                  required
                  value={values.firstName}
                />
              </FormField>

              <FormField
                error={getError("lastName")}
                id="subscription-last-name"
                label="Фамилия"
                required
              >
                <input
                  aria-invalid={Boolean(getError("lastName"))}
                  autoComplete="family-name"
                  className="input-control"
                  id="subscription-last-name"
                  name="lastName"
                  onChange={(event) =>
                    updateField("lastName", event.target.value)
                  }
                  placeholder="Фамилия"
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
                ? "Адрес для уведомлений о заявке и доставке."
                : undefined
            }
            id="subscription-email"
            label="Эл. почта"
            required
          >
            <input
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
              label="Профессия"
              required
            >
              <input
                aria-invalid={Boolean(getError("profession"))}
                className="input-control"
                id="subscription-profession"
                list="subscription-profession-options"
                name="profession"
                onChange={(event) =>
                  updateField("profession", event.target.value)
                }
                placeholder="Стилист, косметолог, мастер маникюра…"
                required
                value={values.profession}
              />
              <datalist id="subscription-profession-options">
                <option value="Стилист по волосам" />
                <option value="Барбер" />
                <option value="Колорист" />
                <option value="Косметолог" />
                <option value="Мастер маникюра" />
                <option value="Визажист" />
                <option value="Лэшмейкер" />
                <option value="Массажист" />
                <option value="Владелец салона" />
                <option value="Преподаватель" />
              </datalist>
            </FormField>
          ) : null}

          {type === "school" ? (
            <FormField
              error={getError("organizationType")}
              id="subscription-organization-type"
              label="Тип организации"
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
                  label: organizationTypeLabels[value],
                  value,
                }))}
                placeholder="Тип организации"
                required
                value={values.organizationType}
              />
            </FormField>
          ) : null}
        </div>

        <FieldsetHeading
          className="mt-10"
          label={isOrganization ? "Адрес доставки" : "Почтовый адрес"}
        />

        <div className="grid gap-5 md:grid-cols-2">
          <FormField
            className="md:col-span-2"
            error={getError("addressLine1")}
            id="subscription-address-line1"
            label="Улица и дом"
            required
          >
            <input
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
            help="Квартира, офис или этаж."
            id="subscription-address-line2"
            label="Квартира, офис"
          >
            <input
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
            label="Город"
            required
          >
            <input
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
              label="Штат"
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
                placeholder="Выберите штат"
                required
                value={values.state}
              />
            </FormField>

            <FormField
              error={getError("zipCode")}
              id="subscription-zip"
              label="ZIP-код"
              required
            >
              <input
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
            <FieldsetHeading className="mt-10" label="Экземпляров на выпуск" />
            <div className="grid gap-5 md:grid-cols-2">
              <FormField
                error={getError("copies")}
                help={
                  type === "salon"
                    ? "Экземпляры каждого нового выпуска для вашего салона."
                    : "Тиражи для школ, брендов, дистрибьюторов и клиник."
                }
                id="subscription-copies"
                label="Количество экземпляров"
                required
              >
                <Select
                  ariaDescribedBy={
                    getError("copies") ? "subscription-copies-error" : undefined
                  }
                  id="subscription-copies"
                  invalid={Boolean(getError("copies"))}
                  name="copies"
                  onChange={(value) => updateField("copies", value)}
                  options={copiesOptions.map((count) => ({
                    label: `${count} copies`,
                    value: String(count),
                  }))}
                  placeholder="Количество"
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
              Согласен получать Beauty Professionals Magazine и новости по электронной почте.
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
            <p className="mt-2 text-xs leading-5 text-[var(--text-muted)]">
              По желанию — новости журнала.
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button
            className="min-w-56"
            isLoading={isPending}
            loadingLabel="Отправка…"
            size="lg"
            type="submit"
          >
            <Send aria-hidden="true" size={16} />
            {submitLabels[type]}
          </Button>
          <p className="[font-family:var(--font-editorial-body-sans)] text-xs italic text-[var(--text-muted)]">
            Подписка бесплатна. Заявки рассматривает редакция.
          </p>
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
