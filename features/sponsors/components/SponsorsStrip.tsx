"use client";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import { sponsors } from "@/features/sponsors/data/sponsors";
import { Button, Modal, TextLink } from "@/shared/components/ui";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";

/** A gallery face with a fixed, progressively disclosed information layer. */
export function SponsorsStrip() {
  const [selected, setSelected] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const id = useId();
  const openerRef = useRef<HTMLElement>(null);
  const partner = sponsors.find((item) => item.id === expanded);
  return (
    <div className="partner-gallery">
      <div className="partner-gallery-logos">
        {sponsors.map((sponsor) => {
          const active = selected === sponsor.id || hovered === sponsor.id;
          return (
            <article
              key={sponsor.id}
              className="partner-card"
              data-expanded={active}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") setHovered(sponsor.id);
              }}
              onPointerLeave={() => setHovered(null)}
            >
              <div className="partner-face">
                <button
                  type="button"
                  className="partner-choice"
                  aria-label={`Read about ${sponsor.name}`}
                  onClick={(event) => { openerRef.current = event.currentTarget; setExpanded(sponsor.id); }}
                >
                  <span className="partner-logo" data-sponsor={sponsor.id}>
                    <Image
                      src={sponsor.logo}
                      alt={sponsor.name}
                      fill
                      sizes="(min-width:768px) 260px, 220px"
                    />
                  </span>
                </button>
                <div
                  id={`${id}-${sponsor.id}`}
                  className="partner-card-description"
                  inert={!active}
                  aria-hidden={!active}
                >
                  <p>{sponsor.description[0]}</p>
                  <Button
                    variant="text"
                    onClick={(event) => { openerRef.current = event.currentTarget; setExpanded(sponsor.id); }}
                    aria-label={`Read more about ${sponsor.name}`}
                  >
                    Read more <EditorialIcon name="book" size={18} />
                  </Button>
                </div>
              </div>
              <div className="partner-caption">
                <h3>{sponsor.name}</h3>
                <Button
                  size="icon"
                  variant="tertiary"
                  aria-label={`About ${sponsor.name}`}
                  aria-expanded={active}
                  aria-controls={`${id}-${sponsor.id}`}
                  onClick={() =>
                    setSelected(selected === sponsor.id ? null : sponsor.id)
                  }
                >
                  <EditorialIcon name="info" size={22} />
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      <div className="partner-gallery-footer">
        <TextLink href="/contacts">
          <EditorialIcon name="people" size={20} /> Partner with the magazine
        </TextLink>
      </div>
      <Modal
        open={!!partner}
        returnFocusRef={openerRef}
        onClose={() => setExpanded(null)}
        title={partner?.name || "Partner information"}
        closeLabel="Close partner information"
        className="partner-modal"
      >
        <div className="partner-full-description">
          {partner?.description.map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      </Modal>
    </div>
  );
}
