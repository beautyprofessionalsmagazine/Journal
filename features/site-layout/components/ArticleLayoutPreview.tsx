"use client";
import { createContext, useContext } from "react";
import { ArticleBody } from "@/features/articles/components/ArticleBody";
import { AdUnit } from "@/features/advertising/components/AdUnit";
import type { TiptapDocument } from "@/features/articles/types/article";
import type { AdSelection } from "@/features/advertising/lib/model";

export const PreviewAds = createContext<AdSelection[]>([]);
export function ArticleLayoutPreview({
  content,
}: {
  content: TiptapDocument | null;
}) {
  const ads = useContext(PreviewAds);
  return (
    <>
      <ArticleBody content={content} ads={ads} preview />
      {ads
        .filter((a) => a.slot === "article:footer")
        .map((ad) => (
          <AdUnit key={ad.slot} ad={ad} preview />
        ))}
    </>
  );
}
