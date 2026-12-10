import Image from "next/image";

/** A clearly labelled design preview, never a fabricated published edition. */
export function IssuePreview({ artwork = "perspective" }: { artwork?: "perspective" | "portrait" }) {
  return <figure className="issue-design-preview">
    <div className="issue-design-cover">
      <Image src="/images/velvet/wordmark-long.webp" alt="Velvet" width={1935} height={464} sizes="(max-width:700px) 80vw, 500px" quality={90} />
      <Image src={`/images/velvet/${artwork}.webp`} alt="" width={600} height={600} sizes="(max-width:700px) 80vw, 500px" quality={90} />
      <span>The Spark of Life</span>
    </div>
    <figcaption>Issue preview</figcaption>
  </figure>;
}
