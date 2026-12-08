import { SITE } from "@/shared/seo/site";
export function UnavailableDocuments() {
  return (
    <div className="availability-notice">
      <h2>Documents not yet available</h2>
      <p>
        These documents aren’t available yet. For additional assistance, contact{" "}
        <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>.
      </p>
    </div>
  );
}
