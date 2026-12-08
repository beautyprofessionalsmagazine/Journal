"use client";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
export function ArticleRow({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  const router = useRouter();
  return (
    <tr
      className="article-clickable-row"
      onClick={(e) => {
        if (
          (e.target as HTMLElement).closest(
            "a,button,input,label,summary,[data-row-control]",
          )
        )
          return;
        if (!window.getSelection()?.toString()) router.push(href);
      }}
    >
      {children}
    </tr>
  );
}
