import type { Lookbook } from "../types/lookbook";
import { LOOKBOOK_MONTHS } from "./lookbook-issue";

function monthIndex(i: Lookbook) {
  return i.issueYear * 12 + i.issueMonth - 1;
}

// A publication date alone doesn't imply a period. Only collapse months
// explicitly named together by the editor, never another edition.
function spansNextMonth(i: Lookbook) {
  const month = i.issueMonth - 1;
  const names = (n: number) => {
    const name = LOOKBOOK_MONTHS[n % 12];
    return name.slice(0, 3) + "(?:" + name.slice(3) + ")?\\.?";
  };
  return (
    !!i.issuedOn &&
    new RegExp(
      "\\b" + names(month) + "\\s*[-–—/]\\s*" + names(month + 1) + "\\b",
      "i",
    ).test(i.title ?? "")
  );
}
export function timeline(issues: Lookbook[]) {
  const slots: { month: number; issue?: Lookbook; double?: boolean }[] = [];
  const ordered = [...issues].sort((a, b) => monthIndex(a) - monthIndex(b));
  let cursor = ordered.length ? monthIndex(ordered[0]) : 0;
  for (const [i, issue] of ordered.entries()) {
    const month = monthIndex(issue);
    while (cursor < month) slots.push({ month: cursor++ });
    const double =
      spansNextMonth(issue) &&
      (!ordered[i + 1] || monthIndex(ordered[i + 1]) > month + 1);
    slots.push({ month, issue, double });
    cursor = month + (double ? 2 : 1);
  }
  return slots;
}
