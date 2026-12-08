import { type ZodError, z } from "zod";

import {
  organizationTypeValues,
  salonCopiesOptions,
  schoolCopiesOptions,
  schoolOrganizationTypeValues,
  type DistributorFieldErrors,
  type DistributorFormValues,
  type SubscriptionFieldErrors,
  type SubscriptionFormValues,
  type SubscriptionType,
} from "@/features/subscriptions/types/subscription";
import { usStateCodes } from "@/shared/config/us-states";

const zipPattern = /^\d{5}(?:-\d{4})?$/;

const emailField = z
  .string()
  .trim()
  .min(1, "Укажите электронную почту.")
  .email("Укажите корректную почту.")
  .toLowerCase();

const stateField = z
  .string()
  .trim()
  .toUpperCase()
  .refine((value) => usStateCodes.includes(value as never), {
    message: "Выберите штат.",
  });

const zipField = z
  .string()
  .trim()
  .refine((value) => zipPattern.test(value), {
    message: "Укажите ZIP-код: 12345 или 12345-6789.",
  });

const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => (value ? value : null));

const addressFields = {
  addressLine1: z.string().trim().min(1, "Укажите улицу и дом."),
  addressLine2: optionalText,
  city: z.string().trim().min(1, "Укажите город."),
  state: stateField,
  zipCode: zipField,
};

const individualSchema = z.object({
  firstName: z.string().trim().min(1, "Укажите имя."),
  lastName: z.string().trim().min(1, "Укажите фамилию."),
  email: emailField,
  profession: z.string().trim().min(1, "Укажите профессию."),
  ...addressFields,
  emailConsent: z.literal(true, {
    message: "Подтвердите согласие на получение журнала по электронной почте.",
  }),
});

const salonSchema = z.object({
  organizationName: z.string().trim().min(1, "Укажите название салона."),
  contactPerson: z.string().trim().min(1, "Укажите контактное лицо."),
  email: emailField,
  ...addressFields,
  copies: copiesField(salonCopiesOptions),
  emailConsent: z.boolean(),
});

const schoolSchema = z.object({
  organizationName: z.string().trim().min(1, "Укажите название организации."),
  contactPerson: z.string().trim().min(1, "Укажите контактное лицо."),
  email: emailField,
  organizationType: z.enum(schoolOrganizationTypeValues, {
    message: "Выберите тип организации.",
  }),
  ...addressFields,
  copies: copiesField(schoolCopiesOptions),
  emailConsent: z.boolean(),
});

/**
 * Distributors entered by hand on `/admin/distributors`. The desk types an
 * address it already holds, so copies are optional and free-form rather than
 * picked from the packages offered on the public form.
 */
const distributorSchema = z.object({
  organizationName: z.string().trim().min(1, "Укажите название организации."),
  contactPerson: optionalText,
  email: emailField,
  organizationType: z.enum(organizationTypeValues, {
    message: "Выберите тип организации.",
  }),
  ...addressFields,
  copies: manualCopiesField(),
});

export type DistributorInput = z.infer<typeof distributorSchema>;

export type IndividualSubscriptionInput = z.infer<typeof individualSchema>;
export type SalonSubscriptionInput = z.infer<typeof salonSchema>;
export type SchoolSubscriptionInput = z.infer<typeof schoolSchema>;

export type SubscriptionInput =
  | ({ type: "individual" } & IndividualSubscriptionInput)
  | ({ type: "salon" } & SalonSubscriptionInput)
  | ({ type: "school" } & SchoolSubscriptionInput);

export function validateSubscription(
  type: SubscriptionType,
  values: SubscriptionFormValues,
) {
  if (type === "individual") {
    return individualSchema.safeParse(values);
  }

  if (type === "salon") {
    return salonSchema.safeParse(values);
  }

  return schoolSchema.safeParse(values);
}

export function validateDistributor(values: DistributorFormValues) {
  return distributorSchema.safeParse(values);
}

export function getDistributorFromFormData(
  formData: FormData,
): DistributorFormValues {
  return {
    organizationName: readString(formData, "organizationName"),
    contactPerson: readString(formData, "contactPerson"),
    email: readString(formData, "email"),
    organizationType: readString(formData, "organizationType"),
    addressLine1: readString(formData, "addressLine1"),
    addressLine2: readString(formData, "addressLine2"),
    city: readString(formData, "city"),
    state: readString(formData, "state"),
    zipCode: readString(formData, "zipCode"),
    copies: readString(formData, "copies"),
  };
}

export function getDistributorFieldErrors(error: ZodError) {
  return getSubscriptionFieldErrors(error) as DistributorFieldErrors;
}

export function getSubscriptionFromFormData(
  formData: FormData,
): SubscriptionFormValues {
  return {
    firstName: readString(formData, "firstName"),
    lastName: readString(formData, "lastName"),
    email: readString(formData, "email"),
    profession: readString(formData, "profession"),
    organizationName: readString(formData, "organizationName"),
    contactPerson: readString(formData, "contactPerson"),
    organizationType: readString(formData, "organizationType"),
    addressLine1: readString(formData, "addressLine1"),
    addressLine2: readString(formData, "addressLine2"),
    city: readString(formData, "city"),
    state: readString(formData, "state"),
    zipCode: readString(formData, "zipCode"),
    copies: readString(formData, "copies"),
    emailConsent:
      formData.get("emailConsent") === "on" ||
      formData.get("emailConsent") === "true",
  };
}

const publicFieldMessages: SubscriptionFieldErrors = {
  firstName: "Enter your first name.",
  lastName: "Enter your last name.",
  email: "Enter a valid email address.",
  profession: "Enter your profession.",
  organizationName: "Enter your organization’s name.",
  contactPerson: "Enter a contact person.",
  organizationType: "Choose an organization type.",
  addressLine1: "Enter your street address.",
  city: "Enter your city.",
  state: "Choose a state.",
  zipCode: "Enter a ZIP code: 12345 or 12345-6789.",
  copies: "Choose an available number of copies.",
  emailConsent: "Confirm that you agree to receive the magazine by email.",
};

export function getSubscriptionFieldErrors(
  error: ZodError,
  language: "en" | "ru" = "ru",
) {
  const flattened = error.flatten().fieldErrors as Record<
    string,
    string[] | undefined
  >;
  const fieldErrors: SubscriptionFieldErrors = {};

  for (const [fieldName, messages] of Object.entries(flattened)) {
    const firstMessage = messages?.[0];

    if (firstMessage) {
      fieldErrors[fieldName as keyof SubscriptionFieldErrors] =
        language === "en"
          ? publicFieldMessages[fieldName as keyof SubscriptionFieldErrors] ||
            "Check this field."
          : firstMessage;
    }
  }

  return fieldErrors;
}

/** Any whole number of copies, or none recorded yet. */
function manualCopiesField() {
  return z
    .union([z.string(), z.number()])
    .transform((value) =>
      typeof value === "string" ? value.trim() : String(value),
    )
    .refine((value) => value === "" || /^\d+$/.test(value), {
      message: "Укажите целое число экземпляров.",
    })
    .transform((value) => (value === "" ? null : Number(value)))
    .refine((value) => value === null || (value > 0 && value <= 100000), {
      message: "Укажите от 1 до 100 000 экземпляров.",
    });
}

function copiesField(allowed: readonly number[]) {
  return z
    .union([z.string(), z.number()])
    .transform((value) => Number(value))
    .refine((value) => allowed.includes(value), {
      message: `Выберите количество: ${allowed.join(", ")}.`,
    });
}

function readString(formData: FormData, fieldName: string) {
  const value = formData.get(fieldName);

  return typeof value === "string" ? value : "";
}
