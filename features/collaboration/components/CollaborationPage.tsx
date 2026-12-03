import { ButtonLink } from "@/shared/components/ui";
import { PublicInfoPage } from "@/shared/components/public";
import { SITE } from "@/shared/seo/site";

export function CollaborationPage() {
  return (
    <PublicInfoPage
      description="Contact the magazine about editorial contributions, professional expertise, visual projects and advertising."
      title="Collaboration"
    >
      <div className="availability-notice">
        <h2>Start a conversation</h2>
        <p>
          Tell us about your work and the opportunity you have in mind. The
          magazine can confirm available formats and next steps.
        </p>
        <ButtonLink variant="primary" href={`mailto:${SITE.contactEmail}`}>
          {SITE.contactEmail}
        </ButtonLink>
      </div>
    </PublicInfoPage>
  );
}
