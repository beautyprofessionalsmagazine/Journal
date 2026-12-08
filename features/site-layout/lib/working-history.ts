import type { SitePageLayout } from "./registry";
export type WorkingHistory = {
  past: SitePageLayout[];
  present: SitePageLayout;
  future: SitePageLayout[];
};
export type WorkingAction =
  | {
      type: "change";
      update: SitePageLayout | ((current: SitePageLayout) => SitePageLayout);
    }
  | { type: "reset"; layout: SitePageLayout }
  | { type: "undo" | "redo" };
export function workingReducer(
  state: WorkingHistory,
  action: WorkingAction,
): WorkingHistory {
  if (action.type === "reset")
    return { past: [], present: action.layout, future: [] };
  if (action.type === "undo")
    return state.past.length
      ? {
          past: state.past.slice(0, -1),
          present: state.past.at(-1)!,
          future: [state.present, ...state.future],
        }
      : state;
  if (action.type === "redo")
    return state.future.length
      ? {
          past: [...state.past, state.present],
          present: state.future[0],
          future: state.future.slice(1),
        }
      : state;
  if (action.type !== "change") return state;
  const next =
    typeof action.update === "function"
      ? action.update(state.present)
      : action.update;
  return layoutFingerprint(next) === layoutFingerprint(state.present)
    ? state
    : {
        past: [...state.past, state.present].slice(-80),
        present: next,
        future: [],
      };
}

/** JSONB reorders object keys. Compare data, not serialization insertion order. */
export function layoutFingerprint(value: unknown): string {
  return JSON.stringify(value, (_key, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.keys(item)
            .sort()
            .map((key) => [key, item[key]]),
        )
      : item,
  );
}
