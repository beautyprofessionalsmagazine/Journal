"use client";
import { useEffect, useRef, useState } from "react";
import { Button, Modal, DeviceSwitch } from "@/shared/components/ui";
import { HoverPreview } from "@/shared/components/ui/HoverPreview";
import { ResponsivePreview } from "@/shared/components/ui/ResponsivePreview";
import { LayoutThumbnail } from "./LayoutChoices";
import {
  sectionName,
  type SitePageLayout,
  type SectionConfig,
} from "../lib/registry";
function SectionFrame({
  layout,
  section,
  width,
  compact = false,
}: {
  layout: SitePageLayout;
  section: SectionConfig;
  width: number;
  compact?: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const send = () =>
    frame.current?.contentWindow?.postMessage(
      {
        type: "journal-layout-update",
        layout,
        selected: section.id,
        scrollTo: section.id,
        editing: false,
      },
      location.origin,
    );
  useEffect(() => {
    const ready = (event: MessageEvent) => {
      if (
        event.origin === location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data?.type === "journal-layout-ready"
      )
        send();
    };
    window.addEventListener("message", ready);
    return () => window.removeEventListener("message", ready);
  });
  return (
    <ResponsivePreview width={width} height={compact ? 900 : 1100}>
      <iframe
        ref={frame}
        style={{ width, height: compact ? 900 : 1100, border: 0 }}
        onLoad={send}
        tabIndex={compact ? -1 : 0}
        title={`Предпросмотр раздела: ${sectionName(section)}`}
        src={`/admin/site-layout/preview?page=${encodeURIComponent(layout.pageKey)}`}
      />
    </ResponsivePreview>
  );
}
export function LayoutSectionPreview({
  layout,
  section,
}: {
  layout: SitePageLayout;
  section: SectionConfig;
}) {
  const [open, setOpen] = useState(false);
  const [width, setWidth] = useState(1440);
  const trigger = useRef<HTMLButtonElement>(null);
  // Temporarily reveal a hidden section for inspection, without modifying the draft.
  const previewLayout = {
    ...layout,
    sections: layout.sections.map((s) =>
      s.id === section.id ? { ...s, enabled: true } : s,
    ),
  };
  return (
    <>
      <HoverPreview
        label={`Макет: ${sectionName(section)}`}
        preview={
          <div className="layout-hint-preview">
            <strong>{sectionName(section)}</strong>
            <SectionFrame
              layout={previewLayout}
              section={section}
              width={1200}
              compact
            />
          </div>
        }
      >
        <Button
          ref={trigger}
          className="composer-thumbnail-trigger"
          variant="ghost"
          size="icon"
          aria-label={`Предпросмотр раздела: ${sectionName(section)}`}
          onClick={() => setOpen(true)}
        >
          <LayoutThumbnail
            section={section}
            variant={section.variant}
            surface={section.appearance.surface}
          />
        </Button>
      </HoverPreview>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={sectionName(section)}
        returnFocusRef={trigger}
        actions={<DeviceSwitch width={width} onChange={setWidth} />}
      >
        <SectionFrame layout={previewLayout} section={section} width={width} />
      </Modal>
    </>
  );
}
