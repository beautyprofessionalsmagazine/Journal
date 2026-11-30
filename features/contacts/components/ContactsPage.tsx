import { PublicInfoPage } from "@/shared/components/public";
import { SITE } from "@/shared/seo/site";
export function ContactsPage() {
  return <PublicInfoPage title="Contact the magazine" description="Editorial questions, advertising inquiries and assistance with the publication."><div className="contact-spread"><h2>Let’s talk.</h2><div><p>For editorial, advertising and general assistance:</p><a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a><p>Include the article title or the subject of your inquiry so the team can help.</p></div></div></PublicInfoPage>;
}
