import Image from "next/image";
import { AboutMotion } from "./AboutMotion";
import { IssuePreview } from "@/features/site-layout/components/IssuePreview";
import { ArticleCard } from "@/features/articles/components/ArticleCard";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";

export async function AboutPage() {
  const [articles, archive] = await Promise.all([
    listPublishedArticles(),
    getLookbookArchive(),
  ]);
  return (
    <main className="about-editorial">
      <AboutMotion>
      <section className="about-doorway page-opening">
        <Image src="/images/velvet/about-doorway.svg" alt="" fill unoptimized preload />
        <div><h1><Image src="/images/velvet/wordmark-long.webp" alt="Velvet — Beauty Professionals Magazine" width={1935} height={464} preload /></h1><p>The Spark of Life</p></div>
      </section>
      <section className="about-passage-panel">
        <Image src="/images/velvet/architecture.webp" alt="Velvet architecture and olive gardens beneath pale arches." width={1672} height={941} sizes="100vw" quality={90} />
        <div className="about-passage-copy"><h2>For the people behind beauty.</h2><p>{SITE.name} brings together professional interviews, industry insight, beauty, style and culture.</p><TextLink href="/articles">Explore our stories</TextLink></div>
      </section>
      <section className="about-passage-panel">
        <Image src="/images/velvet/spark.webp" alt="An olive hand holds a Velvet sphere between arches." width={1672} height={941} sizes="100vw" quality={90} />
        <div className="about-passage-copy"><h2>Practice. People. Perspective.</h2><p>Discover the work and experiences of the people contributing to the industry.</p></div>
      </section>
      <section className="about-issue" aria-label="Inside the magazine">
        <div className="about-issue-stage">
          <div className="about-issue-book">
            <div className="about-issue-cover"><IssuePreview issue={archive.lookbooks[0]} /></div>
            <div className="about-issue-page"><p className="editorial-kicker">Inside Velvet</p><h2>A publication to spend time with.</h2><p>Every story carries a name, a practice and a point of view.</p><TextLink href={archive.lookbooks.length ? "/lookbook" : "/articles"}>{archive.lookbooks.length ? "Browse available editions" : "Explore our stories"}</TextLink></div>
          </div>
        </div>
      </section>
      <section className="about-creator">
        <div><h2>Individual voices. Shared experience.</h2><p>{SITE.description}</p><p>Read one story, then follow another perspective. Together they form the magazine.</p></div>
        <Image src="/images/velvet/about-portrait.webp" alt="Portrait supplied by the magazine." width={1595} height={2400} sizes="(min-width:900px) 50vw, 100vw" quality={90} />
      </section>
      </AboutMotion>
      {articles.length > 0 && (
        <section className="site-container about-people">
          <div className="about-section-heading">
            <h2>The people. The work.</h2>
            <p>Every story carries a name, a practice and a point of view.</p>
          </div>
          <div className="about-stories">
            {articles.slice(0, 2).map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                priority={false}
              />
            ))}
          </div>
        </section>
      )}
      <section className="site-container about-publication">
        <div>
          <h2>A publication to spend time with.</h2>
          <p>
            Read the stories online
            {archive.lookbooks.length
              ? ", or explore the available print editions in our digital reader."
              : ". Each article keeps its author’s credit and original publication date."}
          </p>
          {archive.lookbooks.length > 0 && (
            <TextLink href="/lookbook">Browse available editions</TextLink>
          )}
        </div>
        <dl>
          <div>
            <dt>Online publication</dt>
            <dd>ISSN {SITE.issn}</dd>
          </div>
          <div>
            <dt>Editorial inquiries and corrections</dt>
            <dd>
              <TextLink href={`mailto:${SITE.contactEmail}`}>
                {SITE.contactEmail}
              </TextLink>
            </dd>
          </div>
          <div>
            <dt>Contributors</dt>
            <dd>Each story carries its author’s credit.</dd>
          </div>
        </dl>
        <div className="about-participate">
          <h2>Be part of the conversation.</h2>
          <p>
            Contact the magazine about your work, an editorial contribution or a
            partnership.
          </p>
          <ButtonLink href="/contacts">Contact the magazine</ButtonLink>
        </div>
      </section>
    </main>
  );
}
