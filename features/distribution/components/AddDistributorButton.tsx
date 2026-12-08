"use client";

import { AlertCircle, Check, Plus, X, Building2, MapPin, Mail, Package } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { createDistributorAction } from "@/features/subscriptions/server/subscription-actions";
import {
  emptyDistributorFormValues,
  initialDistributorFormState,
  organizationTypeLabels,
  organizationTypeValues,
} from "@/features/subscriptions/types/subscription";
import { usStateSelectOptions } from "@/shared/config/us-states";
import { Button, FormField, Select } from "@/shared/components/ui";

const organizationTypeOptions = organizationTypeValues.map((value) => ({
  label: organizationTypeLabels[value],
  value,
}));

export function AddDistributorButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <Button
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
        size="lg"
        variant="primary"
      >
        <Plus aria-hidden="true" size={15} />
        Добавить дистрибьютора
      </Button>
      {isOpen ? (
        <AddDistributorDialog onClose={() => setIsOpen(false)} />
      ) : null}
    </>
  );
}

function AddDistributorDialog({ onClose }: { onClose: () => void }) {
  const [state, formAction, isPending] = useActionState(
    createDistributorAction,
    initialDistributorFormState,
  );
  const [values, setValues] = useState(emptyDistributorFormValues);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstFieldRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog?.showModal();
    firstFieldRef.current?.focus();
    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    };
  }, [onClose]);

  // A successful save clears the form so the desk can type the next address.
  const [lastState, setLastState] = useState(state);

  if (state !== lastState) {
    setLastState(state);

    if (state.status === "success") {
      setValues(emptyDistributorFormValues);
    }
  }

  function updateField(field: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  /**
   * The admin header animates in with a `transform`, which would make it the
   * containing block for a `fixed` overlay and clip the dialog to the header.
   * Rendering into `document.body` keeps the overlay covering the viewport.
   */
  return createPortal(
    <dialog
      ref={dialogRef}
      aria-labelledby="add-distributor-heading"
      className="distributor-dialog admin-workspace m-auto max-h-[calc(100dvh-2rem)] w-[min(calc(100%_-_2rem),36rem)] overflow-y-auto border border-black bg-white p-0 backdrop:bg-black/45"
      onCancel={(event) => {
        event.preventDefault();
        if (
          !isPending &&
          !dialogRef.current?.querySelector(
            '[role="combobox"][aria-expanded="true"]',
          )
        )
          onClose();
      }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-black px-5 py-4">
        <div>
          <p className="editorial-kicker text-[var(--text-muted)]">
            Распространение
          </p>
          <h2
            className="mt-1 font-sans text-xl font-semibold leading-tight"
            id="add-distributor-heading"
          >
            Добавить на карту
          </h2>

        </div>
        <Button
          aria-label="Закрыть"
          className="shrink-0"
          onClick={onClose}
          variant="icon"
        >
          <X aria-hidden="true" size={18} />
        </Button>
      </div>

      <form action={formAction} className="p-5" noValidate>
        {state.message ? (
          <div
            className={`mb-5 flex items-start gap-3 border px-4 py-3 text-sm leading-6 ${
              state.status === "success"
                ? "border-black bg-black/[0.04] text-black"
                : "border-red-700 bg-red-50 text-red-900"
            }`}
            role="alert"
          >
            {state.status === "success" ? (
              <Check aria-hidden="true" className="mt-1 shrink-0" size={16} />
            ) : (
              <AlertCircle
                aria-hidden="true"
                className="mt-1 shrink-0"
                size={16}
              />
            )}
            <p>{state.message}</p>
          </div>
        ) : null}

        <fieldset className="grid gap-4 border-0 p-0" disabled={isPending}>
          <legend className="sr-only">Сведения о дистрибьюторе</legend>
          <h3 className="distributor-form-section"><Building2 size={19}/>Организация</h3>

          <FormField
            error={state.fieldErrors.organizationName}

            id="add-distributor-name"
            label="Название организации"
            required
          >
            <input
              aria-invalid={Boolean(state.fieldErrors.organizationName)}
              className="input-control"
              id="add-distributor-name"
              name="organizationName"
              onChange={(event) =>
                updateField("organizationName", event.target.value)
              }
              placeholder="Maison Beauty Studio"
              ref={firstFieldRef}
              required
              value={values.organizationName}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              error={state.fieldErrors.organizationType}

              id="add-distributor-organization-type"
              label="Тип организации"
              required
            >
              <Select
                id="add-distributor-organization-type"
                invalid={Boolean(state.fieldErrors.organizationType)}
                name="organizationType"
                onChange={(value) => updateField("organizationType", value)}
                options={organizationTypeOptions}
                placeholder="Выберите тип"
                required
                value={values.organizationType}
              />
            </FormField>

            <FormField
              error={state.fieldErrors.copies}
              help="Можно заполнить позже."
              id="add-distributor-copies"
              label="Экземпляров на выпуск"
            >
              <input
                aria-invalid={Boolean(state.fieldErrors.copies)}
                className="input-control"
                id="add-distributor-copies"
                inputMode="numeric"
                name="copies"
                onChange={(event) => updateField("copies", event.target.value)}
                placeholder="10"
                value={values.copies}
              />
            </FormField>
          </div>

          <h3 className="distributor-form-section"><Mail size={19}/>Контакты</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              error={state.fieldErrors.contactPerson}
              id="add-distributor-contact"
              label="Контактное лицо"
            >
              <input
                className="input-control"
                id="add-distributor-contact"
                name="contactPerson"
                onChange={(event) =>
                  updateField("contactPerson", event.target.value)
                }
                placeholder="Dana Reyes"
                value={values.contactPerson}
              />
            </FormField>

            <FormField
              error={state.fieldErrors.email}
              id="add-distributor-email"
              label="Эл. почта"
              required
            >
              <input
                aria-invalid={Boolean(state.fieldErrors.email)}
                className="input-control"
                id="add-distributor-email"
                name="email"
                onChange={(event) => updateField("email", event.target.value)}
                placeholder="desk@example.com"
                required
                type="email"
                value={values.email}
              />
            </FormField>
          </div>

          <h3 className="distributor-form-section"><MapPin size={19}/>Доставка</h3>
          <FormField
            error={state.fieldErrors.addressLine1}
            id="add-distributor-address-line1"
            label="Улица и дом"
            required
          >
            <input
              aria-invalid={Boolean(state.fieldErrors.addressLine1)}
              className="input-control"
              id="add-distributor-address-line1"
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
            error={state.fieldErrors.addressLine2}
            id="add-distributor-address-line2"
            label="Квартира, офис"
          >
            <input
              className="input-control"
              id="add-distributor-address-line2"
              name="addressLine2"
              onChange={(event) =>
                updateField("addressLine2", event.target.value)
              }
              placeholder="Suite 400"
              value={values.addressLine2}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              error={state.fieldErrors.city}
              id="add-distributor-city"
              label="Город"
              required
            >
              <input
                aria-invalid={Boolean(state.fieldErrors.city)}
                className="input-control"
                id="add-distributor-city"
                name="city"
                onChange={(event) => updateField("city", event.target.value)}
                placeholder="Los Angeles"
                required
                value={values.city}
              />
            </FormField>

            <FormField
              error={state.fieldErrors.state}
              id="add-distributor-state"
              label="Штат"
              required
            >
              <Select
                id="add-distributor-state"
                invalid={Boolean(state.fieldErrors.state)}
                name="state"
                onChange={(value) => updateField("state", value)}
                options={usStateSelectOptions}
                placeholder="Штат"
                required
                value={values.state}
              />
            </FormField>

            <FormField
              error={state.fieldErrors.zipCode}
              id="add-distributor-zip"
              label="ZIP-код"
              required
            >
              <input
                aria-invalid={Boolean(state.fieldErrors.zipCode)}
                className="input-control"
                id="add-distributor-zip"
                inputMode="numeric"
                name="zipCode"
                onChange={(event) => updateField("zipCode", event.target.value)}
                placeholder="90017"
                required
                value={values.zipCode}
              />
            </FormField>
          </div>
        </fieldset>

        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button onClick={onClose} size="lg" type="button" variant="secondary">
            Закрыть
          </Button>

          <Button
            feedback={state.status}
            feedbackLabel={state.message}
            isLoading={isPending}
            loadingLabel="Добавление…"
            size="lg"
            type="submit"
          >
            <Package size={16}/> Добавить дистрибьютора
          </Button>
        </div>
      </form>
    </dialog>,
    document.body,
  );
}
