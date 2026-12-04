"use client";

import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Eye,
  Pencil,
  ChevronDown,
  ChevronUp,
  FileText,
  Image as ImageIcon,
  Pilcrow,
  RotateCcw,
  Save,
  Send,
} from "lucide-react";
import {
  type FormEvent,
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { previewArticleAction } from "../server/article-preview";
import { ArticleTiptapEditor } from "@/features/articles/components/ArticleTiptapEditor";
import { CoverImageComposer } from "@/features/articles/components/CoverImageComposer";
import {
  CoverImageUploader,
  type CoverImageUploadState,
} from "@/features/articles/components/CoverImageUploader";
import type { ArticleImageUploadState } from "@/features/articles/editor/use-article-image-upload";
import {
  createArticleAction,
  updateArticleAction,
} from "@/features/articles/server/article-actions";
import {
  emptyArticleFormValues,
  getArticleFormValues,
  type Article,
  type ArticleFieldErrors,
  type ArticleFormValues,
  initialArticleFormState,
} from "@/features/articles/types/article";
import { defaultCoverImageSettings } from "@/features/articles/lib/cover-image-settings";
import { getTiptapImages } from "@/features/articles/lib/article-text";
import { MAX_ARTICLE_VIEWS } from "@/features/articles/lib/article-views";
import {
  getArticleFieldErrors,
  hasMeaningfulTiptapContent,
  normalizeSlug,
  validateArticleInput,
} from "@/features/articles/validation/article-validation";
import { categoryConfigs } from "@/features/categories/data/categories";
import {
  Button,
  Select,
  FormField,
  ConfirmDialog,
  Pill,
  PillSelect,
} from "@/shared/components/ui";

import { EditorSectionNav } from "@/features/admin/components/EditorSectionNav";
import { ArticleTagsInput } from "./ArticleTagsInput";
import { ArticlePreview } from "./ArticlePreview";
import { ArticleCoverWorkspace } from "./ArticleCoverWorkspace";

const emptyInitialValues: ArticleFormValues = {
  ...emptyArticleFormValues,
  contentJson: {
    ...emptyArticleFormValues.contentJson,
    content: [...emptyArticleFormValues.contentJson.content],
  },
};

type ArticleEditorFormProps = {
  article?: Article;
  categories?: {
    name: string;
    color?: string;
    subcategories: string[];
    subcategoryColors?: Record<string, string>;
  }[];
  tagOptions?: { name: string; count: number }[];
  returnTo?: string;
};

export function ArticleEditorForm({
  article,
  categories = categoryConfigs,
  tagOptions = [],
  returnTo = "/admin/articles",
}: ArticleEditorFormProps) {
  const searchParams = useSearchParams();
  const initialValues = useMemo(
    () => (article ? getArticleFormValues(article) : emptyInitialValues),
    [article],
  );
  const initialValuesSnapshot = useMemo(
    () => JSON.stringify(initialValues),
    [initialValues],
  );
  const articleAction = useMemo(
    () =>
      article
        ? updateArticleAction.bind(null, article.id)
        : createArticleAction,
    [article],
  );
  const [serverState, formAction, isPending] = useActionState(
    articleAction,
    initialArticleFormState,
  );
  const [values, setValues] = useState<ArticleFormValues>(initialValues);
  const [focusMode, setFocusMode] = useState(false);
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [bodyOpen, setBodyOpen] = useState(true);
  const [isSlugManual, setIsSlugManual] = useState(Boolean(article));
  const [clientErrors, setClientErrors] = useState<ArticleFieldErrors>({});
  const [changedSinceServer, setChangedSinceServer] = useState<
    Partial<Record<keyof ArticleFormValues, boolean>>
  >({});
  const [clientMessage, setClientMessage] = useState<string | null>(null);
  const [coverUploadState, setCoverUploadState] =
    useState<CoverImageUploadState>({
      error: null,
      isUploading: false,
    });
  const [isCoverComposerOpen, setIsCoverComposerOpen] = useState(
    searchParams.get("crop") === "1",
  );
  const [bodyImageUploadState, setBodyImageUploadState] =
    useState<ArticleImageUploadState>({
      error: null,
      isUploading: false,
    });
  const [isSubmitLocked, setIsSubmitLocked] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const submissionLockRef = useRef(false);
  const bodyImageUploadStateRef = useRef<ArticleImageUploadState>({
    error: null,
    isUploading: false,
  });
  const coverUploadStateRef = useRef<CoverImageUploadState>({
    error: null,
    isUploading: false,
  });

  const serializedContentJson = useMemo(
    () => JSON.stringify(values.contentJson),
    [values.contentJson],
  );
  const isDirty = useMemo(
    () => JSON.stringify(values) !== initialValuesSnapshot,
    [initialValuesSnapshot, values],
  );
  const readinessItems = useMemo(() => {
    const inlineImages = getTiptapImages(values.contentJson);

    return [
      {
        label: "Заголовок и автор",
        complete: Boolean(values.title.trim() && values.author.trim()),
      },
      {
        label: "Описание",
        complete: Boolean(values.description.trim()),
      },
      {
        label: "Текст статьи",
        complete: hasMeaningfulTiptapContent(values.contentJson),
      },
      {
        label: "Обложка и описание",
        complete: Boolean(
          values.coverImage.trim() && values.coverImageAlt.trim(),
        ),
      },
      {
        label: "Описание изображения в статье",
        complete: inlineImages.every((image) => Boolean(image.alt)),
      },
    ];
  }, [values]);

  useEffect(() => {
    if (!focusMode) return;
    function onEscape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !document.querySelector("dialog[open], [role=listbox]")
      )
        setFocusMode(false);
    }
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [focusMode]);

  const unsavedChanges = useUnsavedChangesWarning(
    isDirty && !isPending && !isSubmitLocked,
  );

  useEffect(() => {
    if (serverState.status === "error") {
      submissionLockRef.current = false;
      const animationFrame = window.requestAnimationFrame(() => {
        setIsSubmitLocked(false);
        setFocusMode(false);
        setClientErrors({});
        focusFirstInvalidField(formRef.current);
      });

      return () => window.cancelAnimationFrame(animationFrame);
    }
  }, [serverState]);

  function updateField<Key extends keyof ArticleFormValues>(
    field: Key,
    value: ArticleFormValues[Key],
  ) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));
    clearFieldError(field);
  }

  function handleTitleChange(title: string) {
    setValues((currentValues) => ({
      ...currentValues,
      title,
      slug: isSlugManual ? currentValues.slug : normalizeSlug(title),
    }));
    clearFieldError("title");

    if (!isSlugManual) {
      clearFieldError("slug");
    }
  }

  function handleSlugChange(slug: string) {
    setIsSlugManual(true);
    updateField("slug", slug);
  }

  function resumeAutomaticSlug() {
    setIsSlugManual(false);
    updateField("slug", normalizeSlug(values.title));
  }

  function clearFieldError(field: keyof ArticleFormValues) {
    setClientErrors((currentErrors) => {
      if (!currentErrors[field]) {
        return currentErrors;
      }

      const nextErrors = { ...currentErrors };
      delete nextErrors[field];
      return nextErrors;
    });
    setChangedSinceServer((currentFields) => ({
      ...currentFields,
      [field]: true,
    }));
    setClientMessage(null);
  }

  function validateField(field: keyof ArticleFormValues) {
    const validationResult = validateArticleInput(values);
    const fieldError = validationResult.success
      ? undefined
      : getArticleFieldErrors(validationResult.error)[field];

    setClientErrors((currentErrors) => ({
      ...currentErrors,
      [field]: fieldError,
    }));
  }

  function getFieldError(field: keyof ArticleFormValues) {
    return (
      clientErrors[field] ??
      (changedSinceServer[field] ? undefined : serverState.fieldErrors[field])
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    if (submissionLockRef.current || isPending) {
      event.preventDefault();
      return;
    }

    if (coverUploadStateRef.current.isUploading) {
      event.preventDefault();
      setClientMessage("Дождитесь загрузки обложки.");
      return;
    }

    if (coverUploadStateRef.current.error) {
      event.preventDefault();
      setClientMessage(
        "Повторите загрузку или удалите обложку перед сохранением.",
      );
      return;
    }

    // A failed body image simply never gets inserted, so only an upload still in
    // flight needs to hold the save back.
    if (bodyImageUploadStateRef.current.isUploading) {
      event.preventDefault();
      setClientMessage("Дождитесь загрузки изображения.");
      return;
    }

    const validationResult = validateArticleInput(values);

    if (!validationResult.success) {
      event.preventDefault();
      setFocusMode(false);
      setClientErrors(getArticleFieldErrors(validationResult.error));
      setChangedSinceServer({});
      setClientMessage("Проверьте выделенные поля.");
      window.requestAnimationFrame(() =>
        focusFirstInvalidField(formRef.current),
      );
      return;
    }

    submissionLockRef.current = true;
    setIsSubmitLocked(true);
    setClientErrors({});
    setChangedSinceServer({});
    setClientMessage(null);
  }

  const isPublishing = values.status === "published";
  const isEditing = Boolean(article);
  const submitDisabled =
    isPending ||
    isSubmitLocked ||
    coverUploadState.isUploading ||
    Boolean(coverUploadState.error) ||
    bodyImageUploadState.isUploading;

  const handleCoverUploadStateChange = useCallback(
    (nextState: CoverImageUploadState) => {
      coverUploadStateRef.current = nextState;
      setCoverUploadState(nextState);
    },
    [],
  );

  const handleBodyImageUploadStateChange = useCallback(
    (nextState: ArticleImageUploadState) => {
      bodyImageUploadStateRef.current = nextState;
      setBodyImageUploadState(nextState);
    },
    [],
  );

  return (
    <form
      action={formAction}
      className={`article-editor-form ${focusMode ? "article-editor-focus" : ""}`}
      noValidate
      onSubmit={handleSubmit}
      ref={formRef}
    >
      <input name="coverImage" type="hidden" value={values.coverImage} />
      <input
        name="coverImageSettings"
        type="hidden"
        value={JSON.stringify(values.coverImageSettings)}
      />
      <input
        name="publishedAt"
        type="hidden"
        value={
          article?.publishedAt &&
          values.publishedAt === initialValues.publishedAt
            ? article.publishedAt.toISOString()
            : values.publishedAt
        }
      />
      <input name="returnTo" type="hidden" value={returnTo} />
      <input name="contentJson" type="hidden" value={serializedContentJson} />

      <ConfirmDialog
        title="Выйти из редактора?"
        description="Изменения статьи и обложки ещё не сохранены."
        confirmLabel="Выйти без сохранения"
        cancelLabel="Продолжить редактирование"
        intent="primary"
        onConfirm={unsavedChanges.leave}
        onCancel={unsavedChanges.stay}
        open={Boolean(unsavedChanges.destination)}
      />

      {clientMessage || serverState.message ? (
        <div
          className="mb-6 flex items-start gap-3 border border-red-700 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900"
          role="alert"
        >
          <AlertCircle aria-hidden="true" className="mt-1 shrink-0" size={18} />
          <p>{clientMessage ?? serverState.message}</p>
        </div>
      ) : null}

      <div className="article-editor-actions">
        <p className="text-sm">
          {isDirty
            ? "Есть изменения"
            : article
              ? "Статья сохранена"
              : "Новая статья"}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            isLoading={previewBusy}
            onClick={async () => {
              if (!formRef.current || previewBusy) return;
              setPreviewBusy(true);
              setPreviewUrl("");
              try {
                const result = await previewArticleAction(
                  new FormData(formRef.current),
                );
                if (result.url) setPreviewUrl(result.url);
                else
                  setClientMessage(result.error || "Предпросмотр недоступен.");
              } catch {
                setClientMessage(
                  "Не удалось открыть предпросмотр. Изменения сохранены в форме.",
                );
              } finally {
                setPreviewBusy(false);
              }
            }}
          >
            Предпросмотр
          </Button>
          <ArticlePreview
            src={previewUrl}
            title={values.title}
            open={Boolean(previewUrl)}
            onClose={() => setPreviewUrl("")}
          />
          <Button
            type="submit"
            disabled={submitDisabled}
            isLoading={isPending || isSubmitLocked}
            loadingLabel="Сохранение"
          >
            {isPublishing
              ? isEditing
                ? "Обновить публикацию"
                : "Опубликовать статью"
              : isEditing
                ? "Сохранить черновик"
                : "Сохранить черновик"}
          </Button>
        </div>
      </div>
      <div className="article-editor-layout">
        <EditorSectionNav
          className="article-editor-outline"
          label="Разделы статьи"
          sections={[
            { id: "story-details-heading", label: "Сведения", icon: FileText },
            { id: "cover-image-heading", label: "Обложка", icon: ImageIcon },
            {
              id: "article-body-heading",
              label: "Текст статьи",
              icon: Pilcrow,
            },
          ]}
        />
        <div className="article-editor-main">
          <section
            aria-labelledby="story-details-heading"
            className="article-editor-section article-editor-details"
          >
            <div className="flex items-center justify-between gap-4 border-b border-black/10 py-3">
              <h2
                className="text-xs font-semibold uppercase tracking-[0.14em]"
                id="story-details-heading"
              >
                Сведения о статье
              </h2>
              <span className="text-xs text-[var(--text-muted)]">
                <span aria-hidden="true">*</span> Обязательно
              </span>
            </div>

            <div className="py-7 sm:py-9">
              <FormField
                error={getFieldError("title")}
                id="article-title"
                label="Заголовок"
                required
              >
                <input
                  aria-describedby={
                    getFieldError("title")
                      ? "article-title-error"
                      : "article-title-help"
                  }
                  aria-invalid={Boolean(getFieldError("title"))}
                  className="article-form-control article-editor-headline"
                  id="article-title"
                  name="title"
                  onBlur={() => validateField("title")}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="Заголовок статьи"
                  required
                  value={values.title}
                />
                {!getFieldError("title") ? (
                  <p
                    className="mt-2 text-xs leading-5 text-[var(--text-muted)]"
                    id="article-title-help"
                  >
                    Короткий и понятный заголовок.
                  </p>
                ) : null}
              </FormField>

              <div className="mt-7 grid gap-5 md:grid-cols-2">
                <FormField
                  action={
                    <Button
                      className="px-2"
                      onClick={resumeAutomaticSlug}
                      size="sm"
                      variant="text"
                    >
                      <RotateCcw aria-hidden="true" size={11} />
                      Сбросить
                    </Button>
                  }
                  error={getFieldError("slug")}
                  id="article-slug"
                  label="Адрес статьи"
                  meta={isSlugManual ? "Вручную" : "Автоматически"}
                  required
                >
                  <div className="article-editor-slug">
                    <span
                      aria-hidden="true"
                      className="shrink-0 pl-3 text-sm text-[var(--text-muted)]"
                    >
                      /articles/
                    </span>
                    <input
                      aria-invalid={Boolean(getFieldError("slug"))}
                      className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm outline-none"
                      id="article-slug"
                      name="slug"
                      onBlur={() => {
                        updateField("slug", normalizeSlug(values.slug));
                        validateField("slug");
                      }}
                      onChange={(event) => handleSlugChange(event.target.value)}
                      placeholder="story-url"
                      required
                      value={values.slug}
                    />
                  </div>
                </FormField>

                <FormField
                  error={getFieldError("author")}
                  id="article-author"
                  label="Автор"
                  required
                >
                  <input
                    aria-invalid={Boolean(getFieldError("author"))}
                    autoComplete="name"
                    className="article-form-control"
                    id="article-author"
                    name="author"
                    onBlur={() => validateField("author")}
                    onChange={(event) =>
                      updateField("author", event.target.value)
                    }
                    placeholder="Имя автора"
                    required
                    value={values.author}
                  />
                </FormField>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <FormField
                  error={getFieldError("category")}
                  id="article-category"
                  label="Категория"
                  required
                >
                  <Select
                    ariaDescribedBy={
                      getFieldError("category")
                        ? "article-category-error"
                        : undefined
                    }
                    id="article-category"
                    invalid={Boolean(getFieldError("category"))}
                    name="category"
                    onBlur={() => validateField("category")}
                    onChange={(value) => updateField("category", value)}
                    options={categories.map((category) => ({
                      label: category.name,
                      value: category.name,
                      icon: (
                        <span
                          aria-hidden="true"
                          className="category-option-color"
                          style={{
                            background:
                              "color" in category
                                ? (category.color as string)
                                : "var(--color-plum)",
                          }}
                        />
                      ),
                    }))}
                    required
                    value={values.category}
                  />
                </FormField>

                <FormField id="article-subcategory" label="Подкатегория">
                  <Select
                    id="article-subcategory"
                    value={
                      values.tags
                        .split(",")
                        .map((t) => t.trim())
                        .find((t) =>
                          categories
                            .find((c) => c.name === values.category)
                            ?.subcategories.includes(t),
                        ) || ""
                    }
                    options={[
                      { value: "", label: "Без подкатегории" },
                      ...(
                        categories.find((c) => c.name === values.category)
                          ?.subcategories ?? []
                      ).map((t) => ({
                        value: t,
                        label: t,
                        icon: (
                          <span
                            aria-hidden="true"
                            className="category-option-color"
                            style={{
                              background:
                                categories.find(
                                  (c) => c.name === values.category,
                                )?.subcategoryColors?.[t] ||
                                "var(--color-plum)",
                            }}
                          />
                        ),
                      })),
                    ]}
                    onChange={(tag) => {
                      const subcategories =
                        categories.find((c) => c.name === values.category)
                          ?.subcategories ?? [];
                      const tags = values.tags
                        .split(",")
                        .map((t) => t.trim())
                        .filter((t) => t && !subcategories.includes(t));
                      updateField(
                        "tags",
                        [...tags, ...(tag ? [tag] : [])].join(", "),
                      );
                    }}
                  />
                </FormField>
                <FormField
                  error={getFieldError("tags")}
                  id="article-tags"
                  label="Теги"
                >
                  <ArticleTagsInput
                    value={values.tags}
                    options={tagOptions}
                    excluded={
                      categories.find((c) => c.name === values.category)
                        ?.subcategories
                    }
                    onChange={(value) => updateField("tags", value)}
                  />
                </FormField>
              </div>

              <div className="mt-5">
                <FormField
                  error={getFieldError("description")}
                  help="Для карточек, поиска и вступления."
                  id="article-description"
                  label="Описание"
                  required={isPublishing}
                >
                  <textarea
                    aria-invalid={Boolean(getFieldError("description"))}
                    className="article-form-control min-h-32 resize-none"
                    id="article-description"
                    name="description"
                    onBlur={() => validateField("description")}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="Краткое описание статьи…"
                    required={isPublishing}
                    value={values.description}
                  />
                </FormField>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="cover-image-heading"
            className="article-editor-section article-editor-cover"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2
                className="[font-family:var(--font-editorial-title)] text-2xl font-bold"
                id="cover-image-heading"
              >
                Обложка
              </h2>
              <span className="text-[0.65rem] font-semibold uppercase text-[var(--text-muted)]">
                {isPublishing ? "Обязательно" : "Необязательно"}
              </span>
            </div>
            <ArticleCoverWorkspace values={values}>
              <CoverImageUploader
                inline
                error={getFieldError("coverImage")}
                onChange={(coverImage) => {
                  updateField("coverImage", coverImage);
                  updateField("coverImageSettings", defaultCoverImageSettings);
                }}
                onCompositionRequested={() => setIsCoverComposerOpen(true)}
                onUploadStateChange={handleCoverUploadStateChange}
                slug={values.slug}
                value={values.coverImage}
              >
                <div>
                  <FormField
                    error={getFieldError("coverImageAlt")}
                    help="Кратко опишите изображение."
                    id="article-cover-alt"
                    label="Описание изображения"
                    required={Boolean(values.coverImage)}
                  >
                    <textarea
                      aria-invalid={Boolean(getFieldError("coverImageAlt"))}
                      className="article-form-control min-h-24 resize-none"
                      id="article-cover-alt"
                      name="coverImageAlt"
                      onBlur={() => validateField("coverImageAlt")}
                      onChange={(event) =>
                        updateField("coverImageAlt", event.target.value)
                      }
                      placeholder="A makeup artist working backstage…"
                      required={Boolean(values.coverImage)}
                      value={values.coverImageAlt}
                    />
                  </FormField>
                </div>
              </CoverImageUploader>
            </ArticleCoverWorkspace>
            {values.coverImage && isCoverComposerOpen ? (
              <CoverImageComposer
                imageUrl={values.coverImage}
                onApply={(coverImageSettings) =>
                  updateField("coverImageSettings", coverImageSettings)
                }
                onOpenChange={setIsCoverComposerOpen}
                value={values.coverImageSettings}
              />
            ) : null}
          </section>

          <section
            aria-labelledby="article-body-heading"
            className="article-editor-section article-editor-body"
          >
            <div className="article-body-toggle">
              <Button
                variant="ghost"
                onClick={() => setBodyOpen(!bodyOpen)}
                aria-expanded={bodyOpen}
                aria-controls="article-body-content"
              >
                <h2 id="article-body-heading">Текст статьи</h2>
                {bodyOpen ? (
                  <ChevronUp size={16} aria-hidden="true" />
                ) : (
                  <ChevronDown size={16} aria-hidden="true" />
                )}
              </Button>
              <Button
                variant="lavender"
                size="sm"
                aria-pressed={focusMode}
                onClick={() => {
                  setFocusMode(!focusMode);
                  setBodyOpen(true);
                }}
              >
                {focusMode ? "Выйти из фокуса" : "Режим фокуса"}
              </Button>
            </div>
            <div id="article-body-content" hidden={!bodyOpen}>
              <ArticleTiptapEditor
                error={getFieldError("contentJson")}
                onBlur={() => validateField("contentJson")}
                onChange={(contentJson) =>
                  updateField("contentJson", contentJson)
                }
                onImageUploadStateChange={handleBodyImageUploadStateChange}
                slug={values.slug}
                value={values.contentJson}
              />
            </div>
          </section>
        </div>
        <aside
          className="article-editor-aside"
          aria-label="Настройки публикации"
        >
          <section
            aria-labelledby="publishing-heading"
            className="article-editor-section article-editor-publishing"
          >
            <div className="border-b border-black px-4 py-4">
              <h2
                className="mt-1 [font-family:var(--font-editorial-title)] text-3xl font-bold"
                id="publishing-heading"
              >
                Публикация
              </h2>
            </div>

            <div className="space-y-5 p-4">
              <FormField
                error={getFieldError("status")}
                id="article-status"
                label="Статус"
                required
              >
                <PillSelect
                  tone={isPublishing ? "success" : "warning"}
                  ariaDescribedBy={
                    getFieldError("status") ? "article-status-error" : undefined
                  }
                  id="article-status"
                  invalid={Boolean(getFieldError("status"))}
                  name="status"
                  onChange={(value) =>
                    updateField("status", value as ArticleFormValues["status"])
                  }
                  options={[
                    {
                      label: "Черновик",
                      value: "draft",
                      icon: <FileText size={16} aria-hidden="true" />,
                    },
                    {
                      label: "Опубликовано",
                      value: "published",
                      icon: <Send size={16} aria-hidden="true" />,
                    },
                  ]}
                  required
                  value={values.status}
                />
              </FormField>

              <div className="article-editor-views">
                <p className="bpm-field-label">
                  <Eye size={16} aria-hidden="true" /> Просмотры
                </p>
                <input
                  type="hidden"
                  name="viewCountMode"
                  value={values.viewCountMode}
                />
                <div
                  className="article-view-segments"
                  role="group"
                  aria-label="Источник счётчика"
                >
                  {(["actual", "manual"] as const).map((mode) => (
                    <div
                      className="article-view-segment"
                      data-selected={values.viewCountMode === mode}
                      key={mode}
                    >
                      <Button
                        variant="ghost"
                        className="article-view-source"
                        aria-pressed={values.viewCountMode === mode}
                        disabled={isPending || isSubmitLocked}
                        onClick={() => updateField("viewCountMode", mode)}
                      >
                        <span>
                          {mode === "actual" ? (
                            <Eye size={14} aria-hidden="true" />
                          ) : (
                            <Pencil size={14} aria-hidden="true" />
                          )}
                          {mode === "actual" ? "Факт" : "Вручную"}
                        </span>
                        <strong>
                          {Number(
                            mode === "actual"
                              ? (article?.views ?? 0)
                              : values.manualViews || 0,
                          ).toLocaleString("ru-RU")}
                        </strong>
                      </Button>
                    </div>
                  ))}
                </div>
                {getFieldError("viewCountMode") && (
                  <p role="alert">{getFieldError("viewCountMode")}</p>
                )}
                <div hidden={values.viewCountMode !== "manual"}>
                  <FormField
                    error={getFieldError("manualViews")}
                    id="article-manual-views"
                    label="Заданное число просмотров"
                  >
                    <input
                      className="article-form-control"
                      id="article-manual-views"
                      name="manualViews"
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={MAX_ARTICLE_VIEWS}
                      step={1}
                      value={values.manualViews}
                      aria-invalid={Boolean(getFieldError("manualViews"))}
                      readOnly={isPending || isSubmitLocked}
                      onBlur={() => validateField("manualViews")}
                      onChange={(event) =>
                        updateField("manualViews", event.target.value)
                      }
                    />
                  </FormField>
                </div>
                <small>
                  Факт считается всегда. Источник сохранится вместе со статьёй.
                </small>
              </div>

              {isPublishing ? (
                <FormField
                  error={getFieldError("publishedAt")}
                  help="Оставьте пустым для публикации сейчас."
                  id="article-published-at"
                  label="Дата публикации (UTC)"
                >
                  <div className="relative">
                    <input
                      aria-invalid={Boolean(getFieldError("publishedAt"))}
                      className="article-form-control"
                      id="article-published-at"
                      onBlur={() => validateField("publishedAt")}
                      onChange={(event) =>
                        updateField("publishedAt", event.currentTarget.value)
                      }
                      onInput={(event) =>
                        updateField("publishedAt", event.currentTarget.value)
                      }
                      type="datetime-local"
                      value={values.publishedAt}
                    />
                  </div>
                </FormField>
              ) : null}

              <Button
                className="w-full"
                variant="secondary"
                disabled={submitDisabled}
                isLoading={
                  isPending ||
                  isSubmitLocked ||
                  coverUploadState.isUploading ||
                  bodyImageUploadState.isUploading
                }
                loadingLabel={
                  coverUploadState.isUploading
                    ? "Загрузка обложки…"
                    : bodyImageUploadState.isUploading
                      ? "Загрузка изображения…"
                      : "Сохранение…"
                }
                size="lg"
                type="submit"
              >
                {isPublishing ? (
                  <>
                    <Send aria-hidden="true" size={16} />
                    {isEditing ? "Обновить публикацию" : "Опубликовать статью"}
                  </>
                ) : (
                  <>
                    <Save aria-hidden="true" size={16} />
                    {isEditing ? "Сохранить черновик" : "Сохранить черновик"}
                  </>
                )}
              </Button>
              <p className="text-center text-[0.7rem] leading-5 text-[var(--text-muted)]">
                {isEditing
                  ? "Изменения сохранятся после проверки."
                  : "После сохранения откроется статья."}
              </p>
            </div>
          </section>
          <section
            className="article-editor-readiness"
            aria-label="Готовность к публикации"
          >
            <header>
              <h2>Готовность к публикации</h2>
              <span>
                {readinessItems.filter((item) => item.complete).length}/
                {readinessItems.length}
              </span>
            </header>
            <progress
              aria-label="Готовность к публикации"
              value={readinessItems.filter((item) => item.complete).length}
              max={readinessItems.length}
            />
            <ul>
              {readinessItems.map((item) => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <Pill tone={item.complete ? "success" : "warning"}>
                    {item.complete ? "Готово" : "Не заполнено"}
                  </Pill>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <div className="article-editor-mobile-save">
        <div className="min-w-0">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]">
            {isPublishing ? "Опубликовано" : "Черновик"}
          </p>
          <p className="truncate text-sm font-semibold">
            {values.title || "Без заголовка"}
          </p>
        </div>
        <Button
          className="min-w-[9rem]"
          disabled={submitDisabled}
          isLoading={isPending || isSubmitLocked}
          loadingLabel="Сохранение"
          size="lg"
          type="submit"
        >
          <Save aria-hidden="true" size={15} />
          {isPublishing
            ? isEditing
              ? "Обновить публикацию"
              : "Опубликовать статью"
            : isEditing
              ? "Сохранить черновик"
              : "Сохранить черновик"}
        </Button>
      </div>
    </form>
  );
}

function focusFirstInvalidField(form: HTMLFormElement | null) {
  const invalidField = form?.querySelector<HTMLElement>(
    '[aria-invalid="true"]',
  );
  invalidField?.focus();
}

function useUnsavedChangesWarning(enabled: boolean) {
  const [destination, setDestination] = useState<string | null>(null);
  const shouldWarnRef = useRef(enabled);

  useEffect(() => {
    shouldWarnRef.current = enabled;

    if (!enabled) {
      return;
    }

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!shouldWarnRef.current) return;
      event.preventDefault();
      event.returnValue = "";
    }

    function handleLinkClick(event: MouseEvent) {
      if (event.defaultPrevented || !(event.target instanceof Element)) {
        return;
      }

      const anchor = event.target.closest<HTMLAnchorElement>("a[href]");

      if (!anchor || anchor.target === "_blank") {
        return;
      }

      const destination = new URL(anchor.href, window.location.href);
      const current = new URL(window.location.href);

      if (
        destination.origin === current.origin &&
        destination.pathname === current.pathname &&
        destination.search === current.search
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      setDestination(destination.toString());
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleLinkClick, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleLinkClick, true);
    };
  }, [enabled]);

  return {
    destination,
    stay: () => setDestination(null),
    leave: () => {
      const nextDestination = destination;
      shouldWarnRef.current = false;
      setDestination(null);
      if (nextDestination) window.location.assign(nextDestination);
    },
  };
}
