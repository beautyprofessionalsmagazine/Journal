"use client";
import { useRef, useState } from "react";
import { Button } from "@/shared/components/ui";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { MAX_ARTICLE_VIEWS } from "../lib/article-views";

/** Same two-source interaction as the library; unsaved articles commit with their form. */
export function ArticleDraftViews({ mode, manual, actual, disabled, error, onChange, onValidate }: {
  mode: "actual" | "manual"; manual: string; actual: number; disabled: boolean; error?: string;
  onChange: (mode: "actual" | "manual", manual: string) => void; onValidate: () => void;
}) {
  const [editing,setEditing]=useState(false);
  const before=useRef(manual);
  return <div className="article-editor-views">
    <div className="bpm-field-heading"><span className="bpm-field-label">Просмотры</span><HelpPopover title="Источник просмотров"><p>Факт считается всегда. Повторное нажатие «Вручную» открывает число внутри переключателя. Источник и число сохраняются вместе со статьёй. Escape отменяет ввод.</p></HelpPopover></div>
    <input type="hidden" name="viewCountMode" value={mode}/><input type="hidden" name="manualViews" value={manual}/>
    <div className="article-view-segments" role="group" aria-label="Источник счётчика">
      {(["actual","manual"] as const).map(source=><div className="article-view-segment" key={source} data-selected={mode===source} data-save={source==="manual"&&error?"error":"idle"}>
        <Button variant="ghost" className="article-view-source" disabled={disabled} aria-pressed={mode===source} onClick={()=>{
          if(source==="manual"&&mode==="manual"){before.current=manual;setEditing(true);}else{setEditing(false);onChange(source,manual);}
        }}><span>{source==="actual"?"Факт":"Вручную"}</span><strong style={source==="manual"&&editing?{visibility:"hidden"}:undefined}>{(source==="actual"?actual:Number(manual)||0).toLocaleString("ru-RU")}</strong></Button>
        {source==="manual"&&editing&&<input className="article-view-input" aria-label="Заданные просмотры" aria-invalid={!!error} autoFocus inputMode="numeric" autoComplete="off" value={manual} readOnly={disabled}
          onFocus={event=>event.currentTarget.select()}
          onChange={event=>onChange("manual",event.target.value)}
          onBlur={()=>{onValidate();if(/^\d+$/.test(manual)&&Number(manual)<=MAX_ARTICLE_VIEWS)setEditing(false);}}
          onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();onValidate();if(/^\d+$/.test(manual)&&Number(manual)<=MAX_ARTICLE_VIEWS)setEditing(false);}if(event.key==="Escape"){event.preventDefault();onChange(mode,before.current);setEditing(false);}}}/>} 
      </div>)}
    </div>
    {error&&<p className="article-view-error" role="alert">{error}</p>}
  </div>;
}
