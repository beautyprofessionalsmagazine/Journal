export type PublicNavigationItem = {
  name: string;
  href: string;
  children?: PublicNavigationItem[];
};

/** Top-level routes that the layout editor may show/hide. Availability is server resolved. */
export const approvedNavigationKeys = [
  "magazine",
  "stories",
  "about",
  "print",
] as const;
export type NavigationKey = (typeof approvedNavigationKeys)[number];
