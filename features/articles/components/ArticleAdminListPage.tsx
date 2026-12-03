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
import {
  ButtonLink,
  EmptyState,
  PillLink,
  TextLink,
} from "@/shared/components/ui";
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
  article: ListArticle;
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
  const [list, categories] = await Promise.all([
    getAdminArticleList(params),
    getCategorySettings(),
  ]);
  const search = new URLSearchParams();
  for (const key of [
    "q",
    "status",
    "category",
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
  const editHref = (a: ListArticle) =>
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
  const views = (a: ListArticle) => <ArticleInlineViews article={a} />;
  return (
    <AdminLayout
      title="Статьи"
      context={
        <nav className="article-library-tabs" aria-label="Работа со статьями">
          <Link
            href={href({ tab: "articles" })}
            aria-current={list.tab === "articles" ? "page" : undefined}
          >
            Все статьи
          </Link>
          <Link
            href={href({ tab: "statistics", sort: "views" })}
            aria-current={list.tab === "statistics" ? "page" : undefined}
          >
            Статистика
          </Link>
          <Link href="/admin/articles/categories">Категории</Link>
        </nav>
      }
      action={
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
      }
    >
      <div className="article-library">
        {list.tab === "statistics" && (
          <div className="article-library-metrics">
            <div>
              <span>Измеренные просмотры</span>
              <strong>{list.counts.views.toLocaleString("ru-RU")}</strong>
              <small>Открытия статей, включая повторные.</small>
            </div>
            <div>
              <span>Опубликовано</span>
              <strong>{list.counts.published.toLocaleString("ru-RU")}</strong>
              <small>Опубликованные статьи по выбранным фильтрам.</small>
            </div>
            <div>
              <span>Заданный счётчик</span>
              <strong>{list.counts.manual.toLocaleString("ru-RU")}</strong>
              <small>Статьи с заданным счётчиком.</small>
            </div>
          </div>
        )}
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
        <AdminListFilters key={search.toString()} {...list} />
        <div className="article-library-results">
          <p role="status">
            {list.total
              ? `${(list.page - 1) * 20 + 1}–${Math.min(list.page * 20, list.total)} из ${list.total} статей`
              : "Статьи не найдены"}
          </p>
          <TextLink
            href={href({ q: "", category: "", status: "", sort: "updated" })}
          >
            Сбросить фильтры
          </TextLink>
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
        ) : list.view === "grid" && list.tab === "articles" ? (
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
                  <p>{getAuthorName(a.author) || a.author}</p>
                  <small>
                    {list.date === "created" ? "Создано" : "Изменено"}{" "}
                    {formatArticleDate(
                      list.date === "created" ? a.createdAt : a.updatedAt,
                      "short",
                      "ru-RU",
                    )}{" "}
                    UTC
                  </small>
                  <div className="article-library-card-meta">
                    {views(a)}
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
          <div className="admin-article-table article-library-table">
            <table>
              <caption className="sr-only">
                Статьи, статусы, даты изменений и просмотры
              </caption>
              <thead>
                <tr>
                  <th scope="col">Заголовок / автор</th>
                  <th scope="col">Категория</th>
                  <th scope="col">Статус</th>
                  <th scope="col">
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
                    <small>UTC</small>
                  </th>
                  <th scope="col">
                    Просмотры <ViewsHelp />
                  </th>
                  <th scope="col">Действия</th>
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
                          <small>{getAuthorName(a.author) || a.author}</small>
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
