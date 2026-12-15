import { getDownloadUrl } from "@vercel/blob";
import { IssueTimeline } from "./IssueTimeline";
import { MagazineReader } from "./MagazineReader";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import type { ReactNode } from "react";
import {
  getLookbookIssueLabel,
  isValidLookbookIssue,
} from "../lib/lookbook-issue";
import "./timeline.css";
import { getLookbookEditionPath } from "@/features/lookbook/seo/lookbook-seo";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";

type LookbookPageProps = {
  issueId?: string;
  issueMonth?: number;
  issueYear?: number;
};

export async function LookbookPage({
  issueId,
  issueMonth,
  issueYear,
}: LookbookPageProps) {
  const archive = await getLookbookArchive();

  if (archive.status === "unavailable") {
    return <LookbookUnavailable />;
  }

  const { lookbooks } = archive;
  const hasRequestedIssue =
    issueMonth !== undefined &&
    issueYear !== undefined &&
    isValidLookbookIssue(issueYear, issueMonth);
  const requestedLookbook = issueId
    ? lookbooks.find((i) => i.id === issueId)
    : hasRequestedIssue
      ? lookbooks.find(
          (lookbook) =>
            !lookbook.issuedOn &&
            lookbook.issueYear === issueYear &&
            lookbook.issueMonth === issueMonth,
        )
      : undefined;
  const latestLookbook = lookbooks[0];
  const selectedLookbook = requestedLookbook ?? latestLookbook;

  if (!selectedLookbook) {
    return <EmptyLookbook />;
  }

  const selectedLabel = getLookbookIssueLabel(selectedLookbook);
  const downloadUrl = selectedLookbook.fileUrl.startsWith("https://")
    ? getDownloadUrl(selectedLookbook.fileUrl)
    : selectedLookbook.fileUrl;
  const index = lookbooks.indexOf(selectedLookbook);
  const older = lookbooks[index + 1],
    newer = lookbooks[index - 1];
  const size = formatFileSize(selectedLookbook.fileSize);
  const missedIssueLabel =
    hasRequestedIssue && !requestedLookbook
      ? getLookbookIssueLabel({
          issueYear: issueYear!,
          issueMonth: issueMonth!,
        })
      : null;

  return (
    <main className="issue-archive">
      <h1 className="sr-only">Lookbook</h1>
      <IssueTimeline issues={lookbooks} selected={selectedLookbook.id} />
      <section className="site-container r1-ed" aria-label={selectedLabel}>
        {missedIssueLabel && (
          <p className="notice" role="status">
            There is no Lookbook for {missedIssueLabel} yet, so the latest
            edition is shown instead.
          </p>
        )}
        <MagazineReader
          locale="en"
          src={selectedLookbook.fileUrl}
          title={selectedLabel}
          fileSize={selectedLookbook.fileSize}
          fileName={selectedLookbook.fileName}
          coverUrl={selectedLookbook.coverUrl}
          permalink
        />
        <div className="r1-foot">
          <ul className="facts">
            <li>
              <EditorialIcon name="archive" />
              {selectedLookbook.issuedOn
                ? new Intl.DateTimeFormat("en-US", {
                    dateStyle: "long",
                    timeZone: "UTC",
                  }).format(new Date(selectedLookbook.issuedOn))
                : selectedLabel}
            </li>
            {selectedLookbook.pageCount && (
              <li>
                <EditorialIcon name="book" />
                {selectedLookbook.pageCount} pages
              </li>
            )}
            <li>
              <TextLink
                href={downloadUrl}
                prefetch={false}
                download={selectedLookbook.fileName}
                aria-label={`Download PDF · ${size}`}
                className="bpm-on-dark"
              >
                <EditorialIcon name="download" />
                PDF · {size}
              </TextLink>
            </li>
          </ul>
          <div className="hints">
            <span className="hint">
              <kbd>←</kbd>
              <kbd>→</kbd> Turn pages
            </span>
            <span className="hint">Swipe to turn · Pinch to zoom</span>
          </div>
        </div>
        <nav aria-label="Browse editions" className="r1-pager">
          {older && (
            <TextLink
              className="bpm-on-dark"
              rel="prev"
              href={getLookbookEditionPath(older)}
            >
              <EditorialIcon name="left" />
              {getLookbookIssueLabel(older)}
            </TextLink>
          )}
          {newer && (
            <TextLink
              className="newer bpm-on-dark"
              rel="next"
              href={getLookbookEditionPath(newer)}
            >
              {getLookbookIssueLabel(newer)}
              <EditorialIcon name="right" />
            </TextLink>
          )}
        </nav>
      </section>
      {/* ─── Print edition band ───────────────────────────────────────── */}
      <section className="print-band" aria-label="In print">
        <div className="site-container">
          <div>
            <p className="kicker">In print</p>
            <p className="print-title">Hold the next edition in your hands.</p>
          </div>
          <div className="print-actions">
            <ButtonLink variant="primaryInverse" href="/subscribe" size="lg">
              Subscribe <EditorialIcon name="right" size={16} />
            </ButtonLink>
            <ButtonLink
              href="/where-to-find"
              size="lg"
              variant="secondaryInverse"
            >
              <EditorialIcon name="pin" size={16} /> Where to find
            </ButtonLink>
          </div>
        </div>
      </section>
    </main>
  );
}

function EmptyLookbook() {
  return (
    <LookbookNotice
      action={<ButtonLink href="/articles">Read the latest stories</ButtonLink>}
      body="No digital editions are available in the archive. Explore the magazine’s published stories."
      title="No editions are available yet."
    />
  );
}

function LookbookUnavailable() {
  return (
    <LookbookNotice
      action={
        <ButtonLink href="/lookbook" variant="secondary">
          Try again
        </ButtonLink>
      }
      body="The archive is temporarily unavailable. Please try again in a moment."
      title="The editions are on their way."
    />
  );
}

function LookbookNotice({
  action,
  body,
  title,
}: {
  action: ReactNode;
  body: string;
  title: string;
}) {
  return (
    <main className="bg-[var(--paper)]">
      <div className="site-container flex min-h-[38rem] flex-col items-center justify-center py-16 text-center">
        <EditorialIcon name="book" className="text-black/20" size={56} />
        <p className="editorial-kicker mt-6 text-[var(--champagne-dark)]">
          Lookbook archive
        </p>
        <h1 className="mt-3 max-w-3xl [font-family:var(--font-editorial-title)] text-[clamp(2.75rem,8vw,6.5rem)] font-bold leading-[0.88] tracking-[-0.05em]">
          {title}
        </h1>
        <p className="mt-5 max-w-lg text-sm leading-6 text-[var(--text-muted)]">
          {body}
        </p>
        <div className="mt-7">{action}</div>
      </div>
    </main>
  );
}

function formatFileSize(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}
