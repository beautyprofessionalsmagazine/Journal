import Image from "next/image";

const covers = {
  september: {
    src: "/images/velvet/issue-preview-september-2026.jpg",
    alt: "Beauty Professionals magazine, September 2026 cover",
  },
  novemberDecember: {
    src: "/images/velvet/issue-preview-november-december-2026.jpg",
    alt: "Beauty Professionals magazine, November–December 2026 cover",
  },
};

/** Static, supplied cover placeholders, independent of published edition data. */
export function IssuePreview({ cover = "september" }: { cover?: keyof typeof covers }) {
  return <figure className="issue-design-preview">
    <div className="issue-design-cover">
      <Image src={covers[cover].src} alt={covers[cover].alt} width={2481} height={3508} sizes="(max-width:700px) 22vw, 15vw" quality={90} />
    </div>
    <figcaption>Issue preview</figcaption>
  </figure>;
}
