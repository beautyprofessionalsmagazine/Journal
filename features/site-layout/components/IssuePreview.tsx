import Link from "next/link";
import Image from "next/image";
import { getLookbookEditionPath } from "@/features/lookbook/seo/lookbook-seo";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import type { Lookbook } from "@/features/lookbook/types/lookbook";

export function featuredIssues(issues: Lookbook[]) {
  return issues.filter((issue) => issue.coverUrl).slice(0, 2);
}

export function IssuePreview({
  issue,
  className = "issue-design-preview",
}: {
  issue?: Lookbook;
  className?: string;
}) {
  if (!issue?.coverUrl) return null;
  return (
    <Link href={getLookbookEditionPath(issue)} className={className}>
      <Image
        src={issue.coverUrl}
        alt={getLookbookIssueLabel(issue)}
        width={900}
        height={1273}
        sizes="(max-width:760px) 42vw, 22vw"
        quality={90}
      />
    </Link>
  );
}
