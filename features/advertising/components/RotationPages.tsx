import { File, FileText, House, Repeat, Tags } from "lucide-react";
import { ButtonLink } from "@/shared/components/ui";
import {
  MAX_ADS_PER_PAGE,
  loopSeconds,
  turnAt,
  type Campaign,
  type Asset,
} from "../lib/model";
import { Diagram, Thumb } from "./RotationControls";

type Props = { loop: Campaign[]; assets: Asset[] };
export function Timeline({ loop, assets }: Props) {
  const total = loopSeconds(loop);
  if (!total) return <div className="empty">Ротация пуста</div>;
  const tick = Math.ceil(total / 100) * 10;
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Один круг ротации</h2>
        <span className="tag">
          <Repeat size={12} />
          Круг {total} сек · ≈ {Math.floor(3600 / total)} кругов в час
        </span>
      </div>
      <div className="panel-pad loopline">
        <div className="ll-ticks">
          {Array.from({ length: Math.ceil(total / tick) }, (_, i) => (
            <span key={i} style={{ left: ((i * tick) / total) * 100 + "%" }}>
              {i * tick} с
            </span>
          ))}
          <span style={{ left: "100%" }}>{total} с</span>
        </div>
        {loop.map(({ id, data }, i) => {
          const start = loopSeconds(loop.slice(0, i)),
            seconds = data.rotationSeconds;
          return (
            <div key={id} className="ll-row">
              <div className="ll-name">
                <Thumb data={data} assets={assets} />
                <span className="stack compact min-w-0">
                  <span className="camp-name ell">{data.name}</span>
                  <span className="meta">
                    {seconds} сек · ≈ {Math.round((seconds / total) * 100)}%
                  </span>
                </span>
              </div>
              <div className="ll-track">
                <span
                  className={"ll-bar s" + (i % 4)}
                  style={{
                    left: (start / total) * 100 + "%",
                    width: (seconds / total) * 100 + "%",
                  }}
                >
                  {start}–{start + seconds} с
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
export function Placements({
  loop,
  assets,
  home,
  now,
}: Props & { home: string[]; now: number }) {
  const current =
    loop[
      turnAt(
        loop.map((c) => c.data.rotationSeconds),
        now,
      ).index
    ];
  const pages = [
    [
      House,
      "Главная",
      home
        .slice(0, MAX_ADS_PER_PAGE)
        .map((s, i) =>
          s === "top"
            ? "top"
            : i === 1 && !home.includes("top")
              ? "article"
              : "section",
        ),
    ],
    [FileText, "Статья", ["top", "article"]],
    [Tags, "Категория", ["top", "section"]],
    [File, "Другие", ["top"]],
  ] as const;
  return (
    <div className="stack">
      <div className="panel panel-pad row wrap">
        <span className="sec-ico">
          <Repeat size={18} />
        </span>
        <div className="grow">
          <div className="eyebrow">Во всех местах — одна ротация</div>
          <div className="camp-name">
            Круг {loopSeconds(loop)} сек · Кампаний в ротации — {loop.length}
          </div>
        </div>
        <span className="tag ok">Автоматически · везде</span>
        <ButtonLink variant="secondary" href="/admin/advertising">
          <Repeat size={15} />
          Ротация
        </ButtonLink>
      </div>
      <div className="placement-pages">
        {pages.map(([Icon, label, slots]) => (
          <div key={label} className="panel panel-pad stack">
            <div className="row">
              <Icon size={18} />
              <h2>{label}</h2>
              <span className="count ml-auto">
                {slots.length}{" "}
                {slots.length === 1 ? "место" : slots.length ? "места" : "мест"}
              </span>
            </div>
            {current && (
              <Diagram assets={assets} data={current.data} slots={[...slots]} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
