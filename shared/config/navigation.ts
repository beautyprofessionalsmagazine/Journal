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

export const navigationPages = [
  {href:"/", name:"Home"}, {href:"/current-issue", name:"Magazine"},
  {href:"/lookbook", name:"All editions"}, {href:"/articles", name:"Stories"},
  {href:"/archive", name:"Story archive"}, {href:"/about", name:"About"},
  {href:"/contacts", name:"Contact"}, {href:"/advertise", name:"Advertising"},
  {href:"/collaboration", name:"Collaboration"}, {href:"/subscribe", name:"Printed copies"},
  {href:"/where-to-find", name:"Where to find"},
] as const;
export type NavigationConfiguration = {
  hiddenNavigation: NavigationKey[];
  navigationRoutes?: string[];
  hiddenCategoryPaths?: string[];
};
export function configureNavigation(items: PublicNavigationItem[], config: NavigationConfiguration) {
  const legacy: Record<string,NavigationKey> = {"/current-issue":"magazine","/articles":"stories","/about":"about","/subscribe":"print"};
  const excluded = new Set(config.hiddenCategoryPaths || []);
  const children = (list: PublicNavigationItem[]): PublicNavigationItem[] => list.filter(item=>!excluded.has(item.href)).map(item=>({...item, children:item.children ? children(item.children) : undefined}));
  return children(items.filter(item => config.navigationRoutes
    ? config.navigationRoutes.includes(item.href)
    : legacy[item.href] && !config.hiddenNavigation.includes(legacy[item.href])));
}
