"use client";
import { useRef, useState } from "react";
import { Eye } from "lucide-react";
import { Button } from "./Button";
import { Modal, DeviceSwitch } from "./Modal";
import { ResponsivePreview } from "./ResponsivePreview";
export function PagePreview({
  src,
  title,
  label = "Предпросмотр",
  icon = false,
}: {
  src: string;
  title: string;
  label?: string;
  icon?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(1440);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        ref={trigger}
        variant="tertiary"
        size={icon ? "icon" : "sm"}
        aria-label={`${label}: ${title}`}
        onClick={() => setOpen(true)}
      >
        <Eye size={16} aria-hidden="true" />
        {!icon && label}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={title}
        returnFocusRef={trigger}
        actions={<DeviceSwitch width={width} onChange={setWidth} />}
      >
        <ResponsivePreview width={width} height={1000}>
          <iframe src={src} title={title} />
        </ResponsivePreview>
      </Modal>
    </>
  );
}
