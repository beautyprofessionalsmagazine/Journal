import { ButtonLink, TextLink } from "@/shared/components/ui";
import { PublicInfoPage } from "@/shared/components/public";
import { SITE } from "@/shared/seo/site";
export const metadata = {
  title: "Advertise",
  description:
    "Advertising formats, creative requirements and campaign inquiries.",
};
export default function AdvertisePage() {
  return (
    <PublicInfoPage
      title="Advertise with the magazine"
      description="Four considered placements for beauty businesses. Send a brief to discuss availability and suitability."
    >
      <div className="grid gap-8 md:grid-cols-2">
        {[
          [
            "Top promotion",
            "A compact banner above the masthead that scrolls away. Desktop 728 × 90 or 970 × 90; mobile 320 × 50 or 320 × 100. An optional countdown requires a real expiry date.",
          ],
          [
            "Between sections",
            "Artwork at an editorial break on the homepage. Desktop 970 × 250; a separate mobile 300 × 250 creative keeps lettering readable.",
          ],
          [
            "In an article",
            "A 300 × 250 creative between complete reading blocks in eligible articles. Placement depends on article length and subject.",
          ],
          [
            "Video",
            "A 16:9 player with a poster and a separate destination link. Playback begins only when the reader chooses it. Supply synchronized WebVTT captions for meaningful audio.",
          ],
        ].map(([name, description]) => (
          <section
            className="border-t border-[var(--border-subtle)] pt-5"
            key={name}
          >
            <h2 className="text-2xl">{name}</h2>
            <p className="mt-3 leading-7">{description}</p>
          </section>
        ))}
      </div>
      <section className="mt-10 max-w-[70ch] space-y-4">
        <h2 className="text-2xl">Prepare your creative</h2>
        <p>
          Supply JPG, PNG, WebP or AVIF artwork, animated GIF, or MP4 with H.264
          video. Direct assets are limited to 4 MB; video is limited to 30
          seconds. Include readable mobile artwork, alternative text, your
          destination URL, requested dates and target coverage. Animated artwork
          needs a static fallback and must not flash.
        </p>
        <p>
          At most two advertising units appear on a page, including event and
          house promotions. Paid placements are labeled Advertisement. We do not
          offer overlays, automatic sound or guaranteed audience figures.
        </p>
        <ButtonLink
          variant="primary"
          href={`mailto:${SITE.contactEmail}?subject=${encodeURIComponent("Advertising inquiry")}&body=${encodeURIComponent("Company:\nPreferred format:\nDestination URL:\nProposed dates (UTC):\nTarget coverage:\nCreative assets:\n")}`}
        >
          Send an advertising inquiry
        </ButtonLink>
        <p>
          For editorial submissions and publication questions,{" "}
          <TextLink href="/contacts">
            contact the editorial team
          </TextLink>
          .
        </p>
      </section>
    </PublicInfoPage>
  );
}
