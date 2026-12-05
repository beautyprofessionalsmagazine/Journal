"use client";
import { useState } from "react";
import type { TrafficDay } from "../server/queries";
export function TrafficChart({ series }: { series: TrafficDay[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const max = Math.max(4, ...series.flatMap((d) => [d.views, d.previous]));
  const x = (i: number) => 48 + (i / Math.max(1, series.length - 1)) * 804,
    y = (n: number) => 228 - (n / max) * 188;
  const line = (key: "views" | "previous") =>
    series.map((d, i) => `${i ? "L" : "M"}${x(i)},${y(d[key])}`).join(" ");
  const current = selected === null ? null : series[selected];
  const date = (v: string) =>
    new Date(v + "T12:00:00Z").toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
    });
  return (
    <div className="traffic-chart">
      <div className="traffic-legend">
        <span>
          <i />
          Выбранный период
        </span>
        <span>
          <i />
          Предыдущий период
        </span>
        <output aria-live="polite">
          {current
            ? `${date(current.day)} · ${current.views} открытий · ранее ${current.previous}`
            : "Наведите на график или используйте ← →"}
        </output>
      </div>
      <svg
        viewBox="0 0 880 270"
        role="img"
        aria-label="Открытия по дням. Стрелки влево и вправо выбирают день."
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            setSelected((i) =>
              Math.max(
                0,
                Math.min(
                  series.length - 1,
                  (i ?? 0) + (e.key === "ArrowRight" ? 1 : -1),
                ),
              ),
            );
          }
        }}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setSelected(
            Math.max(
              0,
              Math.min(
                series.length - 1,
                Math.round(
                  ((((e.clientX - box.left) / box.width) * 880 - 48) / 804) *
                    (series.length - 1),
                ),
              ),
            ),
          );
        }}
        onPointerLeave={() => setSelected(null)}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((r) => (
          <g key={r}>
            <line
              x1="48"
              x2="852"
              y1={y(max * r)}
              y2={y(max * r)}
              stroke="#222"
              strokeOpacity=".12"
            />
            <text x="36" y={y(max * r) + 4} textAnchor="end">
              {Math.round(max * r)}
            </text>
          </g>
        ))}
        <path
          d={`${line("views")} L852,228 L48,228 Z`}
          fill="var(--velvet-200)"
          opacity=".35"
        />
        <path
          d={line("previous")}
          fill="none"
          stroke="var(--olive-500)"
          strokeWidth="2"
          strokeDasharray="5 5"
        />
        <path d={line("views")} fill="none" stroke="var(--velvet-500)" strokeWidth="3" />
        {[0, Math.floor((series.length - 1) / 2), series.length - 1].map(
          (i, j) => (
            <text
              key={j}
              x={x(i)}
              y="253"
              textAnchor={j === 0 ? "start" : j === 2 ? "end" : "middle"}
            >
              {series[i] ? date(series[i].day) : ""}
            </text>
          ),
        )}
        {current && selected !== null && (
          <g>
            <line
              x1={x(selected)}
              x2={x(selected)}
              y1="30"
              y2="228"
              stroke="var(--velvet-500)"
              strokeDasharray="3 3"
            />
            <circle
              cx={x(selected)}
              cy={y(current.views)}
              r="5"
              fill="var(--velvet-500)"
              stroke="white"
              strokeWidth="2"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
