import Link from "next/link";
import Image from "next/image";
import { ArticleCoverImage } from "@/features/articles/components/ArticleCoverImage";
import { LayoutThumbnail } from "@/features/site-layout/components/LayoutChoices";
import { getLookbookIssueLabel } from "@/features/lookbook/lib/lookbook-issue";
import { getSubscriptionDisplayName } from "@/features/subscriptions/types/subscription";
import { getGroupedSubscriptions } from "@/features/subscriptions/server/subscription-queries";
import { readAdInventory } from "@/features/advertising/server/queries";
import { effectiveStatus } from "@/features/advertising/lib/model";
import {
  BookOpen,
  FileCheck2,
  LayoutTemplate,
  Megaphone,
  Plus,
} from "lucide-react";
import { AdminLayout } from "./AdminLayout";
import { AdminDashboardRow } from "./AdminDashboardRow";
import { WorkspaceMetrics, WorkspacePanel } from "./Workspace";
import { getAdminStats } from "@/features/articles";
import { getLayoutEditorState } from "@/features/site-layout/server/queries";
import { getLookbookArchive } from "@/features/lookbook/server/lookbook-queries";
import { ButtonLink, TextLink, Pill } from "@/shared/components/ui";
export async function OverviewPage() {
  const [stats, layout, editions, audience, advertising] = await Promise.all([
    getAdminStats(),
    getLayoutEditorState(),
    getLookbookArchive(),
    getGroupedSubscriptions(),
    readAdInventory(),
  ]);
  const missingCovers = editions.lookbooks.filter((i) => !i.coverUrl).length;
  const recent = stats.recentArticles[0];
  const campaign = [...advertising.campaigns].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
  )[0];
  const creative = advertising.assets.find(
    (a) => a.id === campaign?.data.desktopAssetId,
  );
  const edition = editions.lookbooks[0];
  return (
    <AdminLayout
      title="Обзор"
      description="Состояние издания."
      action={
        <ButtonLink href="/admin/articles/create">
          <Plus size={16} aria-hidden="true" />
          Создать статью
        </ButtonLink>
      }
    >
      <div className="admin-dashboard workspace-stack">
        <WorkspaceMetrics
          items={[
            { label: "Опубликованные статьи", value: stats.publishedCount },
            { label: "Черновики", value: stats.draftCount },
            {
              label: "Измеренные просмотры",
              value: stats.totalViews,
              detail: "За всё время",
            },
            {
              label: "Выпуски журнала",
              value:
                editions.status === "unavailable"
                  ? "—"
                  : editions.lookbooks.length,
            },
          ]}
        />
        <section
          className="overview-workbench"
          aria-label="Быстрые действия с предпросмотром"
        >
          <Link
            href={
              recent
                ? `/admin/articles/${recent.id}/edit`
                : "/admin/articles/create"
            }
            className="overview-preview-link"
          >
            <div className="overview-preview-media">
              <ArticleCoverImage
                coverImage={recent?.coverImage ?? null}
                placement="storyCard"
                alt=""
                sizes="320px"
                fallback={<FileCheck2 size={38} />}
              />
            </div>
            <div>
              <span>Статьи · {stats.draftCount} черновиков</span>
              <strong>{recent?.title || "Создать статью"}</strong>
              <small>
                {recent ? "Продолжить редактирование" : "Открыть редактор"}
              </small>
            </div>
          </Link>
          <Link
            href={
              campaign
                ? `/admin/advertising/${campaign.id}`
                : "/admin/advertising/new"
            }
            className="overview-preview-link"
          >
            <div className="overview-preview-media">
              {creative && creative.kind !== "video" ? (
                <Image
                  src={creative.fallbackUrl || creative.url}
                  alt=""
                  fill
                  sizes="320px"
                  unoptimized
                />
              ) : (
                <Megaphone size={38} />
              )}
            </div>
            <div>
              <span>Реклама · {advertising.campaigns.length} кампаний</span>
              <strong>{campaign?.data.name || "Новая кампания"}</strong>
              <small>
                {campaign?.data.advertiser || "Открыть настройки кампании"}
              </small>
            </div>
          </Link>
          <Link href="/admin/lookbook" className="overview-preview-link">
            <div className="overview-preview-media edition-preview">
              {edition?.coverUrl ? (
                <Image
                  src={edition.coverUrl}
                  alt=""
                  fill
                  sizes="240px"
                  unoptimized
                />
              ) : (
                <BookOpen size={38} />
              )}
            </div>
            <div>
              <span>Журнал</span>
              <strong>
                {edition ? getLookbookIssueLabel(edition) : "Загрузить выпуск"}
              </strong>
              <small>{editions.lookbooks.length} выпусков в архиве</small>
            </div>
          </Link>
          <Link href="/admin/site-layout" className="overview-preview-link">
            <div className="overview-layout-preview">
              {layout.state.draft.sections
                .filter((s) => s.enabled)
                .slice(0, 3)
                .map((s) => (
                  <LayoutThumbnail
                    key={s.id}
                    variant={s.variant}
                    surface={s.appearance.surface}
                  />
                ))}
            </div>
            <div>
              <span>Макет сайта</span>
              <strong>Настроить страницы</strong>
              <small>Композиция, шрифты и предпросмотр</small>
            </div>
          </Link>
        </section>
        {audience.physical.some((s) => s.status === "pending") && (
          <section
            className="overview-audience-preview"
            aria-label="Новые заявки"
          >
            <h2>Заявки на печатные экземпляры</h2>
            {audience.physical
              .filter((s) => s.status === "pending")
              .slice(0, 3)
              .map((s) => (
                <Link
                  key={s.id}
                  href={`/admin/subscriptions?channel=physical&q=${encodeURIComponent(s.email)}`}
                >
                  <strong>{getSubscriptionDisplayName(s)}</strong>
                  <span>
                    {s.copies || 0} экз. · {s.city || s.state}
                  </span>
                  <Pill tone="warning">Ожидает решения</Pill>
                </Link>
              ))}
          </section>
        )}
        <WorkspacePanel title="Следующие действия">
          <div className="overview-queue">
            <AdminDashboardRow href="/admin/articles?status=draft">
              <FileCheck2 size={19} />
              <span>
                Подготовить статьи<strong>{stats.draftCount} черновиков</strong>
              </span>
              <Pill tone="warning">В работу</Pill>
            </AdminDashboardRow>
            <AdminDashboardRow href="/admin/subscriptions?channel=physical&status=pending">
              <BookOpen size={19} />
              <span>
                Разобрать заявки
                <strong>{audience.stats.pending} ожидают решения</strong>
              </span>
              <Pill tone={audience.stats.pending ? "warning" : "neutral"}>
                Открыть
              </Pill>
            </AdminDashboardRow>
            <AdminDashboardRow href="/admin/distributors?delivery=prepare">
              <LayoutTemplate size={19} />
              <span>
                Подготовить доставку
                <strong>
                  {
                    audience.physical.filter(
                      (s) =>
                        s.status === "active" && s.deliveryStatus === "prepare",
                    ).length
                  }{" "}
                  адресов
                </strong>
              </span>
              <Pill tone="neutral">Доставка</Pill>
            </AdminDashboardRow>
            <AdminDashboardRow href="/admin/advertising?tab=calendar">
              <Megaphone size={19} />
              <span>
                Проверить рекламу
                <strong>
                  {
                    advertising.campaigns.filter(
                      (c) => effectiveStatus(c, new Date()) === "live",
                    ).length
                  }{" "}
                  кампаний в эфире
                </strong>
              </span>
              <Pill tone="success">Календарь</Pill>
            </AdminDashboardRow>
          </div>
        </WorkspacePanel>
        <div className="overview-shortcuts">
          <ButtonLink href="/admin/lookbook" variant="warm">
            <BookOpen size={16} />
            Загрузить выпуск
          </ButtonLink>
          <ButtonLink href="/admin/site-layout" variant="lavender">
            <LayoutTemplate size={16} />
            Макет сайта
          </ButtonLink>
          <ButtonLink href="/admin/advertising/new" variant="secondary">
            <Megaphone size={16} />
            Новая кампания
          </ButtonLink>
          <ButtonLink href="/admin/analytics" variant="ghost">
            Открыть аналитику
          </ButtonLink>
        </div>
        <div className="workspace-columns">
          <WorkspacePanel
            title="Продолжить редактирование"
            action={<TextLink href="/admin/articles">Все статьи</TextLink>}
          >
            <div className="workspace-recent">
              {stats.recentArticles.map((a) => (
                <AdminDashboardRow
                  key={a.id}
                  href={`/admin/articles/${a.id}/edit`}
                >
                  <span className="workspace-story-copy">
                    {a.title}
                    <small>
                      {a.category} · {a.author}
                    </small>
                  </span>
                  <Pill tone={a.status === "published" ? "success" : "warning"}>
                    {a.status === "published" ? "Опубликовано" : "Черновик"}
                  </Pill>
                </AdminDashboardRow>
              ))}
            </div>
            {!stats.recentArticles.length && (
              <div className="workspace-empty">
                <FileCheck2 aria-hidden="true" />
                <h3>Создайте первую статью</h3>
                <TextLink href="/admin/articles/create">
                  Создать черновик
                </TextLink>
              </div>
            )}
          </WorkspacePanel>
          <WorkspacePanel title="Проверка публикации">
            <div className="workspace-checks">
              <div>
                <LayoutTemplate aria-hidden="true" />
                <div>
                  <TextLink href="/admin/site-layout">Макет главной</TextLink>
                  <p>
                    {!layout.schemaReady
                      ? "Требуется настройка хранилища"
                      : layout.state.publishedAt
                        ? "Макет опубликован"
                        : "На сайте исходный макет"}
                  </p>
                </div>
                <Pill tone={!layout.schemaReady ? "warning" : "success"}>
                  {!layout.schemaReady ? "Настроить" : "На сайте"}
                </Pill>
              </div>
              <div>
                <BookOpen aria-hidden="true" />
                <div>
                  <TextLink href="/admin/lookbook">Выпуски журнала</TextLink>
                  <p>
                    {editions.status === "unavailable"
                      ? "Архив недоступен"
                      : missingCovers
                        ? `${missingCovers} обложек к подготовке`
                        : `${editions.lookbooks.length} выпусков в архиве`}
                  </p>
                </div>
                <Pill
                  tone={
                    editions.status === "unavailable" || missingCovers
                      ? "warning"
                      : "neutral"
                  }
                >
                  {editions.status === "unavailable" || missingCovers
                    ? "Проверить"
                    : "Готово"}
                </Pill>
              </div>
              <div>
                <FileCheck2 aria-hidden="true" />
                <div>
                  <TextLink href="/admin/content-review">
                    Проверка статей
                  </TextLink>
                  <p>Авторы, ссылки и изображения</p>
                </div>
              </div>
              <div>
                <Megaphone aria-hidden="true" />
                <div>
                  <TextLink href="/admin/advertising">Реклама</TextLink>
                  <p>Кампании и страницы</p>
                </div>
              </div>
            </div>
          </WorkspacePanel>
        </div>
      </div>
    </AdminLayout>
  );
}
