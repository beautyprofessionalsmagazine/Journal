import {
  Minus,
  Plus,
  RectangleHorizontal,
  Rows3,
  Newspaper,
} from "lucide-react";
import { Button } from "@/shared/components/ui";
import { Checkbox } from "@/shared/components/ui/Checkbox";
import type { SitePageLayout, SectionConfig } from "../lib/registry";
import { canInsertAd } from "../lib/ad-gaps";
import "./ad-positions.css";

type Props = {
  layout: SitePageLayout;
  visible: SectionConfig[];
  locked: boolean;
  invalid: boolean;
  change: (patch: Partial<SitePageLayout>) => void;
};
export function AdPositions({
  layout,
  visible,
  locked,
  invalid,
  change,
}: Props) {
  const home = layout.pageKey === "home",
    article = layout.pageKey === "article";
  const header = layout.headerAd !== false,
    auto = layout.automaticAds !== false;
  const listing = layout.listingAd ?? layout.pageKey !== "articles";
  const count = layout.articleAdCount;
  const manual = visible.some((s) => s.type === "adPlacement");
  const label = home
    ? "После разделов"
    : article
      ? "Внутри статьи"
      : "После списка";
  const enabled = home ? auto : article ? count !== undefined : listing;
  const body = home
    ? visible.map(
        (section, i) =>
          section.type === "adPlacement" ||
          section.variant === "withAd" ||
          (auto && canInsertAd(section, visible[i + 1])),
      )
    : article
      ? Array.from(
          { length: Math.min(count ?? 0, 4) + 1 },
          (_, i) => i < (count ?? 0),
        )
      : [listing];
  return (
    <fieldset className="placement-map" disabled={locked}>
      <legend>Рекламные позиции</legend>
      <div className="placement-wire" aria-hidden="true">
        <i data-banner={header} />
        <strong>Velvet</strong>
        {body.map((banner, i) => (
          <div key={i}>
            <i />
            {banner && <i data-banner="true" />}
          </div>
        ))}
      </div>
      <div className="placement-controls">
        <label>
          <Checkbox
            checked={header}
            onChange={(e) => change({ headerAd: e.target.checked })}
          />
          <RectangleHorizontal size={16} />
          Над шапкой
        </label>
        <label>
          <Checkbox
            checked={enabled}
            onChange={(e) =>
              change(
                home
                  ? { automaticAds: e.target.checked }
                  : article
                    ? { articleAdCount: e.target.checked ? 1 : undefined }
                    : { listingAd: e.target.checked },
              )
            }
          />
          {article ? <Newspaper size={16} /> : <Rows3 size={16} />}
          {label}
        </label>
        {article && count !== undefined && (
          <div className="placement-count">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Меньше мест"
              disabled={count === 0}
              onClick={() => change({ articleAdCount: count - 1 })}
            >
              <Minus size={14} />
            </Button>
            <output>{count}</output>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Больше мест"
              onClick={() => change({ articleAdCount: count + 1 })}
            >
              <Plus size={14} />
            </Button>
          </div>
        )}
        <p>
          {home
            ? auto
              ? "Авто · " + body.filter(Boolean).length + " между разделами"
              : "Вручную · выберите промежуток ниже"
            : article
              ? count !== undefined
                ? "Для всех статей, где хватает места"
                : manual
                  ? "Только места макета"
                  : "По настройкам каждой статьи"
              : "Для этой страницы"}
        </p>
      </div>
      {invalid && (
        <p role="alert">
          Переместите рекламу между разделами без общей анимации.
        </p>
      )}
    </fieldset>
  );
}
