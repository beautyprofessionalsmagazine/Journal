import Image from "next/image";
import { sponsors } from "@/features/sponsors/data/sponsors";
import { TextLink } from "@/shared/components/ui";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
export function SponsorsStrip() {
  return (
    <div className="partner-gallery">
      <div className="partner-gallery-logos partner-direct-links">
        {sponsors.map((sponsor) => (
          <a
            key={sponsor.id}
            href={sponsor.website}
            className="partner-card partner-website"
            aria-label={`Visit ${sponsor.name}`}
          >
            <div className="partner-face">
              <span className="partner-logo" data-sponsor={sponsor.id}>
                <Image
                  src={sponsor.logo}
                  alt=""
                  fill
                  sizes="(min-width:768px) 350px, 260px"
                />
              </span>
              <div className="partner-full-copy">
                {sponsor.description.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </div>
            <div className="partner-caption">
              <h3>{sponsor.name}</h3>
              <EditorialIcon name="link" size={20} />
            </div>
          </a>
        ))}
      </div>
      <div className="partner-gallery-footer">
        <TextLink href="/contacts">
          <EditorialIcon name="people" size={20} />
          Partner with the magazine
        </TextLink>
      </div>
    </div>
  );
}
