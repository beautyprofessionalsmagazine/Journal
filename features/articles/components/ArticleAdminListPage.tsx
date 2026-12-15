import { WidePick } from "./WidePick";
import { ArticlePlacements } from "./ArticlePlacements";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
import { Crop, ImagePlus, Eye } from "lucide-react";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { ArticleWorkspaceNav } from "./ArticleWorkspaceNav";
import { ArticleStatistics } from "./ArticleStatistics";
import { ArticleDraftTray } from "./ArticleDraftTray";
import { ArticleCoverActions } from "./ArticleCoverActions";
import Link from "next/link";
import { LayoutGrid, List, Plus } from "lucide-react";
import { AdminLayout } from "@/features/admin";
import { AdminListFilters } from "@/features/admin/components/AdminListFilters";
import {
  getAdminArticleList,
  type AdminListParams,
} from "../server/admin-article-list";
import { formatArticleDate } from "../lib/article-dates";
import { getAuthorName } from "@/shared/seo/text";
import { ButtonLink, EmptyState, PillLink } from "@/shared/components/ui";
import { ArticleInlineViews, ViewsHelp } from "./ArticleInlineViews";
import { ArticleRow } from "./ArticleRow";
import { ArticlePreview } from "./ArticlePreview";
import { CategoryPill } from "@/features/categories/components/CategoryPill";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import { ArticleCoverImage } from "./ArticleCoverImage";
import { coverFrameProps } from "../lib/cover-placements";

type ListArticle = Awaited<
  ReturnType<typeof getAdminArticleList>
>["rows"][number];
function Cover({
  article,
  small = false,
}: {
  article: Pick<ListArticle, "coverImage">;
  small?: boolean;
}) {
  return (
    <div
      {...coverFrameProps("storyCard")}
      className={small ? "article-library-thumb" : "article-library-cover"}
    >
      <ArticleCoverImage
        alt=""
        coverImage={article.coverImage}
        placement="storyCard"
        sizes={
          small
            ? "64px"
            : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        }
        fallback={<span className="article-cover-empty">Без обложки</span>}
      />
    </div>
  );
}
export async function ArticleAdminListPage({
  params = {},
}: {
  params?: AdminListParams;
}) {
  if (params.tab === "statistics")
    return (
      <AdminLayout
        title="Статистика статей"
        context={<ArticleWorkspaceNav active="statistics" />}
      >
        <ArticleStatistics />
      </AdminLayout>
    );
  const [list, categories, home] = await Promise.all([
    getAdminArticleList(params),
    getCategorySettings(),
    getLayoutEditorState(),
  ]);
  const search = new URLSearchParams();
  for (const key of [
    "q",
    "status",
    "category",
    "subcategory",
    "sort",
    "view",
    "tab",
    "date",
  ] as const)
    if (list[key]) search.set(key, list[key]);
  search.set("page", String(list.page));
  const returnTo = `/admin/articles?${search}`;
  const href = (patch: Record<string, string>) => {
    const next = new URLSearchParams(search);
    next.delete("page");
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    return `/admin/articles?${next}`;
  };
  const editHref = (a: Pick<ListArticle, "id">) =>
    `/admin/articles/${a.id}/edit?returnTo=${encodeURIComponent(returnTo)}`;
  const statusPill = (a: ListArticle) => (
    <PillLink
      className="article-row-status"
      tone={a.status === "published" ? "success" : "warning"}
      size="sm"
      href={`${editHref(a)}#publishing-heading`}
    >
      <span className="bpm-pill-dot" aria-hidden="true" />
      {a.status === "published" ? "Опубликовано" : "Черновик"}
      <span className="sr-only">: изменить статус {a.title}</span>
    </PillLink>
  );
  const feature = home.state.published.sections.find(
    (s) => s.type === "featureIssue" && s.enabled,
  );
  const pick = (a: ListArticle) =>
    feature && home.schemaReady && a.status === "published" ? (
      <WidePick
        article={{ id: a.id, slug: a.slug, title: a.title, category: a.category, coverImage: a.coverImage }}
        wideCover={home.inventory.wideCovers?.[a.id]}
        version={home.state.version}
        selected={
          feature.contentSource.mode === "selected" &&
          feature.contentSource.ids[0] === a.id
        }
      />
    ) : null;
  const placements = (a: ListArticle) => (
    <ArticlePlacements
      articleId={a.id}
      initial={a.placement}
      href={editHref(a)}
    />
  );
  const views = (a: ListArticle) => <ArticleInlineViews article={a} />;
  return (
    <AdminLayout
      title="Статьи"
      context={
        <ArticleWorkspaceNav
          active="articles"
          articlesHref={href({ tab: "articles" })}
        />
      }
      action={
        list.tab === "articles" && (
          <div className="article-heading-actions">
            <ArticleDraftTray
              count={list.draftTotal}
              drafts={list.drafts.map((a) => ({
                id: a.id,
                title: a.title,
                href: editHref(a),
                date: formatArticleDate(a.updatedAt, "short", "ru-RU"),
                cover: <Cover article={a} small />,
              }))}
            />
            <ButtonLink href="/admin/articles/create">
              <Plus size={16} aria-hidden="true" />
              Создать статью
            </ButtonLink>
          </div>
        )
      }
    >
      <div className="article-library">
        <div className="article-library-tools">
          <nav className="article-library-statuses" aria-label="Статус статьи">
            {(
              [
                ["", "Все статьи", list.counts.all, "neutral"],
                ["draft", "Черновики", list.counts.draft, "warning"],
                ["published", "Опубликовано", list.counts.published, "success"],
              ] as const
            ).map(([status, label, count, tone]) => (
              <PillLink
                key={status}
                tone={tone}
                size="sm"
                href={href({ status })}
                aria-current={list.status === status ? "page" : undefined}
              >
                {label} <span>{count}</span>
              </PillLink>
            ))}
          </nav>
          {list.tab === "articles" && (
            <nav
              className="article-library-view"
              aria-label="Вид списка статей"
            >
              <ButtonLink
                href={href({ view: "list" })}
                variant="tertiary"
                size="sm"
                aria-current={list.view === "list" ? "page" : undefined}
              >
                <List size={16} aria-hidden="true" />
                Список
              </ButtonLink>
              <ButtonLink
                href={href({ view: "grid" })}
                variant="tertiary"
                size="sm"
                aria-current={list.view === "grid" ? "page" : undefined}
              >
                <LayoutGrid size={16} aria-hidden="true" />
                Сетка
              </ButtonLink>
            </nav>
          )}
        </div>
        <AdminListFilters
          categorySettings={categories}
          key={search.toString()}
          {...list}
        />
        <div className="article-library-results">
          <p role="status">
            {list.total
              ? `${(list.page - 1) * 20 + 1}–${Math.min(list.page * 20, list.total)} из ${list.total} статей`
              : "Статьи не найдены"}
          </p>
        </div>
        {!list.rows.length ? (
          <EmptyState
            title="Статьи не найдены"
            description="Измените запрос или сбросьте фильтры."
            action={
              <ButtonLink href="/admin/articles" variant="secondary">
                Сбросить фильтры
              </ButtonLink>
            }
          />
        ) : list.view === "grid" ? (
          <div className="article-library-grid">
            {list.rows.map((a) => (
              <article className="article-library-card" key={a.id}>
                <Link href={editHref(a)} tabIndex={-1} aria-hidden="true">
                  <Cover article={a} />
                </Link>
                <div className="article-library-card-body">
                  <div className="article-library-card-meta">
                    <CategoryPill
                      name={a.category}
                      color={
                        categories.find((c) => c.name === a.category)?.color
                      }
                    />
                    {statusPill(a)}
                  </div>
                  <h2>
                    <Link href={editHref(a)}>{a.title}</Link>
                  </h2>
                  <p>
                    {getAuthorName(a.author) || a.author}
                    {pick(a)}
                  </p>
                  <small>
                    {list.date === "created" ? "Создано" : "Изменено"}{" "}
                    {formatArticleDate(
                      list.date === "created" ? a.createdAt : a.updatedAt,
                      "short",
                      "ru-RU",
                    )}{" "}
                  </small>
                  <div className="article-library-card-meta">
                    {views(a)}
                    {placements(a)}
                    <ArticleCoverActions article={a} />
                    <ArticlePreview
                      src={`/admin/articles/${a.id}/preview`}
                      title={a.title}
                      icon
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div
            className="admin-article-table article-library-table"
            role="region"
            aria-label="Список статей"
            tabIndex={0}
          >
            <table>
              <caption className="sr-only">
                Статьи, статусы, даты изменений и просмотры
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    Заголовок / автор{" "}
                    <HelpPopover title="Широкая секция на главной">
                      Наведите на строку опубликованной статьи и нажмите значок
                      рядом с автором. Выбранная статья появится в широкой
                      секции на главной, а её значок останется видимым. Нажмите
                      ещё раз для автовыбора. Если значка нет, включите раздел
                      «Материал и выпуск» в макете главной.
                    </HelpPopover>
                  </th>
                  <th scope="col">Категория</th>
                  <th scope="col">Статус</th>
                  <th scope="col" className="article-date-column">
                    <div className="article-date-heading">Дата статьи</div>
                    <nav
                      className="article-date-switch"
                      aria-label="Дата статьи"
                    >
                      <Link
                        href={href({ date: "updated" })}
                        aria-current={
                          list.date === "updated" ? "true" : undefined
                        }
                      >
                        Изменено
                      </Link>
                      <Link
                        href={href({ date: "created" })}
                        aria-current={
                          list.date === "created" ? "true" : undefined
                        }
                      >
                        Создано
                      </Link>
                    </nav>
                  </th>
                  <th scope="col">
                    Просмотры <ViewsHelp />
                  </th>
                  <th scope="col">
                    Реклама{" "}
                    <HelpPopover title="Реклама внутри статьи">
                      Если макет статьи не задаёт свои места, нажмите на число и
                      выберите режим. В режиме «Авто» по умолчанию один блок в
                      середине. Кнопки − и + меняют количество. Ноль отключает
                      рекламу в тексте. Несколько блоков распределяются
                      равномерно, предел зависит от длины текста и безопасных
                      промежутков. В режиме «В тексте» блоки появятся на метках.
                      Кнопка с документом открывает редактор на первой метке.
                      Без меток рекламы не будет.
                    </HelpPopover>
                  </th>
                  <th scope="col">
                    Действия{" "}
                    <HelpPopover title="Действия со статьёй">
                      <ul className="article-actions-guide">
                        <li>
                          <ImagePlus size={18} aria-hidden="true" />
                          <span>
                            <strong>Обновить фото</strong>Заменить обложку и её
                            описание.
                          </span>
                        </li>
                        <li>
                          <Crop size={18} aria-hidden="true" />
                          <span>
                            <strong>Кадрировать</strong>Настроить обложку для
                            каждого размещения.
                          </span>
                        </li>
                        <li>
                          <Eye size={18} aria-hidden="true" />
                          <span>
                            <strong>Предпросмотр</strong>Проверить сохранённую
                            статью на сайте.
                          </span>
                        </li>
                      </ul>
                    </HelpPopover>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.rows.map((a) => (
                  <ArticleRow key={a.id} href={editHref(a)}>
                    <td>
                      <div className="article-library-story">
                        <Cover article={a} small />
                        <div>
                          <Link
                            className="article-library-title"
                            href={editHref(a)}
                          >
                            {a.title}
                          </Link>
                          <small>
                            {getAuthorName(a.author) || a.author}
                            {pick(a)}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td data-label="Категория">
                      <CategoryPill
                        name={a.category}
                        color={
                          categories.find((c) => c.name === a.category)?.color
                        }
                      />
                    </td>
                    <td data-label="Статус">{statusPill(a)}</td>
                    <td
                      className="article-date-column"
                      data-label={
                        list.date === "created" ? "Создано" : "Изменено"
                      }
                    >
                      {formatArticleDate(
                        list.date === "created" ? a.createdAt : a.updatedAt,
                        "short",
                        "ru-RU",
                      )}
                    </td>
                    <td data-label="Просмотры" data-row-control>
                      {views(a)}
                    </td>
                    <td data-label="Реклама" data-row-control>
                      {placements(a)}
                    </td>
                    <td>
                      <div className="article-library-actions">
                        <ArticleCoverActions article={a} />
                        <ArticlePreview
                          src={`/admin/articles/${a.id}/preview`}
                          title={a.title}
                          icon
                        />
                      </div>
                    </td>
                  </ArticleRow>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <nav
          className="article-library-pagination"
          aria-label="Страницы списка статей"
        >
          <span>
            Страница {list.page} из {list.pages}
          </span>
          <div>
            {list.page > 1 && (
              <ButtonLink
                variant="secondary"
                size="sm"
                href={href({ page: String(list.page - 1) })}
              >
                Назад
              </ButtonLink>
            )}
            {list.page < list.pages && (
              <ButtonLink
                variant="secondary"
                size="sm"
                href={href({ page: String(list.page + 1) })}
              >
                Далее
              </ButtonLink>
            )}
          </div>
        </nav>
      </div>
    </AdminLayout>
  );
}
