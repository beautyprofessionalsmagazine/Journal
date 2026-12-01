"use client";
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
  slots,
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
  const selectedData = selected.draft || selected.data;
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
              <th scope="col">
                <span className="sr-only">Предпросмотр</span>
              </th>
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
                  onPointerEnter={() => setSelectedId(c.id)}
                  onFocus={() => setSelectedId(c.id)}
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
                      {display.slots
                        .map(
                          (s) => slots.find((x) => x.value === s)?.label || s,
                        )
                        .join("; ") || "Не выбрано"}
                    </small>
                  </td>
                  <td className="ad-priority">{display.priority}</td>
                  <td>
                    <Button
                      size="sm"
                      variant="text"
                      aria-label={`Предпросмотр: ${draft.name}`}
                      aria-pressed={selected.id === c.id}
                      onClick={() => {
                        setSelectedId(c.id);
                        document.getElementById("ad-inspector")?.focus();
                      }}
                    >
                      Предпросмотр
                    </Button>
                    <span className="sr-only">{statusLabels[status]}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <aside
        className="ad-panel ad-inspector"
        id="ad-inspector"
        tabIndex={-1}
        aria-label="Предпросмотр кампании"
      >
        <header className="ad-section-heading">
          <h3>Предпросмотр</h3>
          <small>Сохранённый материал</small>
        </header>
        <AssetPreview
          key={selectedData.desktopAssetId}
          asset={assets.find((a) => a.id === selectedData.desktopAssetId)}
          poster={assets.find((a) => a.id === selectedData.posterAssetId)}
        />
        <CampaignStatus status={effectiveStatus(selected, new Date(now))} />
        <h2>{selectedData.name}</h2>
        <p className="ad-muted">{selectedData.advertiser}</p>
        {campaignChanged(selected) && (
          <p className="ad-note">
            Показан сохранённый черновик. На сайте используется опубликованная
            версия.
          </p>
        )}
        <dl className="ad-details">
          <div>
            <dt>Размещение</dt>
            <dd>
              {campaignDisplay(selected)
                .slots.map((s) => slots.find((x) => x.value === s)?.label || s)
                .join("; ") || "Не выбрано"}
            </dd>
          </div>
          <div>
            <dt>Приоритет</dt>
            <dd>{campaignDisplay(selected).priority}</dd>
          </div>
          <div>
            <dt>Начало · UTC</dt>
            <dd>{utcLabel(campaignDisplay(selected).startsAt)}</dd>
          </div>
        </dl>
        <ButtonLink href={editorUrl(selected.id, returnTo)}>
          Редактировать кампанию
        </ButtonLink>
        <p className="ad-note">
          Наведите на строку или выберите «Предпросмотр», чтобы посмотреть
          кампанию.
        </p>
      </aside>
    </div>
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
