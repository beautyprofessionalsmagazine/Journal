"use client";
import { useState } from "react";
import { Eye } from "lucide-react";
import { Button, Modal, DeviceSwitch, Select } from "@/shared/components/ui";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
export function ArticlePreview({
  src,
  title,
  icon = false,
  open: controlledOpen,
  onClose,
}: {
  src: string;
  title: string;
  icon?: boolean;
  open?: boolean;
  onClose?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(1440);
  const [page, setPage] = useState("article");
  return (
    <>
      {controlledOpen === undefined && (
        <Button
          variant={icon ? "ghost" : "lavender"}
          size={icon ? "icon" : "sm"}
          aria-label={`Предпросмотр: ${title}`}
          title="Предпросмотр"
          onClick={() => setOpen(true)}
        >
          <Eye size={16} />
          {!icon && "Предпросмотр"}
        </Button>
      )}
      <Modal
        open={controlledOpen ?? open}
        onClose={() => {
          setOpen(false);
          onClose?.();
        }}
        title="Предпросмотр"
        actions={
          <>
            <Select
              id="article-preview-page"
              ariaLabel="Страница предпросмотра"
              value={page}
              onChange={setPage}
              options={[
                { value: "article", label: "Статья" },
                { value: "home", label: "Главная" },
                { value: "category", label: "Категория" },
              ]}
            />
            <DeviceSwitch width={width} onChange={setWidth} />
          </>
        }
      >
        <ResponsivePreview width={width} height={900}>
          <iframe
            title={`Предпросмотр: ${title}`}
            src={`${src}${src.includes("?") ? "&" : "?"}context=${page}`}
          />
        </ResponsivePreview>
      </Modal>
    </>
  );
}
