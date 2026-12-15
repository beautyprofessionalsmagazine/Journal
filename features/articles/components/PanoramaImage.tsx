import Image from "next/image";
import {
  hasSavedCrop,
  normalizeCoverImageData,
  type CoverImageData,
  type WideCover,
} from "../lib/cover-image-settings";
import { ArticleCoverImage } from "./ArticleCoverImage";

/** Keep the legacy article fallback identical in the chooser and on the homepage. */
export function PanoramaImage({
  article,
  wideCover,
  sizes,
}: {
  article: {
    coverImage: CoverImageData | null;
    title: string;
    category: string;
  };
  wideCover?: WideCover;
  sizes: string;
}) {
  if (wideCover)
    return (
      <Image
        src={wideCover.url}
        alt={wideCover.alt}
        fill
        sizes={sizes}
        className="object-cover"
      />
    );

  const cover = normalizeCoverImageData(article.coverImage);
  const alt = cover?.alt || article.title;
  if (cover && !hasSavedCrop(cover.settings.crops.homepageFeature))
    return (
      <Image
        src={cover.src}
        alt={alt}
        fill
        sizes={sizes}
        className="object-cover object-[center_35%]"
      />
    );

  return (
    <ArticleCoverImage
      coverImage={cover}
      alt={alt}
      placement="homepageFeature"
      sizes={sizes}
      fallback={
        <div className="editorial-image-fallback">
          {article.category}
          <span>Image unavailable</span>
        </div>
      }
    />
  );
}
