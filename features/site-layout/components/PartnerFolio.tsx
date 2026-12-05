"use client";
import { useState } from "react";
import Image from "next/image";
import { sponsors } from "@/features/sponsors/data/sponsors";
import { TextLink } from "@/shared/components/ui";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";

// Approved card excerpts from BeautyPro_Partners_Final_01_03.html.
const excerpts: Record<string, [string, string]> = {
  ibpa: ["Professional association", "Advancing professional standards, ethics and recognition for beauty professionals around the world."],
  "andreeva-consulting": ["Licensing & visas", "Helping beauty professionals establish and grow their U.S. careers through licensing and visa support."],
  "nepop-radio": ["Independent media", "Unfiltered conversations and perspectives for immigrant professionals rebuilding their careers."],
};
export function PartnerFolio() {
  const [dismissed, setDismissed] = useState<string | null>(null);
  return <div className="partner-folio">
    <div className="folio-grid">
      {sponsors.map((partner) => {
        const [role, description] = excerpts[partner.id] || ["Partner", partner.description[0]];
        return <a key={partner.id} className="folio-partner" data-partner={partner.id} data-dismissed={dismissed === partner.id}
          href={partner.website} target="_blank" rel="noopener noreferrer"
          aria-label={`Visit ${partner.name} (opens in a new tab)`}
          onPointerLeave={() => setDismissed(null)} onBlur={() => setDismissed(null)}
          onKeyDown={(event) => { if (event.key === "Escape") { setDismissed(partner.id); event.stopPropagation(); } }}>
          <div className="folio-face">
            <div className="folio-logo"><Image src={partner.logo} alt="" width={280} height={120} /></div>
            <div className="folio-reveal"><span>{role}</span><p>{description}</p></div>
          </div>
          <div className="folio-caption"><div><strong>{partner.name}</strong><small>{new URL(partner.website).hostname.replace(/^www\./, "")}</small></div><EditorialIcon name="link" size={20} /></div>
        </a>;
      })}
    </div>
    <div className="folio-footer"><TextLink href="/contacts">Partner with the magazine <EditorialIcon name="link" size={18} /></TextLink></div>
  </div>;
}
