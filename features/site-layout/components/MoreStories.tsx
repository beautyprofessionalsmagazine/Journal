"use client";
import { useRef, useState, useTransition } from "react";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
import { Button } from "@/shared/components/ui";
import type { Article } from "@/features/articles/types/article";
import { loadMoreStories } from "../server/more-stories";
import { Story } from "./Story";

export function MoreStories({ excludedIds }: { excludedIds: string[] }) {
  const [articles, setArticles] = useState<Article[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const guard = useRef(false);
  return <section className="more-stories landing-section-inner" aria-label="More stories">
    {articles.length > 0 && <div className="home-stories stories-grid">{articles.map((article) => <Story key={article.id} article={article} />)}</div>}
    <div className="more-stories-action">
      <Button className="load-divider" variant="text" isLoading={pending} loadingLabel="Loading stories" disabled={!hasMore} onClick={() => {
        if (guard.current) return;
        guard.current = true;
        setError("");
        start(async () => {
          try {
            const result = await loadMoreStories([...new Set([...excludedIds, ...articles.map((article) => article.id)])]);
            if ("error" in result) { setError(result.error || "Stories could not be loaded. Please try again."); return; }
            setArticles((previous) => [...previous, ...result.articles]);
            setHasMore(result.hasMore);
          } catch { setError("Stories could not be loaded. Please try again."); }
          finally { guard.current = false; }
        });
      }}>{error ? "Try loading again" : hasMore ? "Load more" : "All stories loaded"}<span className="load-symbol"><EditorialIcon name="down" /></span></Button>
      <span className="sr-only" role="status">{!pending && articles.length ? `${articles.length} additional stories loaded.` : ""}</span>
      {error && <p role="alert">{error}</p>}
    </div>
  </section>;
}
