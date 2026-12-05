import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { getArticleStatistics } from "../server/article-statistics";
import { CategoryPill } from "@/features/categories/components/CategoryPill";
import {
  WorkspaceBar,
  WorkspaceMetrics,
} from "@/features/admin/components/Workspace";
const number = (n: number) => n.toLocaleString("ru-RU");
export async function ArticleStatistics() {
  const { totals, categories, top } = await getArticleStatistics();
  return (
    <div className="article-statistics workspace-stack">
      <WorkspaceMetrics
        items={[
          { label: "Измеренные просмотры", value: totals.views },
          { label: "Статьи", value: totals.articles },
          { label: "Опубликовано", value: totals.published },
          { label: "Черновики", value: totals.drafts },
        ]}
      />
      <section className="workspace-panel">
        <header className="workspace-panel-heading">
          <h2>Просмотры за всё время <HelpPopover title="Как считаются показатели">Измеренные просмотры включают повторные открытия и продолжают
          считаться при заданном вручную счётчике. История по дням не
          собирается; все показатели — за всё время, по всем статьям.</HelpPopover></h2>
        </header>
        <dl className="article-reading-metrics">
          <div>
            <dt>В среднем на статью</dt>
            <dd>{number(totals.average)}</dd>
          </div>
          <div>
            <dt>Без измеренных просмотров</dt>
            <dd>{number(totals.unread)}</dd>
          </div>
          <div>
            <dt>С заданным счётчиком</dt>
            <dd>{number(totals.manual)}</dd>
          </div>
          <div>
            <dt>Сумма отображаемых счётчиков</dt>
            <dd>{number(totals.displayed)}</dd>
          </div>
        </dl>
      </section>
      <section className="workspace-panel">
        <header className="workspace-panel-heading">
          <h2>Категории и подкатегории <HelpPopover title="Как считаются показатели">Подкатегории определяются по тегам внутри категории. Статья с
          несколькими тегами входит в несколько подкатегорий.</HelpPopover></h2>
        </header>
        <div
          className="workspace-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Статистика категорий"
        >
          <table className="article-statistics-table">
            <thead>
              <tr>
                <th scope="col">Категория</th>
                <th scope="col">Статьи</th>
                <th scope="col">Опубликовано</th>
                <th scope="col">Черновики</th>
                <th scope="col">Просмотры</th>
                <th scope="col">На статью</th>
                <th scope="col">Доля просмотров</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((c) => (
                <tr key={c.name}>
                  <th scope="row">
                    <CategoryPill name={c.name} color={c.color} />
                  </th>
                  <td>{number(c.articles)}</td>
                  <td>{number(c.published)}</td>
                  <td>{number(c.drafts)}</td>
                  <td>{number(c.views)}</td>
                  <td>{number(c.average)}</td>
                  <td>
                    <span>
                      {totals.views
                        ? ((100 * c.views) / totals.views).toFixed(1)
                        : "0"}
                      %
                    </span>
                    <WorkspaceBar value={c.views} maximum={totals.views} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="article-subcategory-stats">
          {categories.map((c) => (
            <details key={c.name}>
              <summary>
                {c.name}{" "}
                <span>
                  {c.subcategories.length} подкатегорий · {number(c.views)}{" "}
                  просмотров
                </span>
              </summary>
              <div
                className="workspace-table-scroll"
                tabIndex={0}
                role="region"
                aria-label={`Подкатегории ${c.name}`}
              >
                <table className="article-statistics-table">
                  <thead>
                    <tr>
                      <th scope="col">Подкатегория</th>
                      <th scope="col">Статьи</th>
                      <th scope="col">Опубликовано</th>
                      <th scope="col">Просмотры</th>
                      <th scope="col">На статью</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      ...c.subcategories,
                      {
                        name: "Без подкатегории",
                        color: c.color,
                        ...c.unassigned,
                      },
                    ].map((s) => (
                      <tr key={s.name}>
                        <th scope="row">
                          <CategoryPill name={s.name} color={s.color} />
                        </th>
                        <td>{number(s.articles)}</td>
                        <td>{number(s.published)}</td>
                        <td>{number(s.views)}</td>
                        <td>{number(s.average)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          ))}
        </div>
      </section>
      <section className="workspace-panel">
        <header className="workspace-panel-heading">
          <h2>Самые читаемые статьи</h2>
          <span>По измеренным просмотрам</span>
        </header>
        {top.length ? (
          <ol className="article-view-ranking">
            {top.map((a) => (
              <li key={a.id}>
                <div>
                  <strong>{a.title}</strong>
                  <small>
                    {a.category} ·{" "}
                    {a.status === "published" ? "Опубликовано" : "Черновик"}
                  </small>
                  <WorkspaceBar value={a.views} maximum={top[0].views} />
                </div>
                <span>{number(a.views)}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="statistics-note">Измеренных просмотров пока нет.</p>
        )}
      </section>
    </div>
  );
}
