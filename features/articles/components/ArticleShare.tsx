"use client";
import { useState } from "react";
import { EditorialIcon } from "@/shared/components/public/EditorialIcon";
import { Button } from "@/shared/components/ui";
export function ArticleShare({
  title,
  disabled = false,
}: {
  title: string;
  disabled?: boolean;
}) {
  const [status, setStatus] = useState("");
  return (
    <div className="article-share" aria-label="Article actions">
      <Button
        variant="secondary"
        size="icon"
        title="Copy link"
        aria-label="Copy link"
        disabled={disabled}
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
        {status === "Link copied." ? (
          <EditorialIcon name="check" size={20} />
        ) : (
          <EditorialIcon name="link" size={20} />
        )}
      </Button>
      <Button
        variant="secondary"
        size="icon"
        title="Share story"
        aria-label="Share story"
        disabled={disabled}
        onClick={async () => {
          if (!navigator.share) {
            setStatus("Use Copy link to share this story.");
            return;
          }
          try {
            await navigator.share({ title, url: window.location.href });
          } catch (e) {
            if (!(e instanceof Error && e.name === "AbortError"))
              setStatus("Sharing is unavailable. Use Copy link.");
          }
        }}
      >
        <EditorialIcon name="share" size={20} />
      </Button>
      <Button
        variant="secondary"
        size="icon"
        title="Print article"
        aria-label="Print article"
        disabled={disabled}
        onClick={() => window.print()}
      >
        <EditorialIcon name="print" size={20} />
      </Button>
      <p role="status">{status}</p>
    </div>
  );
}
