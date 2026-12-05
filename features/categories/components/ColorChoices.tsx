"use client";
import { Check } from "lucide-react";
import { Button } from "@/shared/components/ui";
import { categoryColors, colorInk } from "../lib/category-colors";
export function ColorChoices({ value, onChange, inherited, disabled = false, compact = false }: { value: string; onChange: (value: string) => void; inherited?: string; disabled?: boolean; compact?: boolean }) {
  const colors = [...new Set([...(inherited ? [inherited] : []), ...categoryColors])];
  return <div className={`color-choices ${compact ? "color-choices-compact" : ""}`}>
    {!compact && <div className="category-swatches">{colors.map((color,index) => <Button key={color} variant="ghost" size="icon" disabled={disabled}
      aria-label={inherited && index === 0 ? `Цвет категории ${color}` : `Цвет ${color}`} aria-pressed={value.toLowerCase() === color.toLowerCase()}
      style={{background:color,color:colorInk(color)}} onClick={() => onChange(inherited && index === 0 ? "" : color)}>
      {value.toLowerCase() === color.toLowerCase() && <Check size={18} />}
    </Button>)}</div>}
    <label className="custom-color-control"><span>{compact ? "Цвет" : "Произвольный RGB цвет"}</span><input type="color" value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} />{!compact && <code>{value.toUpperCase()}</code>}</label>
  </div>;
}
