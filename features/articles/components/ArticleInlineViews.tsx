"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Pencil, X } from "lucide-react";
import { Button } from "@/shared/components/ui";
import {
  ArticleViewSettingsForm,
  type ArticleViewSettings,
} from "./ArticleViewSettingsForm";
export function ArticleInlineViews({
  article,
}: {
  article: ArticleViewSettings & { title: string };
}) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const node = dialog.current!;
    const opener = trigger.current;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    node.showModal();
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      opener?.focus();
    };
  }, [open]);
  const close = () => {
    if (!dialog.current?.querySelector('[aria-busy="true"]')) setOpen(false);
  };
  const counts = `${article.views.toLocaleString("en-US")} / ${article.viewCountMode === "manual" ? article.manualViews.toLocaleString("en-US") : "Auto"}`;
  return (
    <>
      <div className="article-inline-views">
        <Button
          ref={trigger}
          variant="text"
          size="sm"
          aria-label={`${counts}: Edit displayed views for ${article.title}`}
          aria-describedby={`${id}-hint`}
          onClick={() => setOpen(true)}
        >
          <span>{counts}</span>
          <Pencil size={12} aria-hidden="true" />
        </Button>
        <span className="article-views-hint" role="tooltip" id={`${id}-hint`}>
          Measured views / public display setting. Auto uses measured views;
          manual changes only the public counter.
        </span>
      </div>
      <dialog
        ref={dialog}
        className="article-views-dialog"
        aria-labelledby={`${id}-title`}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClose={() => setOpen(false)}
      >
        <header>
          <h2 id={`${id}-title`}>Displayed views</h2>
          <Button
            variant="text"
            size="icon"
            aria-label="Close view settings"
            onClick={close}
          >
            <X size={18} aria-hidden="true" />
          </Button>
        </header>
        <p>{article.title}</p>
        {open && (
          <ArticleViewSettingsForm
            article={article}
            compact
            onCancel={close}
            onSaved={() => setOpen(false)}
          />
        )}
      </dialog>
    </>
  );
}
