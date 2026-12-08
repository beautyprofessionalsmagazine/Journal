import Image from "next/image";
import { ArticleCard } from "@/features/articles/components/ArticleCard";
import { listPublishedArticles } from "@/features/articles/server/article-queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { EditorialTitle } from "@/shared/components/public/EditorialTitle";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";

export async function AboutPage() {
  const [articles, archive] = await Promise.all([
    listPublishedArticles(),
    getLookbookArchive(),
  ]);
  return (
    <main className="about-editorial">
      <section className="site-container about-opening">
        <EditorialTitle as="h1">For the people behind beauty.</EditorialTitle>
        <div className="about-opening-spread">
          <figure>
            <Image
              src="/images/editorial/voices.webp"
              alt="Illustrated portraits gathered around a flower, representing individual perspectives."
              width={1199}
              height={1312}
              sizes="(min-width:768px) 46vw, 100vw"
              preload
            />
            <figcaption>Many perspectives. One publication.</figcaption>
          </figure>
          <div>
            <h2>Practice. People. Perspective.</h2>
            <p>
              {SITE.name} brings together professional interviews, industry
              insight, beauty, style and culture.
            </p>
            <p>
              Discover the work and experiences of the people contributing to
              the industry.
            </p>
            <TextLink href="/articles">Explore our stories</TextLink>
          </div>
        </div>
      </section>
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
      <section className="about-perspectives surface-plum">
        <div className="site-container">
          <EditorialTitle>Individual voices. Shared experience.</EditorialTitle>
          <div className="about-perspective-spread">
            <p>
              {SITE.description}
              <br />
              <br />
              Read one story, then follow another perspective. Together they
              form the magazine.
            </p>
            <figure>
              <Image
                src="/images/editorial/craft.webp"
                alt="An illustrated exchange between sculptural figures around a mirror, a gesture of shared craft."
                width={1024}
                height={1536}
                sizes="(min-width:768px) 34vw, 75vw"
              />
              <figcaption>
                Beauty as a practice, a profession and a culture.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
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
