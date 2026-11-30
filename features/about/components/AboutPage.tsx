import Link from "next/link";
import { PublicInfoPage } from "@/shared/components/public";
import { SITE } from "@/shared/seo/site";
export function AboutPage() {
  return <PublicInfoPage title="For the people behind beauty." description={SITE.description}><div className="about-spread"><div><h2 className="section-title">Practice. People. Perspective.</h2><p className="mt-5">Beauty Professionals Magazine brings together professional interviews, industry insight, beauty, style and culture. Discover the work and experiences of the people contributing to the industry.</p><Link className="editorial-text-link" href="/articles">Explore our stories ↗</Link></div><dl><div><dt>Online publication</dt><dd>ISSN {SITE.issn}</dd></div><div><dt>Contributors</dt><dd>Each story carries its author’s credit.</dd></div><div><dt>Editorial inquiries and corrections</dt><dd><a className="break-all text-base underline" href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a></dd></div><div><dt>Print editions</dt><dd><Link href="/lookbook">Browse available editions ↗</Link></dd></div></dl></div></PublicInfoPage>;
}
