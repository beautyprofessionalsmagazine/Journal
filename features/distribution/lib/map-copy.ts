import {
  organizationTypeLabels,
  type OrganizationType,
} from "@/features/subscriptions/types/subscription";

export type DistributionMapLocale = "en" | "ru";

const english = {
  search: "State, city, or ZIP Code",
  clearSearch: "Clear search",
  reset: "Reset filters",
  count: (count: number) => `${count} ${count === 1 ? "location" : "locations"}`,
  distribution: "U.S. distribution",
  map: "Beauty Professionals Magazine distribution map of the United States",
  available: "Distribution locations",
  unavailable: "No listed locations",
  selectState: "Select a state on the map.",
  noMatches: "No matches",
  noLocations: "No locations found",
  empty: "No approved locations are listed yet.",
  recovery: "Try another state, city, or ZIP Code.",
  resetSearch: "Reset search",
  partner: "Distribution partner",
  officialPartner: "Official Distribution Partner",
  organizations: {
    salon: "Salon",
    beauty_school: "Beauty school",
    brand: "Brand",
    distributor: "Distributor",
    med_spa: "Med spa",
    clinic: "Clinic",
  } satisfies Record<OrganizationType, string>,
};

const russian: typeof english = {
  search: "Штат, город или почтовый индекс",
  clearSearch: "Очистить поиск",
  reset: "Сбросить",
  count: (count) => `${count} ${count === 1 ? "адрес" : "адресов"}`,
  distribution: "Распространение в США",
  map: "Карта распространения Beauty Professionals Magazine в США",
  available: "Есть точки распространения",
  unavailable: "Пока нет адресов",
  selectState: "Выберите штат на карте.",
  noMatches: "Нет совпадений",
  noLocations: "Адреса не найдены",
  empty: "Адреса появятся после одобрения заявок.",
  recovery: "Попробуйте другой штат, город или индекс.",
  resetSearch: "Сбросить поиск",
  partner: "Партнёр распространения",
  officialPartner: "Официальный партнёр распространения",
  organizations: organizationTypeLabels,
};

export const distributionMapCopy: Record<DistributionMapLocale, typeof english> = {
  en: english,
  ru: russian,
};
