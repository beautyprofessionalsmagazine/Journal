import Image from "next/image";
import { sponsors } from "@/features/sponsors/data/sponsors";

export function SponsorsStrip() {
  return (
    <div className="partner-grid">
      {sponsors.map((sponsor) => (
        <details className="partner" key={sponsor.id}>
          <summary>
            <span className="partner-logo" data-sponsor={sponsor.id}>
              <Image
                src={sponsor.logo}
                alt=""
                fill
                sizes="220px"
                style={{ objectFit: "contain" }}
              />
            </span>
            <span>{sponsor.name}</span>
            <span className="partner-details-label">About this partner</span>
          </summary>
          <div>
            {sponsor.description.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
