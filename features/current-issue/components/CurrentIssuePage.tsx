import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import {
  PdfCover,
  PdfReaderLaunch,
} from "@/features/lookbook/components/PdfViewer";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import { getFeaturedArticle } from "@/features/articles/server/article-queries";
import { ArticleCard } from "@/features/articles/components/ArticleCard";
import { PublicInfoPage } from "@/shared/components/public";
import { ButtonLink } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";
export async function CurrentIssuePage() {
  const { lookbooks } = await getLookbookArchive();
  const issue = lookbooks[0];
  if (!issue) {
    const article = await getFeaturedArticle();
    return (
      <PublicInfoPage
        title="Featured story"
        description="A digital edition is not currently available. Read a feature from the magazine."
      >
        {article ? (
          <ArticleCard article={article} variant="primary" />
        ) : (
          <p>New stories will appear here when published.</p>
        )}
      </PublicInfoPage>
    );
  }
  const label = getLookbookIssueLabel(issue);
  return (
    <PublicInfoPage
      title="The current edition"
      description={`${label} · Beauty Professionals Magazine`}
    >
      <div className="current-edition">
        <div>
          <PdfCover
            locale="en"
            eager
            coverUrl={issue.coverUrl}
            src={issue.fileUrl}
            fileSize={issue.fileSize}
            title={label}
          />
        </div>
        <div>
          <p className="editorial-kicker">Published edition</p>
          <h2 className="section-title mt-4">{label}</h2>
          <p className="my-6">
            Read the complete edition in the magazine’s PDF reader, or download
            the original file. The contents and page order are preserved in the
            published PDF.
          </p>
          <p className="mb-6">ISSN {SITE.issn} · Online</p>
          <PdfReaderLaunch coverUrl={issue.coverUrl}
            locale="en"
            src={issue.fileUrl}
            fileName={issue.fileName}
            fileSize={issue.fileSize}
            title={label}
          >
            Read the issue
          </PdfReaderLaunch>
          <a
            className="editorial-text-link ml-4"
            href={issue.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Download PDF ↗
          </a>
          <div className="mt-8">
            <ButtonLink href="/lookbook" variant="secondary">
              All editions
            </ButtonLink>
          </div>
        </div>
      </div>
    </PublicInfoPage>
  );
}
