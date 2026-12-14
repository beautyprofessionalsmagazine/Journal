"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import {
  AlertCircle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Eraser,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  Minus,
  Megaphone,
  Pilcrow,
  Quote,
  Redo2,
  RotateCcw,
  Strikethrough,
  Underline as UnderlineIcon,
  X,
  type LucideIcon,
} from "lucide-react";
import { type MouseEvent, useEffect, useId, useRef, useState } from "react";

import { normalizeArticleLink as normalizeLinkHref } from "../lib/article-links";
import { isSafeEditorLinkHref } from "@/features/articles/validation/article-validation";
import { Button } from "@/shared/components/ui";
import { adBreakPosition, toggleAdBreak } from "../editor/article-ad-break";
import { joinImportedLines } from "@/features/articles/lib/join-imported-lines";

type ArticleTiptapToolbarProps = {
  editor: Editor | null;
  imageUploadError?: string | null;
  isUploadingImage?: boolean;
  onDismissImageUploadError?: () => void;
  onInsertImage?: () => void;
};

export function ArticleTiptapToolbar({
  editor,
  imageUploadError = null,
  isUploadingImage = false,
  onDismissImageUploadError,
  onInsertImage,
}: ArticleTiptapToolbarProps) {
  const [isLinkEditorOpen, setIsLinkEditorOpen] = useState(false);
  const [linkHref, setLinkHref] = useState("");
  const [linkError, setLinkError] = useState<string | null>(null);
  const linkInputRef = useRef<HTMLInputElement>(null);
  const linkSelectionRef = useRef<{ from: number; to: number } | null>(null);
  const linkInputId = useId();
  const linkErrorId = useId();

  const toolbarState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) =>
      currentEditor
        ? {
            adBreak: adBreakPosition(currentEditor) >= 0,
            paragraph: currentEditor.isActive("paragraph"),
            heading2: currentEditor.isActive("heading", { level: 2 }),
            heading3: currentEditor.isActive("heading", { level: 3 }),
            bold: currentEditor.isActive("bold"),
            italic: currentEditor.isActive("italic"),
            underline: currentEditor.isActive("underline"),
            strike: currentEditor.isActive("strike"),
            bulletList: currentEditor.isActive("bulletList"),
            orderedList: currentEditor.isActive("orderedList"),
            blockquote: currentEditor.isActive("blockquote"),
            link: currentEditor.isActive("link"),
            alignLeft: currentEditor.isActive({ textAlign: "left" }),
            alignCenter: currentEditor.isActive({ textAlign: "center" }),
            alignRight: currentEditor.isActive({ textAlign: "right" }),
            canUndo: currentEditor.can().undo(),
            canRedo: currentEditor.can().redo(),
            canJoinLines: !currentEditor.state.selection.empty,
          }
        : null,
  });

  useEffect(() => {
    if (isLinkEditorOpen) {
      linkInputRef.current?.focus();
    }
  }, [isLinkEditorOpen]);

  function openLinkEditor() {
    if (!editor) {
      return;
    }

    const currentHref = editor.getAttributes("link").href;
    const { from, to } = editor.state.selection;
    linkSelectionRef.current = { from, to };
    setLinkHref(typeof currentHref === "string" ? currentHref : "");
    setLinkError(null);
    setIsLinkEditorOpen(true);
  }

  function closeLinkEditor() {
    setIsLinkEditorOpen(false);
    setLinkError(null);
    editor?.commands.focus();
  }

  function applyLink() {
    if (!editor) {
      return;
    }

    const normalizedHref = normalizeLinkHref(linkHref);

    if (!normalizedHref || !isSafeEditorLinkHref(normalizedHref)) {
      setLinkError("Укажите корректную ссылку.");
      return;
    }

    const linkChain = editor.chain().focus();

    if (linkSelectionRef.current) {
      linkChain.setTextSelection(linkSelectionRef.current);
    }

    linkChain
      .extendMarkRange("link")
      .setLink({
        href: normalizedHref,
        rel: "noopener noreferrer",
        target: normalizedHref.startsWith("/") ? null : "_blank",
      })
      .run();
    linkSelectionRef.current = null;
    setIsLinkEditorOpen(false);
    setLinkError(null);
  }

  function removeLink() {
    if (editor) {
      const linkChain = editor.chain().focus();

      if (linkSelectionRef.current) {
        linkChain.setTextSelection(linkSelectionRef.current);
      }

      linkChain.extendMarkRange("link").unsetLink().run();
    }

    linkSelectionRef.current = null;
    setIsLinkEditorOpen(false);
    setLinkError(null);
  }

  const isDisabled = !editor;

  return (
    <div className="sticky top-0 z-20 border-b border-black/15 bg-[var(--olive-50)] shadow-[0_1px_0_rgba(0,0,0,0.08)]">
      <div
        aria-label="Форматирование статьи"
        className="flex max-w-full snap-x flex-nowrap items-center gap-1 overflow-x-auto overscroll-x-contain p-2 [scrollbar-color:rgba(0,0,0,0.3)_transparent] [scrollbar-width:thin]"
        role="toolbar"
      >
        <ToolbarButton
          active={toolbarState?.paragraph}
          disabled={isDisabled}
          icon={Pilcrow}
          label="Абзац"
          onClick={() => editor?.chain().focus().setParagraph().run()}
        />
        <ToolbarButton
          active={toolbarState?.heading2}
          disabled={isDisabled}
          icon={Heading2}
          label="Заголовок 2"
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }
        />
        <ToolbarButton
          active={toolbarState?.heading3}
          disabled={isDisabled}
          icon={Heading3}
          label="Заголовок 3"
          onClick={() =>
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }
        />
        <ToolbarDivider />
        <ToolbarButton
          active={toolbarState?.bold}
          disabled={isDisabled}
          icon={Bold}
          label="Жирный"
          onClick={() => editor?.chain().focus().toggleBold().run()}
          shortcut="Control+B"
        />
        <ToolbarButton
          active={toolbarState?.italic}
          disabled={isDisabled}
          icon={Italic}
          label="Курсив"
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          shortcut="Control+I"
        />
        <ToolbarButton
          active={toolbarState?.underline}
          disabled={isDisabled}
          icon={UnderlineIcon}
          label="Подчёркнутый"
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          shortcut="Control+U"
        />
        <ToolbarButton
          active={toolbarState?.strike}
          disabled={isDisabled}
          icon={Strikethrough}
          label="Зачёркнутый"
          onClick={() => editor?.chain().focus().toggleStrike().run()}
        />
        <ToolbarDivider />
        <ToolbarButton
          active={toolbarState?.bulletList}
          disabled={isDisabled}
          icon={List}
          label="Маркированный список"
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
        />
        <ToolbarButton
          active={toolbarState?.orderedList}
          disabled={isDisabled}
          icon={ListOrdered}
          label="Нумерованный список"
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
        />
        <ToolbarButton
          active={toolbarState?.blockquote}
          disabled={isDisabled}
          icon={Quote}
          label="Цитата"
          onClick={() => editor?.chain().focus().toggleBlockquote().run()}
        />
        <ToolbarButton
          disabled={isDisabled}
          icon={Megaphone}
          active={toolbarState?.adBreak}
          label={toolbarState?.adBreak ? "Убрать рекламное место и показывать рекламу в середине" : "Вставить рекламное место после блока"}
          onClick={() => { if(editor) toggleAdBreak(editor); }}
        />
        <ToolbarButton
          disabled={isDisabled}
          icon={Minus}
          label="Разделитель"
          onClick={() => editor?.chain().focus().setHorizontalRule().run()}
        />
        <ToolbarButton
          active={toolbarState?.link}
          disabled={isDisabled}
          icon={Link2}
          label="Ссылка"
          onClick={openLinkEditor}
        />
        <ToolbarButton
          disabled={isDisabled || !onInsertImage}
          icon={isUploadingImage ? LoaderCircle : ImagePlus}
          iconClassName={isUploadingImage ? "animate-spin" : undefined}
          label={isUploadingImage ? "Загрузка изображения" : "Вставить изображение"}
          onClick={() => onInsertImage?.()}
        />
        <ToolbarDivider />
        <ToolbarButton
          active={toolbarState?.alignLeft}
          disabled={isDisabled}
          icon={AlignLeft}
          label="По левому краю"
          onClick={() => editor?.chain().focus().setTextAlign("left").run()}
        />
        <ToolbarButton
          active={toolbarState?.alignCenter}
          disabled={isDisabled}
          icon={AlignCenter}
          label="По центру"
          onClick={() => editor?.chain().focus().setTextAlign("center").run()}
        />
        <ToolbarButton
          active={toolbarState?.alignRight}
          disabled={isDisabled}
          icon={AlignRight}
          label="По правому краю"
          onClick={() => editor?.chain().focus().setTextAlign("right").run()}
        />
        <ToolbarDivider />
        <ToolbarButton
          disabled={isDisabled}
          icon={Eraser}
          label="Сбросить форматирование"
          onClick={() =>
            editor?.chain().focus().unsetAllMarks().clearNodes().run()
          }
        />
        <ToolbarButton
          disabled={isDisabled || !toolbarState?.canJoinLines}
          icon={Pilcrow}
          label="Объединить переносы в выделенном тексте"
          onClick={() =>
            editor
              ?.chain()
              .focus()
              .command(({ tr, state }) =>
                joinImportedLines(tr, state.selection.from, state.selection.to),
              )
              .run()
          }
        />
        <ToolbarButton
          disabled={isDisabled || !toolbarState?.canUndo}
          icon={RotateCcw}
          label="Отменить"
          onClick={() => editor?.chain().focus().undo().run()}
          shortcut="Control+Z"
        />
        <ToolbarButton
          disabled={isDisabled || !toolbarState?.canRedo}
          icon={Redo2}
          label="Повторить"
          onClick={() => editor?.chain().focus().redo().run()}
          shortcut="Control+Shift+Z"
        />
      </div>

      {isUploadingImage && !imageUploadError ? (
        <p
          aria-live="polite"
          className="flex items-center gap-2 border-t border-black/10 px-3 py-2 text-xs text-black/60"
        >
          <LoaderCircle aria-hidden="true" className="animate-spin" size={13} />
          Загрузка изображения…
        </p>
      ) : null}

      {imageUploadError ? (
        <div
          className="flex items-start gap-2 border-t border-red-700/25 bg-red-50 px-3 py-2 text-xs leading-5 text-red-800"
          role="alert"
        >
          <AlertCircle
            aria-hidden="true"
            className="mt-0.5 shrink-0"
            size={14}
          />
          <p className="min-w-0 flex-1">{imageUploadError}</p>
          <Button
            aria-label="Закрыть ошибку загрузки"
            className="min-h-8 shrink-0"
            onClick={() => onDismissImageUploadError?.()}
            size="icon"
            variant="icon"
          >
            <X aria-hidden="true" size={14} />
          </Button>
        </div>
      ) : null}

      {isLinkEditorOpen ? (
        <div className="flex flex-col gap-2 border-t border-black/10 px-3 py-3 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <label className="sr-only" htmlFor={linkInputId}>
              Адрес ссылки
            </label>
            <input
              aria-describedby={linkError ? linkErrorId : undefined}
              aria-invalid={Boolean(linkError)}
              className="min-h-11 w-full border border-black/20 bg-white px-3 text-sm outline-none transition focus:border-black"
              id={linkInputId}
              onChange={(event) => {
                setLinkHref(event.target.value);
                setLinkError(null);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") {
                  event.preventDefault();
                  closeLinkEditor();
                } else if (event.key === "Enter") {
                  event.preventDefault();
                  applyLink();
                }
              }}
              placeholder="https://example.com"
              ref={linkInputRef}
              type="text"
              value={linkHref}
            />
            {linkHref && isSafeEditorLinkHref(normalizeLinkHref(linkHref)) && (
              <p className="mt-2 break-all text-xs">
                Ссылка:{" "}
                <a
                  href={normalizeLinkHref(linkHref)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline"
                >
                  {normalizeLinkHref(linkHref)}
                </a>
              </p>
            )}
            {linkError ? (
              <p
                className="mt-1 text-xs text-red-700"
                id={linkErrorId}
                role="alert"
              >
                {linkError}
              </p>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button onClick={applyLink}>Применить</Button>
            {toolbarState?.link ? (
              <Button onClick={removeLink} variant="secondary">
                Удалить
              </Button>
            ) : null}
            <Button
              aria-label="Закрыть редактор ссылки"
              onClick={closeLinkEditor}
              variant="icon"
            >
              <X aria-hidden="true" size={16} />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type ToolbarButtonProps = {
  active?: boolean;
  disabled?: boolean;
  icon: LucideIcon;
  iconClassName?: string;
  label: string;
  onClick: () => void;
  shortcut?: string;
};

function ToolbarButton({
  active,
  disabled = false,
  icon: Icon,
  iconClassName,
  label,
  onClick,
  shortcut,
}: ToolbarButtonProps) {
  const tooltipId = useId();

  function preserveEditorSelection(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
  }

  return (
    <Button
      aria-describedby={tooltipId}
      aria-keyshortcuts={shortcut}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      className={`snap-start hover:translate-y-0 ${
        active
          ? "hover:bg-black hover:text-white"
          : "border-transparent hover:border-black/20 hover:bg-white hover:text-black"
      } disabled:border-transparent disabled:bg-transparent disabled:text-black/40`}
      disabled={disabled}
      onClick={onClick}
      onMouseDown={preserveEditorSelection}
      size="icon"
      title={shortcut ? `${label} (${shortcut})` : label}
      variant={active ? "lavender" : "ghost"}
    >
      <Icon
        aria-hidden="true"
        className={iconClassName}
        size={18}
        strokeWidth={1.75}
      />
      <span className="sr-only" id={tooltipId} role="tooltip">
        {shortcut ? `${label}, ${shortcut}` : label}
      </span>
    </Button>
  );
}

function ToolbarDivider() {
  return (
    <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-black/15" />
  );
}
