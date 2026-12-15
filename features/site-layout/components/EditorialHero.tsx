import Image from "next/image";
import { TextLink } from "@/shared/components/ui";
import type { SectionConfig } from "../lib/registry";

const heroAlt = "Two sculptural women nurture an olive sprout among monumental Velvet arches.";

/** Brand illustration is independent of documentary article cover crops. */
export function EditorialHero({ copy, variant }: { variant: string; copy: SectionConfig["copy"] }) {
  const cinematic = variant === "compact";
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
        {cinematic ? (
          <div className="hero-backdrop">
            <picture>
              {/* Both crops preserve the full height and center of the camera scene. */}
              <source
                media="(max-aspect-ratio: 3/4)"
                sizes="80svh"
                srcSet="/images/velvet/hero-portrait-512.webp 512w, /images/velvet/hero-portrait-752.webp 752w"
              />
              <img
                className="velvet-hero-image"
                alt={heroAlt}
                fetchPriority="high"
                sizes="max(100vw, 177.6833svh)"
                srcSet="/images/velvet/hero-no-plant-960.webp 960w, /images/velvet/hero-no-plant-1280.webp 1280w, /images/velvet/hero-no-plant.webp 1672w"
                src="/images/velvet/hero-no-plant.webp"
              />
            </picture>
          </div>
        ) : (
          <Image
            src="/images/velvet/hero.webp"
            alt={heroAlt}
            fill
            sizes={variant === "poster" ? "178px" : "(max-width: 760px) max(100vw, 534px), max(50vw, 1156px)"}
            quality={90}
            fetchPriority="high"
            className="velvet-hero-image"
          />
        )}
        {cinematic && <div className="hero-art-coordinates" aria-hidden="true">
          <Image src="/images/velvet/folded-silk.svg" alt="" width={296} height={213} className="folded-silk" unoptimized />
        </div>}
      </div>
    </div>
  );
}
