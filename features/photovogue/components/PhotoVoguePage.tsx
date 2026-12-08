import { PublicInfoPage } from "@/shared/components/public";

export function PhotoVoguePage() {
  return (
    <PublicInfoPage
      description="A visual project page for future image-led editorials, portfolios, and beauty community submissions."
      title="Photo projects"
    >
      <div className="border-y border-black/15 py-12">
        <p className="[font-family:var(--font-editorial-sans)] text-sm leading-6 text-[var(--text-muted)]">
          No photo projects have been published yet.
        </p>
      </div>
    </PublicInfoPage>
  );
}
