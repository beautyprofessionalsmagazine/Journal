import Image from "next/image";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { EditorialTitle } from "@/shared/components/public/EditorialTitle";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
import { SITE } from "@/shared/seo/site";
import type { SectionConfig } from "../lib/registry";

/** Publication artwork is full bleed; documentary story crops remain untouched. */
export function EditorialHero({
  copy,
  issueHref,
  issueLabel,
}: {
  copy: SectionConfig["copy"];
  issueHref: string;
  issueLabel?: string;
}) {
  return (
    <div className="publication-opening quiet-opening">
      <div className="opening-art">
        <picture>
          <source
            media="(max-width: 760px)"
            srcSet="/images/editorial/craft.webp"
          />
          <Image
            src="/images/editorial/fashion.webp"
            alt="Sculptural figures and architectural forms in plum, rose and nude: an illustration of individual perspectives connected through beauty."
            fill
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            unoptimized
            className="opening-full-image"
          />
        </picture>
      </div>
      <div className="opening-shade" aria-hidden="true" />
      <div className="opening-content">
        <div className="opening-topline">
          <p>{SITE.name}</p>
          <span>Stories · Interviews · Ideas</span>
        </div>
        <div className="opening-bottom">
          <EditorialTitle as="h1">
            {copy.title || "The stories behind beauty."}
          </EditorialTitle>
          <p className="opening-deck">
            {copy.description ||
              "The people, craft and ideas shaping beauty. Individual stories, connected through every issue."}
          </p>
          <div className="opening-actions">
            <ButtonLink
              href={copy.ctaHref || issueHref}
              variant="primaryInverse"
            >
              <EditorialIcon name="book" />
              {copy.ctaLabel ||
                (issueLabel ? "Read the issue" : "Explore the stories")}
            </ButtonLink>
            <TextLink href="/about" className="bpm-on-dark">
              About the magazine
            </TextLink>
          </div>
          <div className="opening-folio">
            <span>
              {issueLabel || "Independent voices. Shared experience."}
            </span>
            <span>ISSN {SITE.issn} · Online</span>
          </div>
        </div>
      </div>
    </div>
  );
}
