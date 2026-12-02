import { FileCheck2 } from "lucide-react";
import { AdminLayout } from "@/features/admin";
import {
  WorkspaceBar,
  WorkspaceMetrics,
  WorkspacePanel,
} from "@/features/admin/components/Workspace";
import { listArticles } from "@/features/articles/server/article-queries";
import { reviewArticle } from "@/features/articles/lib/content-qa";
import { ButtonLink, Pill } from "@/shared/components/ui";
export const dynamic = "force-dynamic";
export default async function ContentReviewPage() {
  const articles = await listArticles();
  const rows = articles
    .map((article) => ({ article, findings: reviewArticle(article) }))
    .filter((row) => row.findings.length);
  const findings = rows.flatMap((row) => row.findings);
  const categories = [...new Set(articles.map((a) => a.category))]
    .map((category) => ({
      category,
      count: articles.filter((a) => a.category === category).length,
    }))
    .sort((a, b) => b.count - a.count);
  return (
    <AdminLayout
      title="Проверка статей"
      description="Проверьте замечания перед редактированием."
      action={
        <ButtonLink href="/admin/articles" variant="secondary">
          Статьи
        </ButtonLink>
      }
    >
      <div className="workspace-stack">
        <WorkspaceMetrics
          items={[
            { label: "Требуют проверки", value: rows.length },
            {
              label: "Проверка изображений",
              value: findings.filter(
                (f) => f.kind.includes("Изображение") || f.kind.includes("image"),
              ).length,
            },
            {
              label: "Проверка ссылок",
              value: findings.filter((f) => f.kind === "Адрес ссылки")
                .length,
            },
            {
              label: "Проверка авторов",
              value: findings.filter((f) => f.path === "author").length,
            },
          ]}
        />
        <div className="workspace-columns workspace-analytics">
          <WorkspacePanel
            title="Очередь проверки"
            action={
              <Pill tone={rows.length ? "warning" : "success"}>
                {rows.length ? `${findings.length} замечаний` : "Всё проверено"}
              </Pill>
            }
          >
            {rows.length ? (
              rows.map(({ article, findings }) => (
                <details key={article.id} className="workspace-review">
                  <summary>
                    <span>
                      <strong>{article.title}</strong>
                      <small>
                        {[
                          ...new Set(
                            findings.map((f) =>
                              f.path === "author"
                                ? "Авторство"
                                : f.kind === "Адрес ссылки"
                                  ? "Ссылки"
                                  : "Изображения",
                            ),
                          ),
                        ].join(" · ")}
                      </small>
                    </span>
                    <Pill tone="warning" dot={false}>
                      {findings.length}
                    </Pill>
                  </summary>
                  <div className="workspace-review-body">
                    <ButtonLink
                      size="sm"
                      variant="secondary"
                      href={`/admin/articles/${article.id}/edit`}
                    >
                      Открыть редактор
                    </ButtonLink>
                    {findings.map((f, i) => (
                      <section className="workspace-finding" key={i}>
                        <h3>{f.kind}</h3>
                        <dl>
                          <div>
                            <dt>Оригинал</dt>
                            <dd>{f.original || "Пусто"}</dd>
                          </div>
                          <div>
                            <dt>Предложение</dt>
                            <dd>{f.proposal}</dd>
                          </div>
                        </dl>
                        <details>
                          <summary>Поле</summary>
                          <code>{f.path}</code>
                        </details>
                      </section>
                    ))}
                  </div>
                </details>
              ))
            ) : (
              <div className="workspace-empty">
                <FileCheck2 aria-hidden="true" />
                <h3>Замечаний нет</h3>
                <p>Статьи доступны для проверки редакцией.</p>
              </div>
            )}
          </WorkspacePanel>
          <WorkspacePanel title="Темы">
            <p className="workspace-note">
              Статьи по категориям
            </p>
            <ol className="workspace-tag-ranking">
              {categories.map(({ category, count }) => (
                <li key={category}>
                  <div>
                    <span>{category}</span>
                    <strong>{count}</strong>
                  </div>
                  <WorkspaceBar
                    value={count}
                    maximum={categories[0]?.count || 0}
                  />
                </li>
              ))}
            </ol>
          </WorkspacePanel>
        </div>
        <details className="workspace-disclosure">
          <summary>Правила проверки</summary>
          <p>
            Исправления вносятся в редакторе статьи. Подсказки по авторам удаляют только известный суффикс издания; имена авторов не угадываются.
          </p>
          <p>
            Категории, заголовки и описания изображений проверяет редактор. Существующие адреса категорий сохраняются.
          </p>
        </details>
      </div>
    </AdminLayout>
  );
}
