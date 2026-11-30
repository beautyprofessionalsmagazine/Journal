"use client";
import { useState } from "react";
import { Button } from "@/shared/components/ui";
export function ArticleShare({ title }: { title: string }) {
  const [status, setStatus] = useState("");
  return (
    <div className="article-share">
      <Button
        variant="secondary"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(window.location.href);
            setStatus("Link copied.");
          } catch {
            setStatus(
              "Copy is unavailable. You can copy the address from your browser.",
            );
          }
        }}
      >
        Copy link
      </Button>
      <Button
        variant="text"
        onClick={async () => {
          if (!navigator.share) {
            setStatus("Use Copy link to share this story.");
            return;
          }
          try {
            await navigator.share({ title, url: window.location.href });
            setStatus("Share dialog opened.");
          } catch (e) {
            if (!(e instanceof Error && e.name === "AbortError"))
              setStatus("Sharing is unavailable. Use Copy link.");
          }
        }}
      >
        Share story
      </Button>
      <p role="status">{status}</p>
    </div>
  );
}
