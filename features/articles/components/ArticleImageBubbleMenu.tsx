"use client";

import { closeHistory } from "@tiptap/pm/history";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  AlignCenter,
  PanelLeft,
  PanelRight,
  GalleryVertical,
  Minimize2,
  AlignLeft,
  AlignRight,
  Check,
  Trash2,
  Type,
  X,
  type LucideIcon,
} from "lucide-react";
import { type MouseEvent, useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import {
  normalizeArticleImageAlign,
  type ArticleImageAlign,
} from "@/features/articles/types/article";
import { Button } from "@/shared/components/ui";

const alignControls: {
  align: ArticleImageAlign;
  icon: LucideIcon;
  label: string;
}[] = [
  { align: "left", icon: AlignLeft, label: "Изображение слева" },
  { align: "center", icon: AlignCenter, label: "Изображение по центру" },
  { align: "right", icon: AlignRight, label: "Изображение справа" },
];

type ArticleImageBubbleMenuProps = {
  editor: Editor | null;
};

/* Contextual image controls stay in the editor focus order. Keeping this panel
 * mounted preserves the node selection while the alt-text input has focus. */
export function ArticleImageBubbleMenu({
  editor,
}: ArticleImageBubbleMenuProps) {
  // Held as the position of the image being edited, so selecting a different
  // image (or clicking away) closes the alt editor without an extra effect.
  const [altEditorPosition, setAltEditorPosition] = useState<number | null>(
    null,
  );
  const [altDraft, setAltDraft] = useState("");
  const altInputRef = useRef<HTMLInputElement>(null);
  const altInputId = useId();
  const panel = useRef<HTMLDivElement>(null);

  const imageState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => {
      if (!currentEditor?.isActive("image")) {
        return null;
      }

      const attributes = currentEditor.getAttributes("image");

      return {
        align: normalizeArticleImageAlign(attributes.align),
        compact: attributes.compact === true,
        wrap: attributes.wrap ?? "none",
        alt: typeof attributes.alt === "string" ? attributes.alt : "",
        position: currentEditor.state.selection.from,
      };
    },
  });

  const isAltEditorOpen =
    imageState !== null && altEditorPosition === imageState.position;

  useEffect(() => {
    if (isAltEditorOpen) {
      altInputRef.current?.focus();
      altInputRef.current?.select();
    }
  }, [isAltEditorOpen]);

  useLayoutEffect(() => {
    if (!editor || !imageState || !panel.current) return;
    const image = editor.view.nodeDOM(imageState.position);
    const controls = panel.current;
    const surface = controls.parentElement!;
    if (!(image instanceof HTMLImageElement)) return;
    const place = () => {
      const box = image.getBoundingClientRect(),
        bounds = surface.getBoundingClientRect();
      controls.style.maxWidth =
        Math.min(bounds.width - 8, Math.max(box.width - 12, 150)) + "px";
      controls.style.left =
        Math.max(
          4,
          Math.min(
            box.left - bounds.left + 6,
            bounds.width - controls.offsetWidth - 4,
          ),
        ) + "px";
      controls.style.top = Math.max(0, box.top - bounds.top + 6) + "px";
    };
    place();
    const observer = new ResizeObserver(place);
    for (const node of [image, surface, controls]) observer.observe(node);
    editor.on("transaction", place);
    return () => {
      observer.disconnect();
      editor.off("transaction", place);
    };
  }, [editor, imageState, isAltEditorOpen]);

  if (!editor) {
    return null;
  }

  function openAltEditor() {
    if (!imageState) {
      return;
    }

    setAltDraft(imageState.alt);
    setAltEditorPosition(imageState.position);
  }

  function applyAlt() {
    editor
      ?.chain()
      .focus()
      .updateAttributes("image", { alt: altDraft.trim() })
      .run();
    closeAltEditor();
  }

  function closeAltEditor() {
    setAltEditorPosition(null);
  }

  function setAlign(align: ArticleImageAlign) {
    editor
      ?.chain()
      .focus()
      .updateAttributes("image", { align, wrap: "none" })
      .run();
  }

  function removeImage() {
    closeAltEditor();
    editor?.chain().focus().command(({tr}) => {
      closeHistory(tr);
      return true;
    }).deleteSelection().run();
  }

  return (
    <div ref={panel} className="article-image-controls" hidden={!imageState}>
      <div
        aria-label="Настройки изображения"
        className="flex items-center gap-1"
        role="toolbar"
      >
        {alignControls.map((control) => (
          <BubbleButton
            active={
              imageState?.wrap === "none" && imageState.align === control.align
            }
            icon={control.icon}
            key={control.align}
            label={control.label}
            onClick={() => setAlign(control.align)}
          />
        ))}
        <span
          aria-hidden="true"
          className="mx-1 h-6 w-px shrink-0 bg-black/15"
        />
        {(
          [
            ["left", "Текст справа", PanelLeft],
            ["right", "Текст слева", PanelRight],
            ["none", "Отдельно", GalleryVertical],
          ] as const
        ).map(([wrap, label, icon]) => (
          <BubbleButton
            key={wrap}
            active={imageState?.wrap === wrap}
            icon={icon}
            label={label}
            onClick={() =>
              editor
                .chain()
                .focus()
                .updateAttributes("image", {
                  wrap,
                  align: wrap === "none" ? "center" : wrap,
                })
                .run()
            }
          />
        ))}
        <BubbleButton
          icon={Minimize2}
          active={imageState?.compact}
          label="Узкая отдельная иллюстрация"
          onClick={() =>
            editor
              .chain()
              .focus()
              .updateAttributes("image", {
                compact: !imageState?.compact,
                wrap: "none",
              })
              .run()
          }
        />
        <BubbleButton
          active={isAltEditorOpen}
          icon={Type}
          label={
            imageState?.alt
              ? "Изменить описание"
              : "Добавить описание изображения"
          }
          onClick={openAltEditor}
        />
        <BubbleButton
          icon={Trash2}
          label="Удалить изображение"
          onClick={removeImage}
          variant="destructive"
        />
      </div>
      {isAltEditorOpen ? (
        <div className="flex items-center gap-1 border-t border-black/10 pt-1">
          <label className="sr-only" htmlFor={altInputId}>
            Описание изображения
          </label>
          <input
            className="min-h-9 w-full min-w-0 border border-black/20 bg-white px-2 text-sm outline-none transition focus:border-black"
            id={altInputId}
            onChange={(event) => setAltDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                applyAlt();
              } else if (event.key === "Escape") {
                event.preventDefault();
                closeAltEditor();
                editor?.commands.focus();
              }
            }}
            placeholder="Опишите изображение…"
            ref={altInputRef}
            type="text"
            value={altDraft}
          />
          <BubbleButton
            icon={Check}
            label="Сохранить описание"
            onClick={applyAlt}
            preserveSelection={false}
          />
          <BubbleButton
            icon={X}
            label="Отменить описание"
            onClick={() => {
              closeAltEditor();
              editor?.commands.focus();
            }}
            preserveSelection={false}
          />
        </div>
      ) : null}
    </div>
  );
}

type BubbleButtonProps = {
  active?: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  preserveSelection?: boolean;
  variant?: "destructive";
};

function BubbleButton({
  active,
  icon: Icon,
  label,
  onClick,
  preserveSelection = true,
  variant,
}: BubbleButtonProps) {
  function keepImageSelected(event: MouseEvent<HTMLButtonElement>) {
    if (preserveSelection) {
      event.preventDefault();
    }
  }

  return (
    <Button
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      className={`shrink-0 hover:translate-y-0 ${
        active
          ? "hover:bg-black hover:text-white"
          : "border-transparent hover:border-black/20 hover:bg-white hover:text-black"
      }`}
      onClick={onClick}
      onMouseDown={keepImageSelected}
      size="icon"
      title={label}
      variant={active ? "lavender" : (variant ?? "ghost")}
    >
      <Icon aria-hidden="true" size={16} strokeWidth={1.75} />
    </Button>
  );
}
