import {
  getLookbookIssueLabel,
  getLookbookMonthName,
} from "@/features/lookbook/lib/lookbook-issue";
import type { Lookbook } from "@/features/lookbook/types/lookbook";
import { SITE } from "@/shared/seo/site";

// Curated pages belong to a particular published PDF. A replacement upload
// must fall back to its own cover, even if its date and title are unchanged.
const spreads: Record<
  string,
  { directory: string; left: number; months: number[] }
> = {
  "8e85fb70-b581-480c-8e10-387a2342234c-kd9U6VeTy9xdx6Rltqeb5kzoYy3rUa.pdf": {
    directory: "2026-06",
    left: 8,
    months: [6],
  },
  "85299c2a-e6d2-453f-a073-1d1d79c20c67-mE9iETMJVS2xOFoS4QmWtv12JvYaUf.pdf": {
    directory: "2026-07",
    left: 8,
    months: [7],
  },
  "13fc21ed-8095-4f87-944a-90f313674524-kOKWO3EI6D169eMX71sqmpvA7DmSDU.pdf": {
    directory: "2026-09",
    left: 6,
    months: [9],
  },
  // This double issue was uploaded with a December publication date.
  "00dabf12-d1b0-4bab-b07a-0f55dea43f5a-ZiwTaaZJb9HdjCkJqZ7Zhm89vzb01l.pdf": {
    directory: "2026-11-12",
    left: 18,
    months: [11, 12],
  },
};

const statements = [
  {
    topic: "Who we write for",
    title: "The people behind beauty.",
    body: "Masters, educators and studio owners — professionals whose daily work shapes the industry, written about by name.",
  },
  {
    topic: "How we tell it",
    title: "In their own words.",
    body: "Long-form interviews and features. Every story carries a name, a practice and a point of view.",
  },
  {
    topic: "What’s inside",
    title: "Business. Fashion. Lifestyle. Pro-Tip.",
    body: "Four desks in every edition, from pricing and studio checklists to technique and the craft of the invisible.",
  },
  {
    topic: "Where to read",
    title: "Online, and edition by edition.",
    body: `Stories publish online under ISSN ${SITE.issn}. Each dated edition opens in the digital Lookbook reader.`,
  },
];

export const twoDigits = (n: number) => String(n).padStart(2, "0");

export function editionYear(archive: readonly Lookbook[]) {
  const year = archive[0]?.issueYear;
  const editions = archive
    .filter((issue) => issue.issueYear === year)
    .reverse()
    .map((issue, index) => {
      const source = issue.fileUrl.split(/[?#]/)[0].split("/").pop()!;
      const spread = year === 2026 ? spreads[source] : undefined;
      const months = spread?.months ?? [issue.issueMonth];
      const names = months.map(getLookbookMonthName);
      const label = spread
        ? `${names.join("–")} ${year}`
        : getLookbookIssueLabel(issue);
      const page = (n: number) =>
        `/images/velvet/editions/${spread?.directory}/${twoDigits(n)}.webp`;
      return {
        issue,
        label,
        months,
        number: twoDigits(index + 1),
        spine: names.map((name) => name.slice(0, 3)).join("–") + " " + year,
        images: spread && {
          cover: page(1),
          left: page(spread.left),
          right: page(spread.left + 1),
        },
        statement: statements[index] ?? {
          topic: "",
          title: label,
          body: issue.pageCount ? `${issue.pageCount} pages` : "",
        },
      };
    });
  const covered = editions.flatMap((edition) => edition.months);
  const months = Array.from({ length: 12 }, (_, i) => i + 1)
    .filter((m) => m >= Math.min(...covered) && m <= Math.max(...covered))
    .map((m) => ({
      month: m,
      label: getLookbookMonthName(m).slice(0, 3),
      empty: !covered.includes(m),
    }));
  const count = editions.length;
  const total =
    [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
    ][count] ?? count;
  return {
    year,
    editions,
    months,
    heading: `${total} edition${count === 1 ? "" : "s"}`,
  };
}

export type EditionYear = ReturnType<typeof editionYear>;
