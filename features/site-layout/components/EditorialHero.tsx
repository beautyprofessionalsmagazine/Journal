import Image from "next/image";
import { TextLink } from "@/shared/components/ui";
import type { SectionConfig } from "../lib/registry";

/** Brand illustration is independent of documentary article cover crops. */
export function EditorialHero({ copy, cinematic }: { cinematic: boolean; copy: SectionConfig["copy"] }) {
  const title = copy.title || "Let’s grow the beauty together";
  const grow = title.match(/\bgrow\b/i);
  const index = grow?.index ?? -1;
  return (
    <div className="velvet-opening">
      <div className="velvet-opening-copy">
        <p className="editorial-kicker">
          {copy.eyebrow || "The Spark of Life"}
        </p>
        <h1>
          {title === "Let’s grow the beauty together" ? (
            <>
              Let’s <span>grow</span>
              <br /> the beauty together
            </>
          ) : index >= 0 ? (
            <>
              {title.slice(0, index)}
              <span>{grow![0]}</span>
              {title.slice(index + grow![0].length)}
            </>
          ) : (
            title
          )}
        </h1>
        <p className="velvet-opening-deck">{copy.description}</p>
        <TextLink href={copy.ctaHref || "/articles"}>
          {copy.ctaLabel || "Explore the stories"}
        </TextLink>
      </div>
      <div className="velvet-opening-art">
        <Image
          src={cinematic ? "/images/velvet/hero-no-plant.webp" : "/images/velvet/hero.webp"}
          alt="Two sculptural women nurture an olive sprout among monumental Velvet arches."
          fill
          sizes={cinematic ? "(max-aspect-ratio: 1672/941) 178vh, 100vw" : "100vw"}
          quality={90}
          priority
          className="velvet-hero-image"
        />
        {cinematic && <div className="hero-art-coordinates" aria-hidden="true">
          <Image src="/images/velvet/folded-silk.svg" alt="" width={296} height={213} className="folded-silk" unoptimized />
        </div>}
      </div>
    </div>
  );
}
