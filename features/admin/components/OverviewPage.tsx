import { HoverPreview } from "@/shared/components/ui/HoverPreview";
import { CategoryPill } from "@/features/categories/components/CategoryPill";
import { getCategorySettings } from "@/features/categories/server/category-settings";
import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { ArticleCoverImage } from "@/features/articles/components/ArticleCoverImage";
import { LayoutThumbnail } from "@/features/site-layout/components/LayoutChoices";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import { getSubscriptionDisplayName } from "@/features/subscriptions/types/subscription";
import { getGroupedSubscriptions } from "@/features/subscriptions/server/subscription-queries";
import { readAdInventory } from "@/features/advertising/server/queries";
import { effectiveStatus } from "@/features/advertising/lib/model";
import {
  BookOpen,
  CalendarDays,
  Eye,
  FileCheck2,
  FileText,
  LayoutTemplate,
  MapPin,
  Megaphone,
  Plus,
  Truck,
} from "lucide-react";
import { AdminLayout } from "./AdminLayout";
import { AdminDashboardRow } from "./AdminDashboardRow";
import { WorkspacePanel } from "./Workspace";
import { getAdminStats } from "@/features/articles";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { ButtonLink, Pill } from "@/shared/components/ui";

function ManagementModule({
  title,
  href,
  icon,
  children,
  actions,
}: {
  title: string;
  href: string;
  icon: ReactNode;
  children: ReactNode;
  actions: ReactNode;
}) {
  return (
    <section className="overview-module">
      <header className="overview-module-heading">
        {icon}
        <h3>
          <Link href={href}>{title}</Link>
        </h3>
      </header>
      <div className="overview-module-body">{children}</div>
      <footer className="overview-module-actions">{actions}</footer>
    </section>
  );
}

export async function OverviewPage() {
  const [stats, layout, editions, audience, advertising, categories] =
    await Promise.all([
      getAdminStats(),
      getLayoutEditorState(),
      getLookbookArchive(),
      getGroupedSubscriptions(),
      readAdInventory(),
      getCategorySettings(),
    ]);
  const recent = stats.recentArticles[0];
  const pending = audience.physical.filter((s) => s.status === "pending");
  const delivery = audience.physical.filter(
    (s) => s.status === "active" && s.deliveryStatus === "prepare",
  );
  const campaign = [...advertising.campaigns].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )[0];
  const creative = advertising.assets.find(
    (a) => a.id === campaign?.data.desktopAssetId,
  );
  const now = new Date();
  const liveCampaigns = advertising.campaigns.filter(
    (c) => effectiveStatus(c, now) === "live",
  ).length;
  const edition = editions.lookbooks[0];
  const missingCovers = editions.lookbooks.filter((i) => !i.coverUrl).length;
  const number = (value: number) => value.toLocaleString("ru-RU");

  return (
    <AdminLayout
      title="Обзор"
      action={
        <ButtonLink href="/admin/articles/create">
          <Plus size={16} aria-hidden="true" />
          Создать статью
        </ButtonLink>
      }
    >
      <div className="admin-dashboard overview-desk">
        <div className="overview-desk-columns">
          <WorkspacePanel
            title="Статьи"
            className="overview-articles"
            action={
              <ButtonLink href="/admin/articles" variant="ghost" size="sm">
                Все статьи
              </ButtonLink>
            }
          >
            <div
              className="overview-article-stats"
              aria-label="Состояние статей"
            >
              <ButtonLink
                href="/admin/articles?status=published"
                variant="tertiary"
                size="sm"
              >
                <strong>{number(stats.publishedCount)}</strong> Опубликовано
              </ButtonLink>
              <ButtonLink
                href="/admin/articles?status=draft"
                variant="lavender"
                size="sm"
              >
                <strong>{number(stats.draftCount)}</strong> Черновики
              </ButtonLink>
            </div>
            {recent ? (
              <div className="overview-resume">
                <div className="overview-cover">
                  <ArticleCoverImage
                    coverImage={recent.coverImage}
                    placement="storyCard"
                    alt=""
                    sizes="(max-width: 479px) 240px, (max-width: 767px) 30vw, 260px"
                    fallback={<FileText size={36} aria-hidden="true" />}
                  />
                </div>
                <div className="overview-resume-copy">
                  <h3>{recent.title}</h3>
                  <div className="overview-story-meta">
                    <CategoryPill
                      name={recent.category}
                      color={
                        categories.find((c) => c.name === recent.category)
                          ?.color
                      }
                    />
                    <Pill
                      tone={
                        recent.status === "published" ? "success" : "warning"
                      }
                    >
                      {recent.status === "published"
                        ? "Опубликовано"
                        : "Черновик"}
                    </Pill>
                  </div>
                  <p>{recent.author}</p>
                  <ButtonLink
                    href={`/admin/articles/${recent.id}/edit`}
                    variant="secondary"
                    size="sm"
                  >
                    <FileCheck2 size={16} aria-hidden="true" />
                    Продолжить редактирование
                  </ButtonLink>
                </div>
              </div>
            ) : (
              <div className="workspace-empty">
                <FileText aria-hidden="true" />
                <h3>Создайте первую статью</h3>
                <p>Новый черновик появится здесь.</p>
              </div>
            )}
            {stats.recentArticles.length > 1 && (
              <div className="overview-recent">
                <h3>Недавно редактировали</h3>
                {stats.recentArticles.slice(1).map((article) => (
                  <HoverPreview
                    key={article.id}
                    className="overview-article-hover"
                    label={article.title}
                    preview={
                      <div className="overview-hover-story">
                        <div className="overview-hover-cover">
                          <ArticleCoverImage
                            coverImage={article.coverImage}
                            placement="storyCard"
                            alt=""
                            sizes="300px"
                            fallback={<FileText size={36} aria-hidden="true" />}
                          />
                        </div>
                        <CategoryPill
                          name={article.category}
                          color={
                            categories.find((c) => c.name === article.category)
                              ?.color
                          }
                        />
                        <h3>{article.title}</h3>
                        <p className="overview-hover-description">
                          {article.description}
                        </p>
                        <footer>
                          <span>{article.author}</span>
                          <span>
                            <Eye size={14} aria-hidden="true" />
                            {number(article.views)}
                          </span>
                        </footer>
                      </div>
                    }
                  >
                    <AdminDashboardRow
                      href={`/admin/articles/${article.id}/edit`}
                      className="overview-desk-row"
                    >
                      <FileText size={18} aria-hidden="true" />
                      <span className="overview-row-copy">
                        <strong>{article.title}</strong>
                        <small>
                          <CategoryPill
                            name={article.category}
                            color={
                              categories.find(
                                (c) => c.name === article.category,
                              )?.color
                            }
                          />{" "}
                          {article.author}
                        </small>
                      </span>
                      <Pill
                        tone={
                          article.status === "published" ? "success" : "warning"
                        }
                      >
                        {article.status === "published"
                          ? "Опубликовано"
                          : "Черновик"}
                      </Pill>
                    </AdminDashboardRow>
                  </HoverPreview>
                ))}
              </div>
            )}
          </WorkspacePanel>
          <div className="overview-desk-rail">
            <WorkspacePanel
              title="Требует внимания"
              action={
                <Pill
                  tone={
                    stats.draftCount + pending.length ? "warning" : "neutral"
                  }
                >
                  {number(stats.draftCount + pending.length)}
                </Pill>
              }
            >
              <AdminDashboardRow
                href="/admin/articles?status=draft"
                className="overview-desk-row overview-draft-action"
              >
                <FileCheck2 size={20} aria-hidden="true" />
                <span className="overview-row-copy">
                  <strong>Подготовить статьи</strong>
                  <small>Черновиков в работе: {number(stats.draftCount)}</small>
                </span>
              </AdminDashboardRow>
              <div className="overview-request-heading">
                <h3>Заявки на печатные экземпляры</h3>
                <ButtonLink
                  href="/admin/subscriptions?channel=physical&status=pending"
                  variant="ghost"
                  size="sm"
                >
                  Все {number(pending.length)}
                </ButtonLink>
              </div>
              {pending.length ? (
                pending.slice(0, 3).map((subscription) => (
                  <AdminDashboardRow
                    key={subscription.id}
                    href={`/admin/subscriptions?channel=physical&status=pending&q=${encodeURIComponent(subscription.email)}`}
                    className="overview-desk-row overview-request"
                  >
                    <span className="overview-initial" aria-hidden="true">
                      {Array.from(getSubscriptionDisplayName(subscription))[0]}
                    </span>
                    <span className="overview-row-copy">
                      <strong>
                        {getSubscriptionDisplayName(subscription)}
                      </strong>
                      <small>
                        {subscription.copies ?? 0} экз.
                        {subscription.city || subscription.state
                          ? ` · ${subscription.city || subscription.state}`
                          : ""}
                      </small>
                    </span>
                    <Pill tone="warning">Ожидает решения</Pill>
                  </AdminDashboardRow>
                ))
              ) : (
                <p className="overview-empty-note">
                  Нет заявок, ожидающих решения.
                </p>
              )}
            </WorkspacePanel>
            <WorkspacePanel title="Проверка публикации">
              <AdminDashboardRow
                href="/admin/content-review"
                className="overview-desk-row"
              >
                <FileCheck2 size={20} aria-hidden="true" />
                <span className="overview-row-copy">
                  <strong>Проверка статей</strong>
                  <small>Авторы, ссылки и изображения</small>
                </span>
              </AdminDashboardRow>
            </WorkspacePanel>
            <WorkspacePanel
              title="Аналитика"
              action={
                <ButtonLink href="/admin/analytics" variant="ghost" size="sm">
                  Подробнее
                </ButtonLink>
              }
            >
              <AdminDashboardRow
                href="/admin/analytics"
                className="overview-desk-row overview-analytics"
              >
                <Eye size={20} aria-hidden="true" />
                <strong className="overview-views">
                  {number(stats.totalViews)}
                </strong>
                <span className="overview-row-copy">
                  <strong>Измеренные просмотры</strong>
                  <small>За всё время</small>
                </span>
              </AdminDashboardRow>
            </WorkspacePanel>
          </div>
        </div>
        <section
          className="overview-management"
          aria-labelledby="overview-management-title"
        >
          <h2 id="overview-management-title">Управление журналом</h2>
          <div className="overview-management-grid">
            <ManagementModule
              title="Реклама"
              href="/admin/advertising"
              icon={<Megaphone size={20} aria-hidden="true" />}
              actions={
                <>
                  <ButtonLink
                    href="/admin/advertising/new"
                    variant="ghost"
                    size="sm"
                  >
                    <Plus size={16} aria-hidden="true" />
                    Новая кампания
                  </ButtonLink>
                  <ButtonLink
                    href="/admin/advertising?tab=calendar"
                    variant="ghost"
                    size="sm"
                  >
                    <CalendarDays size={16} aria-hidden="true" />
                    Календарь
                  </ButtonLink>
                </>
              }
            >
              <div className="overview-module-stat">
                <strong>{number(advertising.campaigns.length)}</strong>
                <span>кампаний</span>
                <small>{number(liveCampaigns)} в эфире</small>
              </div>
              {campaign ? (
                <Link
                  href={`/admin/advertising/${campaign.id}`}
                  className="overview-module-preview"
                >
                  <span className="overview-module-media">
                    {creative && creative.kind !== "video" ? (
                      <Image
                        src={creative.fallbackUrl || creative.url}
                        alt=""
                        fill
                        sizes="48px"
                        unoptimized
                      />
                    ) : (
                      <Megaphone size={22} aria-hidden="true" />
                    )}
                  </span>
                  <span>
                    <strong>{campaign.data.name}</strong>
                    <small>{campaign.data.advertiser}</small>
                  </span>
                </Link>
              ) : (
                <div className="overview-module-preview">
                  <Megaphone size={22} aria-hidden="true" />
                  <span>
                    <strong>Кампаний пока нет</strong>
                    <small>Создайте первую кампанию</small>
                  </span>
                </div>
              )}
            </ManagementModule>
            <ManagementModule
              title="Выпуски"
              href="/admin/lookbook"
              icon={<BookOpen size={20} aria-hidden="true" />}
              actions={
                <ButtonLink href="/admin/lookbook" variant="ghost" size="sm">
                  <Plus size={16} aria-hidden="true" />
                  Загрузить выпуск
                </ButtonLink>
              }
            >
              <div className="overview-module-stat">
                <strong>
                  {editions.status === "unavailable"
                    ? "—"
                    : number(editions.lookbooks.length)}
                </strong>
                <span>выпусков в архиве</span>
              </div>
              <Link href="/admin/lookbook" className="overview-module-preview">
                <span className="overview-module-media overview-edition-media">
                  {edition?.coverUrl ? (
                    <Image
                      src={edition.coverUrl}
                      alt=""
                      fill
                      sizes="48px"
                      unoptimized
                    />
                  ) : (
                    <BookOpen size={24} aria-hidden="true" />
                  )}
                </span>
                <span>
                  <strong>
                    {editions.status === "unavailable"
                      ? "Архив недоступен"
                      : edition
                        ? getLookbookIssueLabel(edition)
                        : "Архив пуст"}
                  </strong>
                  <small>
                    {editions.status === "unavailable"
                      ? "Откройте архив, чтобы повторить"
                      : missingCovers
                        ? `Обложек к подготовке: ${missingCovers}`
                        : edition
                          ? "Открыть архив"
                          : "Загрузите первый выпуск"}
                  </small>
                </span>
              </Link>
            </ManagementModule>
            <ManagementModule
              title="Макет сайта"
              href="/admin/site-layout"
              icon={<LayoutTemplate size={20} aria-hidden="true" />}
              actions={
                <ButtonLink href="/admin/site-layout" variant="ghost" size="sm">
                  <LayoutTemplate size={16} aria-hidden="true" />
                  Настроить страницы
                </ButtonLink>
              }
            >
              <div className="overview-module-stat overview-layout-status">
                <Pill tone={layout.schemaReady ? "success" : "warning"}>
                  {layout.schemaReady ? "На сайте" : "Настроить"}
                </Pill>
                <span>
                  {!layout.schemaReady
                    ? "Требуется настройка хранилища"
                    : layout.state.publishedAt
                      ? "Опубликованный макет"
                      : "Исходный макет"}
                </span>
              </div>
              <Link
                href="/admin/site-layout"
                className="overview-layout-preview"
                aria-label="Открыть макет сайта"
              >
                {layout.state.published.sections
                  .filter((s) => s.enabled)
                  .slice(0, 3)
                  .map((section) => (
                    <LayoutThumbnail
                      key={section.id}
                      variant={section.variant}
                      surface={section.appearance.surface}
                    />
                  ))}
              </Link>
            </ManagementModule>
            <ManagementModule
              title="Доставка"
              href="/admin/distributors"
              icon={<MapPin size={20} aria-hidden="true" />}
              actions={
                <ButtonLink
                  href="/admin/distributors"
                  variant="ghost"
                  size="sm"
                >
                  <MapPin size={16} aria-hidden="true" />
                  Подготовить доставку
                </ButtonLink>
              }
            >
              <div className="overview-module-stat">
                <strong>{number(delivery.length)}</strong>
                <span>адресов к подготовке</span>
              </div>
              <Link
                href="/admin/distributors"
                className="overview-module-preview"
              >
                <Truck size={24} aria-hidden="true" />
                <span>
                  <strong>
                    {delivery.length
                      ? `Экземпляров: ${number(delivery.reduce((total, s) => total + (s.copies ?? 0), 0))}`
                      : "Нет адресов"}
                  </strong>
                  <small>К подготовке доставки</small>
                </span>
              </Link>
            </ManagementModule>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
