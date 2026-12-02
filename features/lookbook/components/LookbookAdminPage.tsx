"use client";

import { generateSavedIssuePreviewAction } from "../server/lookbook-actions";
import { upload } from "@vercel/blob/client";
import {
  AlertCircle,
  BookOpenText,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  FileText,
  HardDrive,
  RefreshCw,
  Trash2,
  Upload,
  Plus,
} from "lucide-react";
import {
  type ChangeEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react";

import {
  discardLookbookUploadAction,
  removeLookbookAction,
  saveLookbookAction,
} from "@/features/lookbook/server/lookbook-actions";
import {
  getLookbookIssueKey,
  getLookbookIssueLabel,
  getLookbookMonthName,
  LOOKBOOK_MIN_YEAR,
  LOOKBOOK_MONTHS,
  MAX_LOOKBOOK_SIZE_BYTES,
  sortLookbooksNewestFirst,
} from "@/features/lookbook/lib/lookbook-issue";
import {
  PdfCover,
  PdfReader,
  PdfReaderLaunch,
} from "@/features/lookbook/components/PdfViewer";
import type {
  Lookbook,
  LookbookActionResult,
} from "@/features/lookbook/types/lookbook";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  Select,
  Pill,
} from "@/shared/components/ui";

const MULTIPART_UPLOAD_THRESHOLD = 5 * 1024 * 1024;
const idleResult: LookbookActionResult = { status: "idle", message: "" };

type LookbookAdminPageProps = {
  initialLookbooks: Lookbook[];
  /** Set when the archive could not be read in the current database shape. */
  databaseIssue?: "migration-required" | "unavailable" | null;
};

type PendingLookbook = Pick<
  Lookbook,
  "fileUrl" | "fileName" | "fileSize" | "coverUrl" | "pageCount"
> & {
  issueMonth: number;
  issueYear: number;
};

export function LookbookAdminPage({
  initialLookbooks,
  databaseIssue = null,
}: LookbookAdminPageProps) {
  const today = new Date();
  const [archiveYear, setArchiveYear] = useState("all");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [addYear, setAddYear] = useState(String(today.getFullYear()));
  const [addMonth, setAddMonth] = useState(String(today.getMonth() + 1));
  const initialIssue = initialLookbooks[0];
  const [lookbooks, setLookbooks] = useState(
    [...initialLookbooks].sort(sortLookbooksNewestFirst),
  );
  const [selectedYear, setSelectedYear] = useState(
    String(initialIssue?.issueYear ?? today.getFullYear()),
  );
  const [selectedMonth, setSelectedMonth] = useState(
    String(initialIssue?.issueMonth ?? today.getMonth() + 1),
  );
  const [pendingLookbook, setPendingLookbook] =
    useState<PendingLookbook | null>(null);
  const [result, setResult] = useState<LookbookActionResult>(idleResult);
  const [isUploading, setIsUploading] = useState(false);
  const [showRemoveDialog, setShowRemoveDialog] = useState(false);
  const [isSaving, startSaving] = useTransition();
  const [isRemoving, startRemoving] = useTransition();
  const [isDiscarding, startDiscarding] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);

  useEffect(() => () => uploadControllerRef.current?.abort(), []);

  const issueYear = Number(selectedYear);
  const issueMonth = Number(selectedMonth);
  const selectedLookbook = lookbooks.find(
    (lookbook) =>
      lookbook.issueYear === issueYear && lookbook.issueMonth === issueMonth,
  );
  const preview = pendingLookbook ?? selectedLookbook ?? null;
  const hasUnsavedUpload = Boolean(pendingLookbook);
  const isBusy = isUploading || isSaving || isRemoving || isDiscarding;
  const isPublishingBlocked = databaseIssue !== null;
  const issueLabel = getLookbookIssueLabel({ issueYear, issueMonth });
  const yearOptions = useMemo(() => {
    const maximumYear = new Date().getFullYear() + 1;

    return Array.from(
      { length: maximumYear - LOOKBOOK_MIN_YEAR + 1 },
      (_, index) => maximumYear - index,
    ).map((year) => ({ value: String(year), label: String(year) }));
  }, []);
  const monthOptions = LOOKBOOK_MONTHS.map((month, index) => ({
    value: String(index + 1),
    label: month,
  }));

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    const validationError = validatePdf(file);
    if (validationError) {
      setResult({ status: "error", message: validationError });
      return;
    }

    uploadControllerRef.current?.abort();
    const controller = new AbortController();
    uploadControllerRef.current = controller;
    setIsUploading(true);
    setResult(idleResult);

    try {
      const blob = await upload(
        buildLookbookPathname(file.name, issueYear, issueMonth),
        file,
        {
          access: "public",
          handleUploadUrl: "/api/lookbook/upload",
          contentType: "application/pdf",
          multipart: file.size > MULTIPART_UPLOAD_THRESHOLD,
          abortSignal: controller.signal,
        },
      );

      if (!isSafeHttpsUrl(blob.url)) {
        throw new Error(
          "The upload returned an invalid URL. Please try again.",
        );
      }

      setPendingLookbook({
        fileUrl: blob.url,
        fileName: file.name,
        fileSize: file.size,
        issueYear,
        issueMonth,
      });
      setResult({
        status: "success",
        message: `${issueLabel} PDF uploaded. Review the preview, then save to publish it.`,
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        setResult({ status: "error", message: toUploadMessage(error) });
      }
    } finally {
      if (uploadControllerRef.current === controller) {
        uploadControllerRef.current = null;
        setIsUploading(false);
      }
    }
  }

  function saveLookbook() {
    if (!pendingLookbook) return;

    setResult(idleResult);
    startSaving(async () => {
      const nextResult = await saveLookbookAction(pendingLookbook);
      setResult(nextResult);

      if (nextResult.status === "success" && nextResult.lookbook) {
        setLookbooks((currentLookbooks) =>
          [
            ...currentLookbooks.filter(
              (lookbook) =>
                getLookbookIssueKey(lookbook) !==
                getLookbookIssueKey(nextResult.lookbook!),
            ),
            nextResult.lookbook!,
          ].sort(sortLookbooksNewestFirst),
        );
        setPendingLookbook(null);
      }
    });
  }

  function discardPendingUpload() {
    if (!pendingLookbook) return;

    setResult(idleResult);
    startDiscarding(async () => {
      const nextResult = await discardLookbookUploadAction(
        pendingLookbook.fileUrl,
      );

      if (nextResult.status === "success") {
        setPendingLookbook(null);
        setResult({
          status: "success",
          message: "Unpublished upload discarded.",
        });
      } else {
        setResult(nextResult);
      }
    });
  }

  function removeLookbook() {
    setResult(idleResult);
    startRemoving(async () => {
      const nextResult = await removeLookbookAction({ issueYear, issueMonth });

      if (nextResult.status === "success") {
        setLookbooks((currentLookbooks) =>
          currentLookbooks.filter(
            (lookbook) =>
              lookbook.issueYear !== issueYear ||
              lookbook.issueMonth !== issueMonth,
          ),
        );
        setPendingLookbook(null);
        setShowRemoveDialog(false);
      }

      setResult(nextResult);
    });
  }

  function selectIssue(lookbook: Lookbook) {
    if (hasUnsavedUpload) return;

    setSelectedYear(String(lookbook.issueYear));
    setSelectedMonth(String(lookbook.issueMonth));
    setResult(idleResult);
  }

  return (
    <div className="edition-workspace workspace-stack">
      {databaseIssue ? (
        <div
          className="flex items-start gap-3 rounded-[4px] border border-amber-700/25 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-1 shrink-0" size={16} />
          {databaseIssue === "migration-required" ? (
            <p>
              <strong>Database update required.</strong> The lookbook table has
              not received migration 0006, so editions are shown dated from
              their last update and publishing is paused. Run{" "}
              <code className="rounded bg-amber-100 px-1">
                npm run db:migrate
              </code>{" "}
              against this database, then reload.
            </p>
          ) : (
            <p>
              <strong>The Lookbook archive could not be loaded.</strong> The
              database did not respond. Reload the page; if it persists, check
              the deployment logs for{" "}
              <code className="rounded bg-amber-100 px-1">[lookbook]</code>.
            </p>
          )}
        </div>
      ) : null}
      <div className="edition-shelf-heading">
        <p>
          {lookbooks.length} published{" "}
          {lookbooks.length === 1 ? "edition" : "editions"} · PDF archive
        </p>
        <div>
          <ButtonLink
            href="/lookbook"
            target="_blank"
            rel="noopener noreferrer"
            variant="secondary"
          >
            Public archive <ExternalLink size={15} />
          </ButtonLink>
          <Button
            disabled={isBusy || hasUnsavedUpload || isPublishingBlocked}
            onClick={() => setShowAddDialog(true)}
          >
            <Plus size={16} />
            Add edition
          </Button>
        </div>
      </div>
      <div className="edition-shelf-layout">
        <div className="edition-shelf-main">
          <section
            className="edition-shelf-panel"
            id="published-archive"
            aria-label="Published archive"
          >
            <div className="edition-shelf-panel-heading">
              <h2>Published archive</h2>
              <Select
                ariaLabel="Filter year"
                value={archiveYear}
                onChange={setArchiveYear}
                options={[
                  { value: "all", label: "All years" },
                  ...[...new Set(lookbooks.map((l) => l.issueYear))]
                    .sort((a, b) => b - a)
                    .map((year) => ({
                      value: String(year),
                      label: String(year),
                    })),
                ]}
              />
            </div>
            <div className="edition-shelf">
              {lookbooks
                .filter(
                  (l) =>
                    archiveYear === "all" ||
                    String(l.issueYear) === archiveYear,
                )
                .map((lookbook) => (
                  <Button
                    key={lookbook.id}
                    variant="secondary"
                    className="edition-shelf-card"
                    aria-pressed={
                      lookbook.issueYear === issueYear &&
                      lookbook.issueMonth === issueMonth
                    }
                    disabled={hasUnsavedUpload || isBusy}
                    onClick={() => selectIssue(lookbook)}
                  >
                    <div className="edition-shelf-cover">
                      <PdfCover
                        fileSize={lookbook.fileSize}
                        coverUrl={lookbook.coverUrl}
                        src={lookbook.fileUrl}
                        title={getLookbookIssueLabel(lookbook)}
                      />
                    </div>
                    <span className="edition-shelf-year">
                      {lookbook.issueYear}
                    </span>
                    <strong>{getLookbookMonthName(lookbook.issueMonth)}</strong>
                    <Pill tone="success">Published</Pill>
                  </Button>
                ))}
              <Button
                variant="secondary"
                className="edition-shelf-card edition-shelf-add"
                disabled={isBusy || hasUnsavedUpload || isPublishingBlocked}
                onClick={() => setShowAddDialog(true)}
              >
                <span className="edition-shelf-empty">
                  <BookOpenText size={32} />
                  <span>New edition</span>
                </span>
                <strong>Add edition</strong>
                <small>Upload a PDF</small>
              </Button>
            </div>
            {!lookbooks.length && (
              <p className="edition-shelf-note">
                No editions are published yet. Add a PDF to start the archive.
              </p>
            )}
          </section>
          <section className="edition-shelf-panel" id="edition-reader">
            <div className="edition-shelf-panel-heading">
              <h2>PDF &amp; reader</h2>
              <small>Desktop spread · single page on mobile</small>
            </div>
            {preview ? (
              <PdfReader
                key={preview.fileUrl}
                fileName={preview.fileName}
                fileSize={preview.fileSize}
                src={preview.fileUrl}
                title={issueLabel}
              />
            ) : (
              <div className="edition-reader-empty">
                <BookOpenText size={36} />
                <p>Choose a PDF to preview this edition.</p>
              </div>
            )}
          </section>
        </div>
        <div className="edition-shelf-sidebar">
          <section className="edition-shelf-panel" id="edition-overview">
            <h2>{issueLabel}</h2>
            <dl className="edition-shelf-facts">
              <AdminFact
                icon={<CalendarDays size={15} />}
                label="Issue date"
                value={issueLabel}
              />
              <AdminFact
                icon={<HardDrive size={15} />}
                label="File size"
                value={preview ? formatFileSize(preview.fileSize) : "—"}
              />
              <AdminFact
                icon={<BookOpenText size={15} />}
                label="Reader"
                value={preview ? "Two-page spread" : "—"}
              />
              <AdminFact
                icon={<FileText size={15} />}
                label="Format"
                value={preview ? "PDF" : "—"}
              />
              <AdminFact
                icon={<FileText size={15} />}
                label="Pages"
                value={
                  preview?.pageCount
                    ? String(preview.pageCount)
                    : "Not yet counted"
                }
              />
            </dl>
            {preview && (
              <PdfReaderLaunch
                fileName={preview.fileName}
                fileSize={preview.fileSize}
                src={preview.fileUrl}
                title={issueLabel}
              />
            )}
          </section>
          <section
            className="edition-shelf-panel"
            aria-label="Edition settings"
          >
            <div className="edition-shelf-panel-heading">
              <h2>Edition settings</h2>
              <Pill
                tone={
                  pendingLookbook
                    ? "warning"
                    : selectedLookbook
                      ? "success"
                      : "neutral"
                }
              >
                {pendingLookbook
                  ? "Ready to publish"
                  : selectedLookbook
                    ? "Published"
                    : "No PDF"}
              </Pill>
            </div>
            <div className="edition-date-fields">
              <Select
                disabled={hasUnsavedUpload || isBusy}
                id="lookbook-issue-year"
                label="Year"
                onChange={(value) => {
                  setSelectedYear(value);
                  setResult(idleResult);
                }}
                options={yearOptions}
                value={selectedYear}
              />
              <Select
                disabled={hasUnsavedUpload || isBusy}
                id="lookbook-issue-month"
                label="Month"
                onChange={(value) => {
                  setSelectedMonth(value);
                  setResult(idleResult);
                }}
                options={monthOptions}
                value={selectedMonth}
              />
            </div>
            {preview ? (
              <div className="edition-file-summary">
                <FileText size={22} />
                <div>
                  <strong>{preview.fileName}</strong>
                  <small>{formatFileSize(preview.fileSize)} · PDF</small>
                </div>
                <ButtonLink
                  href={preview.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="icon"
                  size="icon"
                  aria-label="Open original PDF"
                >
                  <ExternalLink size={18} />
                </ButtonLink>
              </div>
            ) : (
              <p className="edition-shelf-note">
                No PDF uploaded for this month.
              </p>
            )}
            <p className="edition-shelf-note">PDF only · Maximum 50 MB</p>
            <input
              accept="application/pdf,.pdf"
              aria-describedby="lookbook-upload-status"
              className="sr-only"
              id="lookbook-file"
              onChange={handleFileChange}
              ref={fileInputRef}
              tabIndex={-1}
              aria-label="Choose an edition PDF"
              type="file"
            />
            <div className="edition-file-actions">
              <Button
                disabled={
                  isPublishingBlocked ||
                  hasUnsavedUpload ||
                  isSaving ||
                  isRemoving ||
                  isDiscarding
                }
                isLoading={isUploading}
                loadingLabel="Uploading"
                onClick={() => fileInputRef.current?.click()}
              >
                {selectedLookbook ? (
                  <RefreshCw size={16} />
                ) : (
                  <Upload size={16} />
                )}{" "}
                {selectedLookbook ? "Replace PDF" : "Choose PDF"}
              </Button>
              {hasUnsavedUpload && (
                <>
                  <p className="edition-shelf-note">
                    Save or discard this uploaded PDF before choosing another
                    edition.
                  </p>
                  <Button
                    isLoading={isSaving}
                    loadingLabel="Publishing"
                    disabled={isDiscarding}
                    onClick={saveLookbook}
                  >
                    Save and publish
                  </Button>
                  <Button
                    disabled={isSaving}
                    isLoading={isDiscarding}
                    loadingLabel="Discarding"
                    onClick={discardPendingUpload}
                    variant="secondary"
                  >
                    Discard upload
                  </Button>
                </>
              )}
              {preview && !pendingLookbook && !preview.coverUrl && (
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={isBusy || isPublishingBlocked}
                  isLoading={isSaving}
                  onClick={() =>
                    startSaving(async () => {
                      const response = await generateSavedIssuePreviewAction(
                        preview.fileUrl,
                      );
                      setResult(response);
                      if (response.status === "success")
                        window.location.reload();
                    })
                  }
                >
                  <RefreshCw size={16} />
                  Prepare static cover
                </Button>
              )}
              {selectedLookbook && (
                <ButtonLink
                  href={`/lookbook?year=${issueYear}&month=${issueMonth}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  variant="secondary"
                >
                  View public page <ExternalLink size={15} />
                </ButtonLink>
              )}
            </div>
            <div id="lookbook-upload-status">
              {result.status !== "idle" && (
                <div
                  className={`edition-upload-feedback ${result.status}`}
                  role={result.status === "error" ? "alert" : "status"}
                >
                  {result.status === "error" ? (
                    <AlertCircle size={18} />
                  ) : (
                    <CheckCircle2 size={18} />
                  )}
                  <p>{result.message}</p>
                </div>
              )}
            </div>
            {selectedLookbook && !hasUnsavedUpload && !isPublishingBlocked && (
              <div className="edition-remove">
                <Button
                  variant="destructive"
                  disabled={isBusy}
                  onClick={() => {
                    setResult(idleResult);
                    setShowRemoveDialog(true);
                  }}
                >
                  <Trash2 size={15} />
                  Remove edition
                </Button>
              </div>
            )}
          </section>
        </div>
      </div>
      <ConfirmDialog
        open={showAddDialog}
        title="Add magazine edition"
        description="Choose the issue date, then select a PDF up to 50 MB. Review the upload before publishing."
        confirmLabel="Choose PDF"
        cancelLabel="Cancel"
        intent="primary"
        onCancel={() => setShowAddDialog(false)}
        onConfirm={() => {
          setSelectedYear(addYear);
          setSelectedMonth(addMonth);
          setResult(idleResult);
          setShowAddDialog(false);
          fileInputRef.current?.click();
        }}
      >
        <div className="edition-date-fields">
          <Select
            label="New edition year"
            value={addYear}
            onChange={setAddYear}
            options={yearOptions}
          />
          <Select
            label="New edition month"
            value={addMonth}
            onChange={setAddMonth}
            options={monthOptions}
          />
        </div>
        {lookbooks.some(
          (l) =>
            String(l.issueYear) === addYear &&
            String(l.issueMonth) === addMonth,
        ) && (
          <p className="edition-shelf-note">
            An edition exists for this month. Publishing your upload will
            replace its PDF.
          </p>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        confirmLabel="Remove edition"
        description={`This permanently deletes ${issueLabel} (${selectedLookbook?.fileName ?? "the selected PDF"}) from storage. It cannot be recovered.`}
        error={result.status === "error" ? result.message : null}
        isPending={isRemoving}
        onCancel={() => {
          if (!isRemoving) setShowRemoveDialog(false);
        }}
        onConfirm={removeLookbook}
        open={showRemoveDialog}
        title={`Remove ${issueLabel}?`}
      />
    </div>
  );
}

function AdminFact({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="bg-white p-4">
      <dt className="editorial-kicker flex items-center gap-2 text-[var(--text-muted)]">
        {icon}
        {label}
      </dt>
      <dd className="mt-2 text-sm font-semibold">{value}</dd>
    </div>
  );
}

function validatePdf(file: File) {
  if (
    file.type !== "application/pdf" ||
    !file.name.toLowerCase().endsWith(".pdf")
  ) {
    return "Choose a PDF file.";
  }
  if (file.size === 0) return "The selected PDF is empty.";
  if (file.size > MAX_LOOKBOOK_SIZE_BYTES)
    return "The PDF is too large. Choose a file under 50 MB.";
  return null;
}

function buildLookbookPathname(
  fileName: string,
  issueYear: number,
  issueMonth: number,
) {
  const safeName = fileName
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `lookbook/${issueYear}/${String(issueMonth).padStart(2, "0")}/${safeName || "lookbook.pdf"}`;
}

function isSafeHttpsUrl(value: string) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname.endsWith(".blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}

function toUploadMessage(error: unknown) {
  const message =
    error instanceof Error
      ? error.message
      : "Lookbook upload failed. Please try again.";
  return message.includes("client token")
    ? "We couldn't authorize this upload. Refresh the page, confirm you're still signed in, then try again."
    : message;
}

function formatFileSize(bytes: number) {
  return `${(bytes / 1024 / 1024).toFixed(bytes >= 10 * 1024 * 1024 ? 0 : 1)} MB`;
}
