import { AdUnit } from "@/features/advertising/components/AdUnit";
import { articleAdBoundaries } from "@/features/advertising/lib/article-slots";
import type { AdSelection } from "@/features/advertising/lib/model";
import { articleOutline } from "../lib/article-outline";
import { isSafeArticleLink } from "../lib/article-links";
import Image from "next/image";
import { Fragment, type CSSProperties, type ReactNode } from "react";

import {
  getHeadingLevel,
  getHeadingTag,
  getHeadingTagOverrides,
  type HeadingTag,
} from "@/features/articles/lib/article-headings";
import {
  normalizeArticleImageAlign,
  type ArticleImageAlign,
  type TiptapDocument,
  type TiptapMark,
  type TiptapNode,
} from "@/features/articles/types/article";

// The article column is capped at 54rem, so an inline image never needs to be
// served wider than that (plus the device-pixel candidates Next picks from).
const ARTICLE_IMAGE_SIZES = "(min-width: 56rem) 54rem, 100vw";

const imageAlignClassNames: Record<ArticleImageAlign, string> = {
  center: "mx-auto",
  left: "mr-auto",
  right: "ml-auto",
};

type ArticleBodyProps = {
  content?: TiptapDocument | null;
  ads?: AdSelection[];
  preview?:boolean;
};

export function ArticleBody({ content, ads = [], preview=false }: ArticleBodyProps) {
  if (content?.type !== "doc") {
    return (
      <div className="mx-auto max-w-[68ch] border-y border-black/15 py-10 text-sm leading-7 text-black/58">
        This article body is not available.
      </div>
    );
  }

  // Sections that open with a level-3 heading still need a valid outline
  // (h1 -> h2 -> h3); see getHeadingTagOverrides.
  const headingTags = getHeadingTagOverrides(content.content);

  const boundaries = articleAdBoundaries(content);
  const outline = articleOutline(content);
  return (
    <div className="article-prose mx-auto flex max-w-[68ch] min-w-0 flex-col gap-5 [overflow-wrap:anywhere]">
      {outline.length > 0 && (
        <details className="article-toc">
          <summary>In this article</summary>
          <nav aria-label="Article sections">
            <ol>
              {outline.map((h) => (
                <li key={h.id}>
                  <a href={`#${h.id}`}>{h.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        </details>
      )}
      {content.content.map((node, index) => (
        <Fragment key={index}>
          {renderTiptapNode(node, `node-${index}`, headingTags.get(index))}
          {boundaries.includes(index) &&
            ads
              .filter(
                (ad) => ad.slot === `article:${boundaries.indexOf(index) + 1}`,
              )
              .map((ad) => <AdUnit key={ad.slot} ad={ad} preview={preview} />)}
        </Fragment>
      ))}
    </div>
  );
}

function renderTiptapNode(
  node: TiptapNode,
  key: string,
  headingTag?: HeadingTag,
): ReactNode {
  const content = renderInlineContent(node.content);
  const style = getTextAlignStyle(node);

  switch (node.type) {
    case "paragraph":
      return (
        <p
          className="[font-family:var(--font-editorial-body-serif)] text-[clamp(1.0625rem,1.5vw,1.2rem)] leading-[1.78] text-black/82"
          key={key}
          style={style}
        >
          {content}
        </p>
      );
    case "heading": {
      const level = getHeadingLevel(node);
      const HeadingTag = headingTag ?? getHeadingTag(level);
      const headingClassName =
        level === 2
          ? "mt-7 pt-2 [font-family:var(--font-editorial-title)] text-[clamp(1.75rem,3vw,2.5rem)] font-bold leading-[0.98] tracking-[-0.035em] text-black"
          : "mt-[clamp(1rem,3vw,2rem)] [font-family:var(--font-editorial-title)] text-[clamp(1.5rem,2.4vw,2rem)] font-bold leading-[1.02] tracking-[-0.025em] text-black";

      return (
        <HeadingTag
          id={`article-${key}`}
          className={headingClassName}
          key={key}
          style={style}
        >
          {content}
        </HeadingTag>
      );
    }
    case "bulletList":
      return (
        <ul
          className="list-disc space-y-3 pl-6 [font-family:var(--font-editorial-body-serif)] text-[clamp(1.1rem,2vw,1.28rem)] leading-[1.7] text-black/82 marker:text-black"
          key={key}
        >
          {node.content?.map((childNode, index) =>
            renderTiptapNode(childNode, `${key}-bullet-${index}`),
          )}
        </ul>
      );
    case "orderedList":
      return (
        <ol
          className="list-decimal space-y-3 pl-6 [font-family:var(--font-editorial-body-serif)] text-[clamp(1.1rem,2vw,1.28rem)] leading-[1.7] text-black/82 marker:font-semibold marker:text-black"
          key={key}
        >
          {node.content?.map((childNode, index) =>
            renderTiptapNode(childNode, `${key}-ordered-${index}`),
          )}
        </ol>
      );
    case "listItem":
      return (
        <li className="pl-1" key={key}>
          <div className="flex flex-col gap-2 [&_p]:text-[inherit] [&_p]:leading-[inherit]">
            {node.content?.map((childNode, index) =>
              renderTiptapNode(childNode, `${key}-item-${index}`),
            )}
          </div>
        </li>
      );
    case "blockquote":
      return (
        <blockquote
          className="my-[clamp(1.5rem,4vw,3rem)] border-y border-black py-[clamp(2rem,5vw,4rem)] [font-family:var(--font-editorial-title)] text-[clamp(1.6rem,3vw,2.6rem)] font-bold leading-[1.02] tracking-[-0.035em] text-black [&_p]:text-[inherit] [&_p]:leading-[inherit]"
          key={key}
          style={style}
        >
          <div className="flex flex-col gap-4">
            {node.content?.map((childNode, index) =>
              renderTiptapNode(childNode, `${key}-quote-${index}`),
            )}
          </div>
        </blockquote>
      );
    case "adBreak":
      return null;
    case "horizontalRule":
      return <hr className="my-4 border-black/20" key={key} />;
    case "image":
      return (
        <figure
          key={key}
          data-align={normalizeArticleImageAlign(node.attrs?.align)}
          data-compact={node.attrs?.compact || undefined}
          data-wrap={
            node.attrs?.wrap === "left" || node.attrs?.wrap === "right"
              ? node.attrs.wrap
              : "none"
          }
        >
          {renderTiptapImage(node, `${key}-image`)}
          {node.attrs?.title ? (
            <figcaption>{node.attrs.title}</figcaption>
          ) : null}
        </figure>
      );
    case "text":
      return (
        <Fragment key={key}>
          {applyMarks(node.text ?? "", node.marks, key)}
        </Fragment>
      );
    default:
      return node.content?.length ? (
        <Fragment key={key}>
          {node.content.map((childNode, index) =>
            renderTiptapNode(childNode, `${key}-child-${index}`),
          )}
        </Fragment>
      ) : null;
  }
}

/*
 * Inline body images. Width is fluid up to the article column and height is
 * always derived, so the image stays responsive and never overflows. The
 * intrinsic dimensions recorded at upload time reserve the right amount of
 * space up front, which keeps the page from shifting as images load; nodes
 * saved without them fall back to a plain image element.
 */
function renderTiptapImage(node: TiptapNode, key: string) {
  const src = node.attrs?.src;

  if (!src) {
    return null;
  }

  const alt = node.attrs?.alt ?? "";
  const title = node.attrs?.title ?? undefined;
  const width = node.attrs?.width;
  const height = node.attrs?.height;
  const className = `block h-auto w-full my-[clamp(0.5rem,1.5vw,1rem)] ${
    imageAlignClassNames[normalizeArticleImageAlign(node.attrs?.align)]
  }`;

  if (!width || !height) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- no known dimensions
      <img
        alt={alt}
        className={className}
        key={key}
        loading="lazy"
        src={src}
        title={title}
      />
    );
  }

  return (
    <Image
      alt={alt}
      className={className}
      height={height}
      key={key}
      sizes={ARTICLE_IMAGE_SIZES}
      src={src}
      // Never upscale past what was actually uploaded.
      style={{ maxWidth: `${width}px` }}
      title={title}
      width={width}
    />
  );
}

function renderInlineContent(nodes: TiptapNode[] | undefined) {
  if (!nodes?.length) {
    return null;
  }

  return nodes.map((node, index) => {
    if (node.type === "text") {
      return (
        <Fragment key={`inline-${index}`}>
          {applyMarks(node.text ?? "", node.marks, `mark-${index}`)}
        </Fragment>
      );
    }

    if (node.type === "hardBreak") {
      return <br key={`break-${index}`} />;
    }

    return renderTiptapNode(node, `inline-node-${index}`);
  });
}

function applyMarks(
  text: string,
  marks: TiptapMark[] | undefined,
  key: string,
) {
  return (marks ?? []).reduceRight<ReactNode>((children, mark, index) => {
    const markKey = `${key}-${mark.type}-${index}`;

    switch (mark.type) {
      case "bold":
        return <strong key={markKey}>{children}</strong>;
      case "italic":
        return <em key={markKey}>{children}</em>;
      case "underline":
        return <u key={markKey}>{children}</u>;
      case "strike":
        return <s key={markKey}>{children}</s>;
      case "link": {
        const href = mark.attrs?.href ?? "#";
        if (!isSafeArticleLink(href))
          return <Fragment key={markKey}>{children}</Fragment>;
        const isInternal = href.startsWith("/") || href.startsWith("#");
        return (
          <a
            className="bpm-link bpm-underline-fine inline-editorial-link"
            href={href}
            key={markKey}
            rel={
              isInternal
                ? undefined
                : (mark.attrs?.rel ?? "noopener noreferrer")
            }
            target={isInternal ? undefined : (mark.attrs?.target ?? "_blank")}
          >
            {children}
          </a>
        );
      }
      default:
        return <Fragment key={markKey}>{children}</Fragment>;
    }
  }, text);
}

function getTextAlignStyle(node: TiptapNode): CSSProperties | undefined {
  const textAlign = node.attrs?.textAlign;

  if (textAlign !== "left" && textAlign !== "center" && textAlign !== "right") {
    return undefined;
  }

  return {
    textAlign,
  };
}
