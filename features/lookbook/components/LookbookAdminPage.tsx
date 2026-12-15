"use client";
import { useEffect, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import {
  BookOpenText,
  CalendarDays,
  Download,
  Files,
  FileText,
  HardDrive,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import "./shelf.css";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  FormField,
  Modal,
  Select,
} from "@/shared/components/ui";
import { CoverEditor } from "./CoverEditor";
import { MagazineReader } from "./MagazineReader";
import { PdfCover } from "./PdfViewer";
import type { Lookbook } from "../types/lookbook";
import {
  getLookbookIssueLabel,
  sortLookbooksNewestFirst,
} from "../lib/lookbook-issue";
import {
  discardLookbookUploadAction,
  removeLookbookAction,
  saveLookbookAction,
} from "../server/lookbook-actions";
import {
  saveMagazineIssue,
  removeMagazineIssue,
} from "../server/magazine-actions";
export function LookbookAdminPage({
  initialLookbooks,
  databaseIssue = null,
}: {
  initialLookbooks: Lookbook[];
  databaseIssue?: "migration-required" | "unavailable" | null;
}) {
  const [issues, setIssues] = useState(initialLookbooks);
  const [year, setYear] = useState("all");
  const [selected, setSelected] = useState<Lookbook | null>(null);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [pending, setPending] = useState<Pick<
    Lookbook,
    "fileUrl" | "fileName" | "fileSize"
  > | null>(null);
  const [cover, setCover] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [operation, setOperation] = useState<"upload" | "save" | null>(null);
  const [saved, setSaved] = useState(false);
  const [remove, setRemove] = useState(false);
  const [discard, setDiscard] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const controller = useRef<AbortController | null>(null);
  useEffect(() => () => controller.current?.abort(), []);
  const preview = pending || selected;
  function open(issue: Lookbook | null) {
    setOperation(null);
    setSaved(false);
    setCover(undefined);
    setSelected(issue);
    setEditing(true);
    setTitle(issue?.title || (issue ? getLookbookIssueLabel(issue) : ""));
    setDate(issue?.issuedOn || new Date().toISOString().slice(0, 10));
    setError("");
  }
  function close() {
    if (busy) return;
    if (pending) {
      setDiscard(true);
      return;
    }
    setEditing(false);
  }
  async function choose(file: File | undefined) {
    if (!file) return;
    setSaved(false);
    if (
      file.type !== "application/pdf" ||
      file.size <= 0 ||
      file.size > 50 * 1024 * 1024
    ) {
      setOperation(null);
      setError("Выберите PDF размером до 50 МБ.");
      return;
    }
    setBusy(true);
    setOperation("upload");
    setError("");
    controller.current = new AbortController();
    try {
      const blob = await upload(`lookbook/${crypto.randomUUID()}.pdf`, file, {
        access: "public",
        handleUploadUrl: "/api/lookbook/upload",
        contentType: "application/pdf",
        multipart: file.size > 5 * 1024 * 1024,
        abortSignal: controller.current.signal,
      });
      setPending({
        fileUrl: blob.url,
        fileName: file.name,
        fileSize: file.size,
      });
      const previousTitle = pending?.fileName
        .replace(/\.pdf$/i, "")
        .slice(0, 120);
      if (!title || (!selected && title === previousTitle)) {
        setTitle(file.name.replace(/\.pdf$/i, "").slice(0, 120));
      }
      // Keep the old preview available until its replacement has uploaded.
      if (pending && pending.fileUrl !== blob.url) {
        void discardLookbookUploadAction(pending.fileUrl).catch((error) => {
          console.error(
            "[lookbook] Failed to discard superseded upload.",
            error,
          );
        });
      }
    } catch {
      setError("Не удалось загрузить PDF. Повторите попытку.");
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setOperation("save");
    setSaved(false);
    const file = pending || selected;
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      if (selected && !selected.issuedOn) {
        const r = await saveLookbookAction({
          fileUrl: file.fileUrl,
          fileName: file.fileName,
          fileSize: file.fileSize,
          issueYear: selected.issueYear,
          issueMonth: selected.issueMonth,
        });
        if (r.status === "success" && r.lookbook) {
          setIssues(
            issues.map((i) => (i.id === selected.id ? r.lookbook! : i)),
          );
          setSelected(r.lookbook);
          setPending(null);
          setSaved(true);
        } else setError(r.message);
      } else {
        const r = await saveMagazineIssue({
          fileUrl: file.fileUrl,
          fileName: file.fileName,
          fileSize: file.fileSize,
          id: selected?.id,
          title,
          issuedOn: date,
        });
        if (r.issue) {
          setIssues(
            [...issues.filter((i) => i.id !== r.issue.id), r.issue].sort(
              sortLookbooksNewestFirst,
            ),
          );
          if (year !== "all") setYear(String(r.issue.issueYear));
          setTitle(r.issue.title);
          setSelected(r.issue);
          setPending(null);
          setSaved(true);
        } else setError(r.error || "Не удалось сохранить.");
      }
    } catch {
      setError("Не удалось сохранить выпуск. Повторите попытку.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="magazine-workspace">
      {databaseIssue && (
        <p className="editor-alert" role="alert">
          Архив недоступен. Проверьте подключение и миграции.
        </p>
      )}
      <div className="magazine-toolbar">
        <span>{issues.length} выпусков</span>
        <Select
          ariaLabel="Год выпуска"
          value={year}
          onChange={setYear}
          options={[
            { value: "all", label: "Все годы" },
            ...[...new Set(issues.map((i) => i.issueYear))]
              .sort((a, b) => b - a)
              .map((y) => ({ value: String(y), label: String(y) })),
          ]}
        />
      </div>
      <div className="magazine-shelf">
        <Button
          variant="ghost"
          className="magazine-upload-tile"
          disabled={Boolean(databaseIssue)}
          onClick={() => open(null)}
        >
          <Plus size={30} />
          <strong>Загрузить выпуск</strong>
          <small>PDF · до 50 МБ</small>
        </Button>
        {issues
          .filter((i) => year === "all" || String(i.issueYear) === year)
          .map((issue) => (
            <div className="magazine-issue" key={issue.id}>
              <Button
                variant="ghost"
                className="magazine-cover-button"
                aria-haspopup="dialog"
                onClick={() => open(issue)}
              >
                <span className="sr-only">Открыть выпуск: </span>
                <span className="magazine-cover" aria-hidden="true">
                  <PdfCover
                    locale="ru"
                    src={issue.fileUrl}
                    fileSize={issue.fileSize}
                    coverUrl={issue.coverUrl}
                    title={getLookbookIssueLabel(issue)}
                  />
                  <span className="magazine-open">
                    <BookOpenText size={24} strokeWidth={1.75} />
                  </span>
                </span>
                <strong>{getLookbookIssueLabel(issue)}</strong>
                <small>
                  <CalendarDays size={14} aria-hidden="true" />
                  {issue.issuedOn
                    ? new Date(
                        `${issue.issuedOn}T12:00:00Z`,
                      ).toLocaleDateString("ru-RU", { timeZone: "UTC" })
                    : String(issue.issueYear)}
                </small>
                <span className="magazine-issue-details">
                  {Boolean(issue.pageCount) && (
                    <span>
                      <Files size={14} aria-hidden="true" />
                      {issue.pageCount} стр.
                    </span>
                  )}
                  <span>
                    <HardDrive size={14} aria-hidden="true" />
                    {(issue.fileSize / 1048576).toFixed(1)} МБ
                  </span>
                  <span className="magazine-file-name">
                    <FileText size={14} aria-hidden="true" />
                    <span>{issue.fileName}</span>
                  </span>
                </span>
              </Button>
            </div>
          ))}
      </div>
      <Modal
        open={editing}
        onClose={close}
        title={selected ? getLookbookIssueLabel(selected) : "Новый выпуск"}
        className="magazine-preview-modal"
      >
        <div className="magazine-preview-layout">
          <div>
            {preview ? (
              <MagazineReader
                key={preview.fileUrl}
                coverUrl={
                  pending || cover === null
                    ? undefined
                    : (cover ?? selected?.coverUrl)
                }
                locale="ru"
                title={title || "Выпуск"}
                src={preview.fileUrl}
                fileName={preview.fileName}
                fileSize={preview.fileSize}
              />
            ) : (
              <Button
                className="magazine-pdf-empty"
                variant="ghost"
                onClick={() => input.current?.click()}
                disabled={busy}
              >
                <Upload size={36} />
                <span>Выбрать PDF</span>
              </Button>
            )}
          </div>
          <aside>
            <FormField id="issue-title" label="Название">
              <input
                id="issue-title"
                className="input-control"
                value={title}
                disabled={busy || Boolean(selected && !selected.issuedOn)}
                onChange={(e) => {
                  setSaved(false);
                  setTitle(e.target.value);
                }}
                maxLength={120}
              />
            </FormField>
            {(!selected || selected.issuedOn) && (
              <FormField id="issue-date" label="Дата выпуска">
                <input
                  id="issue-date"
                  className="input-control"
                  type="date"
                  value={date}
                  disabled={busy}
                  onChange={(e) => {
                    setSaved(false);
                    setDate(e.target.value);
                  }}
                />
              </FormField>
            )}
            {selected && !selected.issuedOn && (
              <p className="text-sm">
                <CalendarDays size={16} /> {getLookbookIssueLabel(selected)}
              </p>
            )}
            {preview && (
              <dl className="magazine-file-info">
                <dt>Файл</dt>
                <dd>{preview.fileName}</dd>
                <dt>Размер</dt>
                <dd>{(preview.fileSize / 1048576).toFixed(1)} МБ</dd>
              </dl>
            )}
            <input
              ref={input}
              type="file"
              accept="application/pdf"
              hidden
              onChange={(e) => {
                void choose(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <Button
              variant="warm"
              disabled={busy || cover !== undefined}
              isLoading={busy && operation === "upload"}
              feedback={
                operation === "upload"
                  ? error
                    ? "error"
                    : pending
                      ? "success"
                      : "idle"
                  : "idle"
              }
              feedbackLabel={error || "PDF загружен"}
              loadingLabel="Подготовка…"
              onClick={() => input.current?.click()}
            >
              <Upload size={16} />
              {preview ? "Заменить PDF" : "Выбрать PDF"}
            </Button>
            {(saved ||
              pending ||
              (selected?.issuedOn &&
                (title !== selected.title || date !== selected.issuedOn))) && (
              <Button
                disabled={busy || saved || !title.trim() || !date}
                isLoading={busy && operation === "save"}
                loadingLabel="Сохранение"
                feedback={
                  operation === "save"
                    ? error
                      ? "error"
                      : saved
                        ? "success"
                        : "idle"
                    : "idle"
                }
                feedbackLabel={error || "Выпуск сохранён"}
                onClick={() => void save()}
              >
                {selected ? "Сохранить" : "Опубликовать"}
              </Button>
            )}
            {selected && !pending && (
              <>
                {editing && (
                  <CoverEditor
                    key={selected.fileUrl}
                    issue={selected}
                    busy={busy}
                    setBusy={setBusy}
                    preview={setCover}
                    saved={(coverUrl, pageCount) => {
                      const patch = { coverUrl, pageCount };
                      setIssues((current) =>
                        current.map((i) =>
                          i.fileUrl === selected.fileUrl
                            ? { ...i, ...patch }
                            : i,
                        ),
                      );
                      setSelected({ ...selected, ...patch });
                    }}
                  />
                )}
                <ButtonLink
                  prefetch={false}
                  variant="secondary"
                  href={selected.fileUrl}
                  download
                >
                  <Download size={16} />
                  Скачать
                </ButtonLink>
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() => setRemove(true)}
                >
                  <Trash2 size={16} />
                  Удалить выпуск
                </Button>
              </>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {error}
              </p>
            )}
          </aside>
        </div>
      </Modal>
      <ConfirmDialog
        open={discard}
        title="Отменить загрузку?"
        description="Загруженный PDF не будет опубликован."
        confirmLabel="Отменить загрузку"
        cancelLabel="Продолжить"
        isPending={busy}
        error={error}
        onCancel={() => setDiscard(false)}
        onConfirm={async () => {
          if (!pending) return;
          setBusy(true);
          try {
            const r = await discardLookbookUploadAction(pending.fileUrl);
            if (r.status === "success") {
              setPending(null);
              setDiscard(false);
              setEditing(false);
            } else setError(r.message);
          } catch {
            setError("Не удалось выполнить действие. Повторите попытку.");
          } finally {
            setBusy(false);
          }
        }}
      />
      <ConfirmDialog
        open={remove}
        title="Удалить выпуск?"
        description={selected ? getLookbookIssueLabel(selected) : ""}
        confirmLabel="Удалить"
        cancelLabel="Отмена"
        isPending={busy}
        error={error}
        onCancel={() => setRemove(false)}
        onConfirm={async () => {
          if (!selected) return;
          setBusy(true);
          try {
            const r = selected.issuedOn
              ? await removeMagazineIssue(selected.id)
              : await removeLookbookAction(selected);
            if ("error" in r) setError(r.error || "Ошибка удаления");
            else if ("status" in r && r.status === "error") setError(r.message);
            else {
              setIssues(issues.filter((i) => i.id !== selected.id));
              setRemove(false);
              setEditing(false);
            }
          } catch {
            setError("Не удалось выполнить действие. Повторите попытку.");
          } finally {
            setBusy(false);
          }
        }}
      />
    </div>
  );
}
