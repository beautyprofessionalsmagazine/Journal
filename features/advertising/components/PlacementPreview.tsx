"use client";
import { Button } from "@/shared/components/ui";
import { AssetPreview } from "./AssetPreview";
import { compatible, type Asset, type CampaignInput } from "../lib/model";
import type { AdSlot } from "../lib/dashboard";
export function PlacementPreview({
  data,
  assets,
  slots,
  page,
  width,
  automatic,
  disabled,
  onPage,
  onToggle,
}: {
  data: CampaignInput;
  assets: Asset[];
  slots: AdSlot[];
  page: string;
  width: number;
  automatic: boolean;
  disabled: boolean;
  onPage: (page: string) => void;
  onToggle: (slot: string) => void;
}) {
  const positions = slots.filter(
    (s) =>
      s.value === "top" ||
      (page === "home"
        ? s.value.startsWith("home:")
        : page === "article"
          ? s.value.startsWith("article:")
          : false),
  );
  const asset = assets.find(
    (a) =>
      a.id ===
      (width === 375
        ? data.mobileAssetId || data.desktopAssetId
        : data.desktopAssetId),
  );
  const active = data.pages.includes(page as CampaignInput["pages"][number]);
  const available = positions.filter(
    (s) => s.available && compatible(data.format, s.value),
  );
  function position(slot: AdSlot) {
    if (!compatible(data.format, slot.value)) return null;
    const selected = active && data.slots.includes(slot.value);
    return (
      <div
        key={slot.value}
        className={`ad-preview-position${selected ? " is-selected" : ""}`}
      >
        <div>
          <span>
            {slot.label}
            <small>
              {slot.available
                ? `Кампаний: ${slot.count}`
                : "Недоступно в опубликованном макете"}
            </small>
          </span>
          <Button
            size="sm"
            variant={selected ? "primary" : "tertiary"}
            disabled={disabled || automatic || !active || !slot.available}
            aria-label={`${selected ? "Убрать" : "Выбрать"}: ${slot.label}`}
            aria-pressed={selected}
            onClick={() => onToggle(slot.value)}
          >
            {automatic && selected
              ? "Автовыбор"
              : selected
                ? "Убрать"
                : "+ Выбрать"}
          </Button>
        </div>
        {selected && (
          <div className="ad-preview-creative">
            <small>
              {data.paid ? "Реклама" : "Материал"} · возможное место
            </small>
            <AssetPreview
              key={asset?.id}
              asset={asset}
              poster={assets.find((a) => a.id === data.posterAssetId)}
            />
            <span>{data.cta || "Подробнее"}</span>
          </div>
        )}
      </div>
    );
  }
  return (
    <>
      <p className="ad-note">Схема сайта · текущие изменения</p>
      <div className="ad-preview-tabs">
        {[
          ["home", "Главная"],
          ["article", "Статьи"],
          ["category", "Категории"],
          ["other", "Другие страницы"],
        ].map(([value, label]) => (
          <Button
            key={value}
            size="sm"
            variant="tertiary"
            aria-pressed={page === value}
            onClick={() => onPage(value)}
          >
            {label}
            {data.pages.includes(value as CampaignInput["pages"][number])
              ? " ✓"
              : ""}
          </Button>
        ))}
      </div>
      <p className="ad-note">
        {active
          ? `Доступных мест: ${available.length}. На странице показывается не более одного объявления кампании.`
          : "Этот тип страницы не выбран в настройках аудитории."}
      </p>
      <div
        className={`ad-site-schematic ${width === 375 ? "is-mobile" : ""}`}
        role="region"
        aria-label="Интерактивная схема размещения"
        tabIndex={0}
      >
        {positions.filter((s) => s.value === "top").map(position)}
        <div className="ad-schematic-masthead">
          Beauty<small>PROFESSIONALS</small>
        </div>
        {positions
          .filter((s) => s.value !== "top")
          .map((slot) => (
            <div key={slot.value}>
              <div className="ad-schematic-section">
                <span>{slot.label.replace(/^После /, "Раздел: ")}</span>
                <div aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
              {position(slot)}
            </div>
          ))}
        {positions.length === 1 && (
          <div className="ad-schematic-section">
            <span>
              {page === "category"
                ? "Материалы категории"
                : "Содержимое страницы"}
            </span>
            <div aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <p className="ad-note">
              На этих страницах доступен блок над шапкой.
            </p>
          </div>
        )}
      </div>
    </>
  );
}
