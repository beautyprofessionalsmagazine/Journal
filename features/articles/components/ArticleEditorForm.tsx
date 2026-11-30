"use client";

import {
  AlertCircle,
  Check,
  Clock3,
  RotateCcw,
  Save,
  Send,
} from "lucide-react";
import {
  type FormEvent,
  type ReactNode,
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
import { Button, Select } from "@/shared/components/ui";

const emptyInitialValues: ArticleFormValues = {
  ...emptyArticleFormValues,
  contentJson: {
    ...emptyArticleFormValues.contentJson,
    content: [...emptyArticleFormValues.contentJson.content],
  },
};

type ArticleEditorFormProps = {
  article?: Article;
  returnTo?: string;
};

export function ArticleEditorForm({
  article,
  returnTo = "/admin/articles",
}: ArticleEditorFormProps) {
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
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isSlugManual, setIsSlugManual] = useState(false);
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
  const [isCoverComposerOpen, setIsCoverComposerOpen] = useState(false);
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
        label: "Headline and byline",
        complete: Boolean(values.title.trim() && values.author.trim()),
      },
      {
        label: "Description",
        complete: Boolean(values.description.trim()),
      },
      {
        label: "Article body",
        complete: hasMeaningfulTiptapContent(values.contentJson),
      },
      {
        label: "Cover and alt text",
        complete: Boolean(
          values.coverImage.trim() && values.coverImageAlt.trim(),
        ),
      },
      {
        label: "Inline image alt text",
        complete: inlineImages.every((image) => Boolean(image.alt)),
      },
    ];
  }, [values]);

  const unsavedChanges = useUnsavedChangesWarning(
    isDirty && !isPending && !isSubmitLocked,
  );

  useEffect(() => {
    if (serverState.status === "error") {
      submissionLockRef.current = false;
      const animationFrame = window.requestAnimationFrame(() => {
        setIsSubmitLocked(false);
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
      setClientMessage(
        "Wait for the cover image upload to finish before saving.",
      );
      return;
    }

    if (coverUploadStateRef.current.error) {
      event.preventDefault();
      setClientMessage("Retry or remove the failed cover image before saving.");
      return;
    }

    // A failed body image simply never gets inserted, so only an upload still in
    // flight needs to hold the save back.
    if (bodyImageUploadStateRef.current.isUploading) {
      event.preventDefault();
      setClientMessage(
        "Wait for the article image upload to finish before saving.",
      );
      return;
    }

    const validationResult = validateArticleInput(values);

    if (!validationResult.success) {
      event.preventDefault();
      setClientErrors(getArticleFieldErrors(validationResult.error));
      setChangedSinceServer({});
      setClientMessage("Review the highlighted fields before saving.");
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
      className="min-w-0 pb-24 xl:pb-0"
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
      <input name="returnTo" type="hidden" value={returnTo} />
      <input name="contentJson" type="hidden" value={serializedContentJson} />

      <UnsavedChangesDialog
        onLeave={unsavedChanges.leave}
        onStay={unsavedChanges.stay}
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

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          {isDirty ? "Unsaved changes" : "Saved article"}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            isLoading={previewBusy}
            onClick={async () => {
              if (!formRef.current) return;
              setPreviewBusy(true);
              setPreviewUrl("");
              try {
                const result = await previewArticleAction(
                  new FormData(formRef.current),
                );
                if (result.url) setPreviewUrl(result.url);
                else setClientMessage(result.error || "Preview failed.");
              } finally {
                setPreviewBusy(false);
              }
            }}
          >
            Preview current draft
          </Button>
          {previewUrl && (
            <a
              className="self-center underline"
              href={previewUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open private preview ↗
            </a>
          )}
          <Button
            type="submit"
            disabled={submitDisabled}
            isLoading={isPending || isSubmitLocked}
            loadingLabel="Saving"
          >
            {isPublishing
              ? isEditing
                ? "Update & publish"
                : "Publish article"
              : isEditing
                ? "Update draft"
                : "Save draft"}
          </Button>
        </div>
      </div>
      <div className="grid min-w-0 gap-8 xl:grid-cols-[minmax(0,1fr)_19rem] xl:items-start">
        <div className="min-w-0">
          <section
            aria-labelledby="story-details-heading"
            className="border-y border-black/15"
          >
            <div className="flex items-center justify-between gap-4 border-b border-black/10 py-3">
              <h2
                className="text-xs font-semibold uppercase tracking-[0.14em]"
                id="story-details-heading"
              >
                Story details
              </h2>
              <span className="text-xs text-black/45">
                <span aria-hidden="true">*</span> Required
              </span>
            </div>

            <div className="py-7 sm:py-9">
              <FormField
                error={getFieldError("title")}
                id="article-title"
                label="Headline"
                required
              >
                <input
                  aria-describedby={
                    getFieldError("title")
                      ? "article-title-error"
                      : "article-title-help"
                  }
                  aria-invalid={Boolean(getFieldError("title"))}
                  autoFocus
                  className="min-h-11 w-full border-0 border-b border-black/20 bg-transparent pb-3 [font-family:var(--font-editorial-title)] text-4xl font-bold leading-[1.05] outline-none transition placeholder:text-black/25 focus:border-black sm:text-5xl lg:text-6xl"
                  id="article-title"
                  name="title"
                  onBlur={() => validateField("title")}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  placeholder="Give the story a clear headline"
                  required
                  value={values.title}
                />
                {!getFieldError("title") ? (
                  <p
                    className="mt-2 text-xs leading-5 text-black/48"
                    id="article-title-help"
                  >
                    Keep it specific, memorable, and easy to scan.
                  </p>
                ) : null}
              </FormField>

              <div className="mt-7 grid gap-5 md:grid-cols-2">
                <FormField
                  action={
                    <Button
                      className="min-h-11 px-2 text-black/55 underline decoration-black/25 underline-offset-4 hover:text-black"
                      onClick={resumeAutomaticSlug}
                      size="sm"
                      variant="text"
                    >
                      <RotateCcw aria-hidden="true" size={11} />
                      Reset
                    </Button>
                  }
                  error={getFieldError("slug")}
                  id="article-slug"
                  label="URL slug"
                  meta={isSlugManual ? "Manual" : "Auto"}
                  required
                >
                  <div className="flex min-h-12 items-center border border-black/20 bg-white focus-within:border-black">
                    <span
                      aria-hidden="true"
                      className="shrink-0 pl-3 text-sm text-black/35"
                    >
                      /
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
                  label="Author"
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
                    placeholder="Author name"
                    required
                    value={values.author}
                  />
                </FormField>
              </div>

              <div className="mt-5 grid gap-5 md:grid-cols-2">
                <FormField
                  error={getFieldError("category")}
                  id="article-category"
                  label="Category"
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
                    options={categoryConfigs.map((category) => ({
                      label: category.name,
                      value: category.name,
                    }))}
                    required
                    value={values.category}
                  />
                </FormField>

                <FormField
                  error={getFieldError("tags")}
                  help="Separate tags with commas."
                  id="article-tags"
                  label="Tags"
                >
                  <input
                    aria-invalid={Boolean(getFieldError("tags"))}
                    className="article-form-control"
                    id="article-tags"
                    name="tags"
                    onBlur={() => validateField("tags")}
                    onChange={(event) =>
                      updateField("tags", event.target.value)
                    }
                    placeholder="skincare, backstage, profile"
                    value={values.tags}
                  />
                </FormField>
              </div>

              <div className="mt-5">
                <FormField
                  error={getFieldError("description")}
                  help="Used on article cards, search results, and the story intro."
                  id="article-description"
                  label="Description"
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
                    placeholder="Write a concise editorial summary…"
                    required={isPublishing}
                    value={values.description}
                  />
                </FormField>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="article-body-heading"
            className="mt-8 min-w-0"
          >
            <div className="mb-3 flex items-end justify-between gap-4">
              <div>
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-black/45">
                  Writing desk
                </p>
                <h2
                  className="mt-1 [font-family:var(--font-editorial-title)] text-3xl font-bold"
                  id="article-body-heading"
                >
                  Article body <span aria-hidden="true">*</span>
                </h2>
              </div>
              <span className="hidden text-xs text-black/45 sm:block">
                Article body
              </span>
            </div>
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
          </section>
        </div>

        <aside
          aria-label="Cover and publishing settings"
          className="min-w-0 space-y-6 xl:sticky xl:top-6"
        >
          <section
            aria-labelledby="cover-image-heading"
            className="border border-black/15 p-4"
          >
            <div className="mb-4 flex items-baseline justify-between gap-3">
              <h2
                className="[font-family:var(--font-editorial-title)] text-2xl font-bold"
                id="cover-image-heading"
              >
                Cover image
              </h2>
              <span className="text-[0.65rem] font-semibold uppercase text-black/45">
                {isPublishing ? "Required" : "Optional"}
              </span>
            </div>
            <CoverImageUploader
              error={getFieldError("coverImage")}
              onChange={(coverImage) => {
                updateField("coverImage", coverImage);
                updateField("coverImageSettings", defaultCoverImageSettings);
              }}
              onCompositionRequested={() => setIsCoverComposerOpen(true)}
              onUploadStateChange={handleCoverUploadStateChange}
              slug={values.slug}
              value={values.coverImage}
            />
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
            <div className="mt-4">
              <FormField
                error={getFieldError("coverImageAlt")}
                help="Describe the visual content, not its filename."
                id="article-cover-alt"
                label="Alt text"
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
          </section>

          <section
            aria-labelledby="publishing-heading"
            className="border border-black bg-white"
          >
            <div className="border-b border-black px-4 py-4">
              <p className="text-[0.65rem] font-semibold uppercase tracking-[0.14em] text-black/45">
                Final step
              </p>
              <h2
                className="mt-1 [font-family:var(--font-editorial-title)] text-3xl font-bold"
                id="publishing-heading"
              >
                Publishing
              </h2>
            </div>

            <div className="space-y-5 p-4">
              <FormField
                error={getFieldError("status")}
                id="article-status"
                label="Status"
                required
              >
                <Select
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
                    { label: "Draft", value: "draft" },
                    { label: "Published", value: "published" },
                  ]}
                  required
                  value={values.status}
                />
              </FormField>

              {!article ? (
                <div className="space-y-5 border-y border-black/10 py-4">
                  <p className="text-sm">
                    Actual views: <strong>0</strong>
                  </p>
                  <FormField
                    error={getFieldError("viewCountMode")}
                    help="Actual views keep counting even when a manual count is displayed."
                    id="article-view-mode"
                    label="Display views from"
                  >
                    <Select
                      ariaDescribedBy={
                        getFieldError("viewCountMode")
                          ? "article-view-mode-error"
                          : "article-view-mode-help"
                      }
                      disabled={isPending || isSubmitLocked}
                      id="article-view-mode"
                      invalid={Boolean(getFieldError("viewCountMode"))}
                      name="viewCountMode"
                      onChange={(value) =>
                        updateField(
                          "viewCountMode",
                          value as ArticleFormValues["viewCountMode"],
                        )
                      }
                      options={[
                        { label: "Actual views", value: "actual" },
                        { label: "Manual views", value: "manual" },
                      ]}
                      value={values.viewCountMode}
                    />
                  </FormField>
                  <FormField
                    error={getFieldError("manualViews")}
                    help="Used only when Manual views is selected."
                    id="article-manual-views"
                    label="Manual view count"
                  >
                    <input
                      aria-describedby={
                        getFieldError("manualViews")
                          ? "article-manual-views-error"
                          : "article-manual-views-help"
                      }
                      aria-invalid={Boolean(getFieldError("manualViews"))}
                      className="article-form-control"
                      id="article-manual-views"
                      inputMode="numeric"
                      max={MAX_ARTICLE_VIEWS}
                      min={0}
                      name="manualViews"
                      onBlur={() => validateField("manualViews")}
                      onChange={(event) =>
                        updateField("manualViews", event.target.value)
                      }
                      readOnly={isPending || isSubmitLocked}
                      step={1}
                      type="number"
                      value={values.manualViews}
                    />
                  </FormField>
                </div>
              ) : null}

              {isPublishing ? (
                <FormField
                  error={getFieldError("publishedAt")}
                  help="Leave empty to publish immediately."
                  id="article-published-at"
                  label="Publish date"
                >
                  <div className="relative">
                    <Clock3
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-black/45"
                      size={16}
                    />
                    <input
                      aria-invalid={Boolean(getFieldError("publishedAt"))}
                      className="article-form-control pl-10"
                      id="article-published-at"
                      name="publishedAt"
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
              ) : (
                <input
                  name="publishedAt"
                  type="hidden"
                  value={values.publishedAt}
                />
              )}

              <div className="border-t border-black/10 pt-4">
                <p className="text-[0.65rem] font-semibold uppercase tracking-[0.12em] text-black/48">
                  Publish readiness
                </p>
                <ul className="mt-3 space-y-2">
                  {readinessItems.map((item) => (
                    <li
                      className="flex items-center gap-2 text-xs"
                      key={item.label}
                    >
                      <span
                        className={`inline-flex size-4 shrink-0 items-center justify-center rounded-full border ${
                          item.complete
                            ? "border-black bg-black text-white"
                            : "border-black/20 text-transparent"
                        }`}
                      >
                        <Check aria-hidden="true" size={10} strokeWidth={2.5} />
                      </span>
                      <span
                        className={
                          item.complete ? "text-black" : "text-black/48"
                        }
                      >
                        {item.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button
                className="w-full"
                disabled={submitDisabled}
                isLoading={
                  isPending ||
                  isSubmitLocked ||
                  coverUploadState.isUploading ||
                  bodyImageUploadState.isUploading
                }
                loadingLabel={
                  coverUploadState.isUploading
                    ? "Uploading cover…"
                    : bodyImageUploadState.isUploading
                      ? "Uploading image…"
                      : "Saving…"
                }
                size="lg"
                type="submit"
              >
                {isPublishing ? (
                  <>
                    <Send aria-hidden="true" size={16} />
                    {isEditing ? "Update & publish" : "Publish article"}
                  </>
                ) : (
                  <>
                    <Save aria-hidden="true" size={16} />
                    {isEditing ? "Update draft" : "Save draft"}
                  </>
                )}
              </Button>
              <p className="text-center text-[0.7rem] leading-5 text-black/45">
                {isEditing
                  ? "Changes replace the stored article after validation."
                  : "You’ll review the stored article after saving."}
              </p>
            </div>
          </section>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-black bg-white/95 px-4 py-3 backdrop-blur-sm xl:hidden">
        <div className="min-w-0">
          <p className="text-[0.62rem] font-semibold uppercase tracking-[0.12em] text-black/48">
            {isPublishing ? "Published" : "Draft"}
          </p>
          <p className="truncate text-sm font-semibold">
            {values.title || "Untitled article"}
          </p>
        </div>
        <Button
          className="min-w-[9rem]"
          disabled={submitDisabled}
          isLoading={isPending || isSubmitLocked}
          loadingLabel="Saving"
          size="lg"
          type="submit"
        >
          <Save aria-hidden="true" size={15} />
          {isPublishing
            ? isEditing
              ? "Update & publish"
              : "Publish article"
            : isEditing
              ? "Update draft"
              : "Save draft"}
        </Button>
      </div>
    </form>
  );
}

type FormFieldProps = {
  id: string;
  label: string;
  children: ReactNode;
  action?: ReactNode;
  error?: string;
  help?: string;
  meta?: string;
  required?: boolean;
};

function FormField({
  id,
  label,
  children,
  action,
  error,
  help,
  meta,
  required = false,
}: FormFieldProps) {
  return (
    <div className="min-w-0">
      <div className="mb-2 flex min-h-4 items-center justify-between gap-3">
        <label
          className="text-[0.68rem] font-semibold uppercase tracking-[0.1em]"
          htmlFor={id}
        >
          {label}
          {required ? <span aria-hidden="true"> *</span> : null}
        </label>
        <div className="flex items-center gap-2">
          {meta ? (
            <span className="text-[0.62rem] font-semibold uppercase tracking-[0.08em] text-black/42">
              {meta}
            </span>
          ) : null}
          {action}
        </div>
      </div>
      {children}
      {error ? (
        <p
          className="mt-2 text-xs leading-5 text-red-700"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </p>
      ) : help ? (
        <p className="mt-2 text-xs leading-5 text-black/48" id={`${id}-help`}>
          {help}
        </p>
      ) : null}
    </div>
  );
}

function focusFirstInvalidField(form: HTMLFormElement | null) {
  const invalidField = form?.querySelector<HTMLElement>(
    '[aria-invalid="true"]',
  );
  invalidField?.focus();
}

type UnsavedChangesDialogProps = {
  onLeave: () => void;
  onStay: () => void;
  open: boolean;
};

function UnsavedChangesDialog({
  onLeave,
  onStay,
  open,
}: UnsavedChangesDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const stayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      stayRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      aria-describedby="unsaved-changes-description"
      aria-labelledby="unsaved-changes-title"
      className="confirm-dialog m-auto w-[min(calc(100%_-_2rem),32rem)] border border-black bg-white p-0 text-black shadow-[0_28px_90px_rgba(0,0,0,0.35)] backdrop:bg-black/60"
      onCancel={(event) => {
        event.preventDefault();
        onStay();
      }}
      ref={dialogRef}
    >
      <div className="border-b border-black px-5 py-5 sm:px-7">
        <p className="editorial-kicker text-[var(--champagne-dark)]">
          Article in progress
        </p>
        <h2
          className="mt-2 [font-family:var(--font-editorial-title)] text-4xl font-bold leading-none"
          id="unsaved-changes-title"
        >
          Leave this edit?
        </h2>
      </div>
      <div className="px-5 py-6 sm:px-7">
        <p
          className="text-sm leading-6 text-black/68"
          id="unsaved-changes-description"
        >
          Your article and cover composition changes have not been saved yet.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button onClick={onStay} ref={stayRef} variant="secondary">
            Keep editing
          </Button>
          <Button onClick={onLeave} variant="primary">
            Leave without saving
          </Button>
        </div>
      </div>
    </dialog>
  );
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
        destination.search === current.search &&
        destination.hash === current.hash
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
