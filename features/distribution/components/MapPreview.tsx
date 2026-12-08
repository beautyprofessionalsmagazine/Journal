"use client";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { Button, Modal } from "@/shared/components/ui";
import { DistributionMap } from "./DistributionMap";
import type { DistributionLocation } from "../types/distribution";
export function MapPreview({
  locations,
  focusId,
  icon = false,
}: {
  locations: DistributionLocation[];
  focusId?: string;
  icon?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant={icon ? "ghost" : "lavender"}
        size={icon ? "icon" : "sm"}
        aria-label={icon?"Предпросмотр карты":"Карта: предпросмотр"}
        title="Предпросмотр карты"
        onClick={() => setOpen(true)}
      >
        <MapPin size={16} />
        {!icon && "Карта"}
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Карта распространения"
      >
        <DistributionMap locale="ru" locations={locations} focusId={focusId} />
      </Modal>
    </>
  );
}
