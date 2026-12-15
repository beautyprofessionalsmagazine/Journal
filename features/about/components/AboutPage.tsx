import { Fragment } from "react";
import Image from "next/image";
import { PdfCover } from "@/features/lookbook/components/PdfViewer";
import { getLookbookEditionPath } from "@/features/lookbook/seo/lookbook-seo";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { ButtonLink, TextLink } from "@/shared/components/ui";
import { SITE } from "@/shared/seo/site";
import { editionYear, twoDigits, type EditionYear } from "../lib/editions";
import { illustrations } from "../lib/scenes";
import { AboutMotion } from "./AboutMotion";

function Arches() {
  return (
    <section id="arches" aria-label="About the magazine">
      <div className="cinema">
        {illustrations.map(
          ({ key, img, at, size, alt, title, body }, index) => (
            <Fragment key={key}>
              <svg
                className="scene"
                role="img"
                aria-label={alt}
                viewBox="0 0 1672 941"
                style={{ zIndex: illustrations.length - index }}
              >
                <defs>
                  <mask
                    id={`opening-${key}`}
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width="1672"
                    height="941"
                  >
                    <rect width="1672" height="941" fill="white" />
                    <image
                      href={`/images/velvet/arches/${key}.png`}
                      x={at[0]}
                      y={at[1]}
                      width={size[0]}
                      height={size[1]}
                      opacity="0"
                    />
                  </mask>
                </defs>
                <g className="camera">
                  <image
                    href={`/images/velvet/${img}.webp`}
                    width="1672"
                    height="941"
                    preserveAspectRatio="none"
                    mask={`url(#opening-${key})`}
                  />
                </g>
              </svg>
              {index === 0 ? (
                <div className="premiere">
                  <p className="kicker">{SITE.name} presents</p>
                  <h1>
                    <span>
                      <span>The Spark</span>
                    </span>{" "}
                    <span>
                      <span>
                        <em>of</em> Life
                      </span>
                    </span>
                  </h1>
                  <p className="lede">{body}</p>
                </div>
              ) : (
                <div className="subtitle">
                  <h2>{title}</h2>
                  <p>{body}</p>
                </div>
              )}
            </Fragment>
          ),
        )}
        <div aria-hidden="true" className="effects page-opening">
          <div className="vignette" />
          <div className="grain" />
          <div className="bar top" />
          <div className="bar bottom" />
          <div className="slate">
            <span />
            <span />
          </div>
          <div className="door">
            <svg viewBox="0 0 100 200" preserveAspectRatio="none">
              <path d="M3 200V50A47 47 0 0 1 97 50V200" pathLength="1" />
            </svg>
            <span>Step through</span>
          </div>
          <div className="curtain top" />
          <div className="curtain bottom" />
        </div>
      </div>
    </section>
  );
}

function Volume({ edition }: { edition: EditionYear["editions"][number] }) {
  const { label, images, number, spine, issue, months } = edition;
  return (
    <div
      className="volume"
      data-month={months[0]}
      data-end={months.at(-1)}
      role="img"
      aria-label={`${images ? "Inside" : "Cover of"} edition №${number}, ${label}`}
    >
      {images ? (
        <div className="book">
          <Image
            className="right-page"
            src={images.right}
            alt=""
            width={1131}
            height={1600}
            unoptimized
          />
          <div className="leaf">
            <Image
              src={images.cover}
              alt=""
              width={1131}
              height={1600}
              unoptimized
            />
            <Image
              src={images.left}
              alt=""
              width={1131}
              height={1600}
              unoptimized
            />
          </div>
        </div>
      ) : (
        <PdfCover
          src={issue.fileUrl}
          fileSize={issue.fileSize}
          coverUrl={issue.coverUrl}
          locale="en"
          title={label}
        />
      )}
      <div className="spine" aria-hidden="true">
        <b>
          №{number} · {spine}
        </b>
      </div>
    </div>
  );
}

function Editions({
  collection,
  unavailable,
}: {
  collection: EditionYear;
  unavailable: boolean;
}) {
  const { year, editions, months, heading } = collection;
  return (
    <section id="issues" aria-labelledby="editions-title">
      <div className="editions-stage">
        {editions.length ? (
          <>
            <header className="editions-heading">
              <h2 id="editions-title">
                {heading}, <em>one year.</em>
              </h2>
              <p className="kicker">Inside the magazine · {year}</p>
            </header>
            <div className="count" aria-hidden="true">
              01
            </div>
            <div
              className="ruler"
              aria-hidden="true"
              data-dense={months.length > 7}
            >
              {months.map(({ month, label, empty }) => (
                <span key={month} data-month={month}>
                  <b>{label}</b>
                  {empty && <em>no edition</em>}
                </span>
              ))}
              <i />
            </div>
            {editions.map((edition) => (
              <div key={edition.issue.id} className="edition">
                <Volume edition={edition} />
                <div className="caption">
                  <p className="kicker">
                    №{edition.number} · {edition.label}
                    {edition.statement.topic && ` — ${edition.statement.topic}`}
                  </p>
                  <h3>{edition.statement.title}</h3>
                  {edition.statement.body && <p>{edition.statement.body}</p>}
                </div>
              </div>
            ))}
          </>
        ) : (
          <div className="empty-editions">
            <h2 id="editions-title">Inside the magazine</h2>
            <p>
              {unavailable
                ? "Editions are temporarily unavailable. Please check back later."
                : "No editions have been published yet."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

function Creator({
  latest,
  collection,
}: {
  latest?: string;
  collection: EditionYear;
}) {
  const name = (
    <>
      <span>
        <b>Sergei</b>
      </span>
      <span>
        <b>Andreev</b>
      </span>
    </>
  );
  const count = collection.editions.length;
  return (
    <section id="creator" aria-labelledby="creator-title">
      <div className="name filled" aria-hidden="true">
        {name}
      </div>
      <figure
        className="portrait"
        role="img"
        aria-label={`Sergei Andreev, Editor-in-Chief of ${SITE.name}.`}
      >
        {Array.from({ length: 7 }, (_, i) => (
          <i
            key={i}
            style={{
              left: `${(100 * i) / 7}%`,
              backgroundPosition: `${(100 * i) / 6}% 0`,
            }}
          />
        ))}
      </figure>
      <div className="name outlined" aria-hidden="true">
        {name}
      </div>
      <div className="creator-copy bio">
        <p className="kicker">The creator · Editor-in-Chief</p>
        <h2 id="creator-title">Sergei Andreev</h2>
        <p>
          Sergei Andreev created {SITE.name} and opens every edition with his
          Cover Story Note.
        </p>
        {latest && (
          <div className="read">
            <ButtonLink variant="primaryInverse" href={latest}>
              {count ? "Read the latest edition" : "Browse the Lookbook"}
            </ButtonLink>
          </div>
        )}
      </div>
      <div className="creator-copy note">
        <blockquote>
          “I’d rather invite you to remember the moments that led us somewhere
          better.”
        </blockquote>
        <cite>Cover Story Note, November–December 2026</cite>
        <dl>
          <div>
            <dt>Role</dt>
            <dd>Editor-in-Chief</dd>
          </div>
          <div>
            <dt>Writes</dt>
            <dd>The Cover Story Note</dd>
          </div>
          {count > 0 && (
            <div>
              <dt>Editions</dt>
              <dd>
                №01{count > 1 && ` – №${twoDigits(count)}`}, {collection.year}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </section>
  );
}

export async function AboutPage() {
  const { status, lookbooks } = await getLookbookArchive();
  const collection = editionYear(lookbooks);
  const latest = lookbooks.length
    ? getLookbookEditionPath(lookbooks[0])
    : status === "ready"
      ? "/lookbook"
      : undefined;
  return (
    <main>
      <AboutMotion>
        <Arches />
        <Editions
          collection={collection}
          unavailable={status === "unavailable"}
        />
        <Creator latest={latest} collection={collection} />
        <div className="publication-contact">
          <span>ISSN {SITE.issn}</span>
          <TextLink href={`mailto:${SITE.contactEmail}`}>
            {SITE.contactEmail}
          </TextLink>
          <TextLink href="/contacts">Contact the magazine</TextLink>
        </div>
      </AboutMotion>
    </main>
  );
}
