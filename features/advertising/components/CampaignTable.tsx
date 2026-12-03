"use client";
import { Eye, Pencil } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  Pill,
  PillSelect,
  TextLink,
} from "@/shared/components/ui";
import {
  campaignChanged,
  campaignDisplay,
  editorUrl,
  FORMAT_LABELS,
  utcLabel,
  type AdSlot,
} from "../lib/dashboard";
import {
  campaignReadiness,
  effectiveStatus,
  type Asset,
  type Campaign,
} from "../lib/model";
import { mutateCampaignAction } from "../server/actions";
import { adMessage, statusLabels, campaignStatusTone } from "../lib/labels";
import { AssetPreview } from "./AssetPreview";

export function CampaignStatus({ status }: { status: string }) {
  return (
    <Pill tone={campaignStatusTone(status)}>
      {statusLabels[status] || status}
    </Pill>
  );
}
export function CampaignTable({
  campaigns,
  assets,
  now,
  returnTo,
}: {
  campaigns: Campaign[];
  assets: Asset[];
  slots: AdSlot[];
  now: string;
  returnTo: string;
}) {
  const [selectedId, setSelectedId] = useState(campaigns[0]?.id);
  const selected = campaigns.find((c) => c.id === selectedId) || campaigns[0];
  if (!selected)
    return (
      <div className="ad-empty">
        <h3>Кампании не найдены</h3>
        <p>Создайте черновик или сбросьте фильтры.</p>
        <ButtonLink variant="secondary" href="/admin/advertising">
          Сбросить фильтры
        </ButtonLink>
      </div>
    );
  return (
    <div className="ad-campaign-dashboard">
      <div
        className="ad-table-scroll"
        role="region"
        aria-label="Кампании"
        tabIndex={0}
      >
        <table className="ad-table">
          <thead>
            <tr>
              <th scope="col">Кампания / рекламодатель</th>
              <th scope="col">Статус</th>
              <th scope="col">Период · UTC</th>
              <th scope="col">Размещение</th>
              <th scope="col">Приоритет</th>
              <th scope="col">Действия</th>
            </tr>
          </thead>
          <tbody>
            {campaigns.map((c) => {
              const draft = c.draft || c.data,
                display = campaignDisplay(c),
                status = effectiveStatus(c, new Date(now));
              return (
                <tr
                  key={c.id}
                  data-campaign-row={c.id}
                  data-selected={selected.id === c.id}
                  onClick={(event) => {
                    if (
                      !(event.target as HTMLElement).closest(
                        "a,button,input,[role=combobox]",
                      )
                    )
                      setSelectedId(c.id);
                  }}
                >
                  <td>
                    <div className="ad-campaign-name">
                      <AssetPreview
                        key={draft.desktopAssetId}
                        asset={assets.find(
                          (a) => a.id === draft.desktopAssetId,
                        )}
                        poster={assets.find(
                          (a) => a.id === draft.posterAssetId,
                        )}
                        compact
                      />
                      <div>
                        <TextLink href={editorUrl(c.id, returnTo)}>
                          {draft.name}
                        </TextLink>
                        <small>{draft.advertiser}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    <CampaignStatusMenu
                      key={c.id}
                      campaign={c}
                      assets={assets}
                      now={now}
                      returnTo={returnTo}
                    />
                    {campaignChanged(c) && (
                      <small>Есть неопубликованные изменения</small>
                    )}
                  </td>
                  <td>
                    <time dateTime={display.startsAt}>
                      {utcLabel(display.startsAt)}
                    </time>
                    <small>
                      {display.endsAt
                        ? utcLabel(display.endsAt)
                        : "Без окончания"}
                    </small>
                  </td>
                  <td>
                    {FORMAT_LABELS[display.format]}
                    <small>
                      {display.pages
                        .map(
                          (p) =>
                            ({
                              home: "Главная",
                              category: "Категории",
                              article: "Статьи",
                              other: "Другие страницы",
                            })[p],
                        )
                        .join(" · ") || "Не выбрано"}
                    </small>
                  </td>
                  <td className="ad-priority">{display.priority}</td>
                  <td>
                    <div className="ad-row-actions">
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Предпросмотр: ${draft.name}`}
                        aria-pressed={selected.id === c.id}
                        onClick={() => {
                          setSelectedId(c.id);
                          requestAnimationFrame(() =>
                            document.getElementById("ad-inspector")?.focus(),
                          );
                        }}
                      >
                        <Eye size={17} aria-hidden="true" />
                      </Button>
                      <ButtonLink
                        size="icon"
                        variant="ghost"
                        href={editorUrl(c.id, returnTo)}
                        aria-label={`Редактировать: ${draft.name}`}
                      >
                        <Pencil size={17} aria-hidden="true" />
                      </ButtonLink>
                    </div>
                    <span className="sr-only">{statusLabels[status]}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <CampaignInspector
        key={selected.id}
        campaign={selected}
        assets={assets}
        now={now}
        returnTo={returnTo}
      />
    </div>
  );
}
const pageLabels = {
  home: "Главная",
  category: "Категории",
  article: "Статьи",
  other: "Другие страницы",
};
function CampaignInspector({
  campaign,
  assets,
  now,
  returnTo,
}: {
  campaign: Campaign;
  assets: Asset[];
  now: string;
  returnTo: string;
}) {
  const [version, setVersion] = useState<"saved" | "live">("saved");
  const data =
    version === "saved" ? campaign.draft || campaign.data : campaign.data;
  const published = campaign.state !== "draft";
  return (
    <aside
      className="ad-panel ad-inspector"
      id="ad-inspector"
      tabIndex={-1}
      aria-label="Предпросмотр кампании"
    >
      <header className="ad-section-heading">
        <h3>Предпросмотр</h3>
        <small>
          {version === "saved"
            ? "Сохранённый материал"
            : "Опубликованный материал"}
        </small>
      </header>
      <div
        className="ad-preview-versions"
        role="group"
        aria-label="Версия материала"
      >
        <Button
          variant="tertiary"
          size="sm"
          aria-pressed={version === "saved"}
          onClick={() => setVersion("saved")}
        >
          Сохранённый
        </Button>
        <Button
          variant="tertiary"
          size="sm"
          disabled={!published}
          aria-pressed={version === "live"}
          onClick={() => setVersion("live")}
        >
          Опубликованный
        </Button>
      </div>
      <div className="ad-inspector-art">
        <AssetPreview
          key={`${data.desktopAssetId}-${data.posterAssetId}`}
          asset={assets.find((a) => a.id === data.desktopAssetId)}
          poster={assets.find((a) => a.id === data.posterAssetId)}
        />
        <span>{FORMAT_LABELS[data.format]}</span>
      </div>
      <div>
        <h2>{data.name}</h2>
        <p className="ad-muted">{data.advertiser}</p>
      </div>
      <CampaignStatus status={effectiveStatus(campaign, new Date(now))} />
      {campaignChanged(campaign) && (
        <p className="ad-note">
          Есть неопубликованные изменения. На сайте используется опубликованная
          версия.
        </p>
      )}
      {!published && <p className="ad-note">Кампания ещё не опубликована.</p>}
      <dl className="ad-details">
        <div className="ad-detail-wide">
          <dt>Размещение</dt>
          <dd>
            {data.pages.map((p) => pageLabels[p]).join(" · ") || "Не выбрано"}
          </dd>
        </div>
        <div>
          <dt>Начало · UTC</dt>
          <dd>{utcLabel(data.startsAt)}</dd>
        </div>
        <div>
          <dt>Окончание · UTC</dt>
          <dd>{data.endsAt ? utcLabel(data.endsAt) : "Без окончания"}</dd>
        </div>
        <div>
          <dt>Приоритет</dt>
          <dd>{data.priority}</dd>
        </div>
        <div>
          <dt>Формат</dt>
          <dd>{FORMAT_LABELS[data.format]}</dd>
        </div>
      </dl>
      <details className="ad-saved-page-links">
        <summary>Сохранённый материал на странице</summary>
        <nav aria-label="Страницы предпросмотра">
          {(campaign.draft || campaign.data).pages
            .filter((p) => p !== "other")
            .map((p) => (
              <TextLink
                key={p}
                href={`/admin/advertising/preview?id=${campaign.id}&page=${p}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                {pageLabels[p]}
                <span className="sr-only"> — открывается в новой вкладке</span>
              </TextLink>
            ))}
        </nav>
      </details>
      <ButtonLink href={editorUrl(campaign.id, returnTo)}>
        Редактировать кампанию
      </ButtonLink>
    </aside>
  );
}
function CampaignStatusMenu({
  campaign,
  assets,
  now,
  returnTo,
}: {
  campaign: Campaign;
  assets: Asset[];
  now: string;
  returnTo: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [confirm, setConfirm] = useState<"publish" | "archive" | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const status = effectiveStatus(campaign, new Date(now));
  const ready =
    !campaignReadiness(campaign.draft || campaign.data, assets).length &&
    !(
      campaign.data.endsAt &&
      Date.parse(campaign.data.endsAt) <= Date.parse(now)
    );
  const options = [
    {
      value: "current",
      label: statusLabels[status] || status,
    },
    { value: "edit", label: "Редактировать кампанию" },
  ];
  if (campaign.state === "active")
    options.push({ value: "pause", label: "Приостановить" });
  if (["draft", "paused"].includes(campaign.state) && ready)
    options.push({ value: "publish", label: "Опубликовать / запланировать" });
  options.push({ value: "duplicate", label: "Дублировать в черновик" });
  if (campaign.state !== "archived")
    options.push({ value: "archive", label: "Архивировать кампанию" });
  function run(kind: "publish" | "pause" | "archive" | "duplicate") {
    if (pending) return;
    setError("");
    setMessage("");
    startTransition(async () => {
      try {
        const result = await mutateCampaignAction({
          kind,
          id: campaign.id,
          version: campaign.version,
        });
        if (result.error) setError(adMessage(result.error));
        else {
          setConfirm(null);
          setMessage(adMessage(result.message || "Кампания обновлена."));
          if (kind === "duplicate" && result.campaign)
            router.push(editorUrl(result.campaign.id, returnTo));
          router.refresh();
        }
      } catch {
        setError(
          "Соединение прервано. Обновите страницу и проверьте состояние кампании перед повторной попыткой.",
        );
      }
    });
  }
  return (
    <div className="ad-status-control">
      <PillSelect
        tone={campaignStatusTone(status)}
        ariaLabel={`Статус: ${(campaign.draft || campaign.data).name}`}
        value="current"
        disabled={pending}
        options={options}
        onChange={(value) => {
          if (value === "edit") router.push(editorUrl(campaign.id, returnTo));
          else if (value === "publish" || value === "archive")
            setConfirm(value);
          else if (value === "pause" || value === "duplicate") run(value);
        }}
      />
      {error && <p role="alert">{error}</p>}
      {message && <p role="status">{message}</p>}
      <ConfirmDialog
        locale="ru"
        loadingLabel="Сохранение…"
        open={!!confirm}
        title={
          confirm === "publish"
            ? "Опубликовать кампанию?"
            : "Архивировать кампанию?"
        }
        description={
          confirm === "publish"
            ? `Опубликовать сохранённый черновик «${(campaign.draft || campaign.data).name}»? Действуют расписание UTC, аудитория и ограничения страницы.`
            : `Прекратить новые показы «${campaign.data.name}»? Материалы и история сохранятся.`
        }
        confirmLabel={
          confirm === "publish"
            ? "Опубликовать / запланировать"
            : "Архивировать кампанию"
        }
        cancelLabel="Отмена"
        intent={confirm === "publish" ? "primary" : "destructive"}
        isPending={pending}
        error={error}
        onCancel={() => setConfirm(null)}
        onConfirm={() => run(confirm!)}
      />
    </div>
  );
}
