"use client";
import { useRef, useState, useTransition } from "react";
import { Plus, X } from "lucide-react";
import { Button, ConfirmDialog, FormField } from "@/shared/components/ui";
import { HelpPopover } from "@/shared/components/ui/HelpPopover";
import { categoryColors } from "../lib/category-colors";
import { CategoryPill } from "./CategoryPill";
import { ColorChoices } from "./ColorChoices";
import { saveCategorySettings } from "../server/category-actions";
import type { CategorySettingsValue } from "../types/category-settings";

export function CategorySettings({initial}: {initial: CategorySettingsValue[]}) {
  const [rows,setRows]=useState(initial), [saved,setSaved]=useState(initial);
  const [selected,setSelected]=useState(0), [child,setChild]=useState<string|null>(null);
  const [query,setQuery]=useState("");
  const [creating,setCreating]=useState<"category"|"subcategory"|null>(null);
  const [name,setName]=useState(""), [newColor,setNewColor]=useState<string>(categoryColors[0]);
  const [remove,setRemove]=useState<string|null>(null);
  const [feedback,setFeedback]=useState<"idle"|"success"|"error">("idle");
  const [message,setMessage]=useState("");
  const [pending,start]=useTransition();
  const busy=useRef(false);
  const row=rows[selected];
  const dirty=!!row && JSON.stringify(row)!==JSON.stringify(saved.find(r=>r.name===row.name));
  const color=child ? row.subcategoryColors[child] || row.color : row?.color;
  const matches=(text:string)=>text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
  function patch(value:Partial<CategorySettingsValue>) {
    setRows(previous=>previous.map((r,i)=>i===selected?{...r,...value}:r));setFeedback("idle");setMessage("");
  }
  function chooseColor(value:string) {
    if(!child) patch({color:value});
    else { const colors={...row.subcategoryColors}; if(value) colors[child]=value; else delete colors[child]; patch({subcategoryColors:colors}); }
  }
  function openCreator(kind:"category"|"subcategory") {setCreating(kind);setName("");setNewColor(kind==="subcategory"?row.color:categoryColors[0]);setFeedback("idle");setMessage("");}
  function save(value:CategorySettingsValue,added=false) {
    if(busy.current)return;busy.current=true;setFeedback("idle");setMessage("");
    start(async()=>{try{
      const result=await saveCategorySettings(value);
      if(result.error){setFeedback("error");setMessage(result.error);return;}
      setSaved(previous=>[...previous.filter(r=>r.name!==value.name),value]);
      if(added){setRows(previous=>[...previous,value]);setSelected(rows.length);setChild(null);setCreating(null);setQuery("");}
      setFeedback("success");setMessage("Сохранено");
    }catch{setFeedback("error");setMessage("Не удалось сохранить. Повторите попытку.");}finally{busy.current=false;}});
  }
  const duplicate=creating==="category" ? rows.some(r=>r.name.toLocaleLowerCase()===name.trim().toLocaleLowerCase()) : row?.subcategories.some(t=>t.toLocaleLowerCase()===name.trim().toLocaleLowerCase());
  function creator(kind:"category"|"subcategory") {
    return <div className="category-inline-create" data-open={creating===kind}>
      {creating!==kind ? <Button variant="secondary" disabled={pending || (kind==="subcategory" && row.subcategories.length>=40)} onClick={()=>openCreator(kind)}><Plus size={16}/>{kind==="category"?"Новая категория":"Добавить подкатегорию"}</Button> :
      <form className="category-inline-fields" onSubmit={event=>{
        event.preventDefault();if(!name.trim()||duplicate)return;
        if(kind==="category")save({name:name.trim(),color:newColor,subcategories:[],subcategoryColors:{}},true);
        else {const title=name.trim();patch({subcategories:[...row.subcategories,title],subcategoryColors:{...row.subcategoryColors,...(newColor!==row.color?{[title]:newColor}:{})}});setChild(title);setCreating(null);setQuery("");}
      }}>
        <FormField id={`new-${kind}`} label={kind==="category"?"Название категории":"Название подкатегории"}>
          <input id={`new-${kind}`} className="input-control" autoFocus required maxLength={60} value={name} disabled={pending} onChange={event=>setName(event.target.value)} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setCreating(null);}}}/>
        </FormField>
        <ColorChoices compact value={newColor} onChange={setNewColor} disabled={pending}/>
        <Button type="submit" disabled={!name.trim()||duplicate||pending} isLoading={pending} loadingLabel="Сохранение" feedback={feedback} feedbackLabel={message}>Добавить</Button>
        <Button variant="ghost" size="icon" aria-label="Отменить добавление" onClick={()=>{setCreating(null);setFeedback("idle");}} disabled={pending}><X size={16}/></Button>
        {duplicate && <span role="alert" className="inline-field-error">Такое название уже есть.</span>}
      </form>}
    </div>;
  }
  return <div className="category-settings category-ribbon-workspace">
    <div className="category-toolbar"><FormField id="category-search" label="Найти категорию или подкатегорию"><input id="category-search" className="input-control" type="search" value={query} onChange={event=>setQuery(event.target.value)}/></FormField>{creator("category")}</div>
    {feedback==="error" && <p role="alert" className="interaction-feedback is-error">{message}</p>}
    <nav className="category-ribbon" aria-label="Категории">{rows.map((r,i)=>(matches(r.name)||r.subcategories.some(matches))&&<Button variant="ghost" key={r.name} disabled={pending} aria-pressed={selected===i} onClick={()=>{setSelected(i);setChild(null);setCreating(null);setFeedback("idle");}}><span className="category-color-chip" style={{background:r.color}} aria-hidden="true"/><strong>{r.name}</strong></Button>)}</nav>
    {!rows.some(r=>matches(r.name)||r.subcategories.some(matches)) && <p className="workspace-note">Категории не найдены. Измените поиск.</p>}
    {row && <section className="workspace-panel category-detail">
      <header className="workspace-panel-heading"><div className="category-detail-title"><span className="category-color-chip" style={{background:row.color}} aria-hidden="true"/><h2>{row.name}</h2></div>
        <div className="category-save"><HelpPopover title="Сохранение категории"><p>Изменения цвета и подкатегорий применяются после сохранения. Теги существующих статей сохраняются.</p></HelpPopover>
          <Button disabled={pending||!dirty} isLoading={pending} loadingLabel="Сохранение" feedback={creating?"idle":feedback} feedbackLabel={message} onClick={()=>save(row)}>{feedback==="success"&&!dirty?"Сохранено":"Сохранить"}</Button>
        </div>
      </header>
      <div className="category-detail-body"><section className="category-children" aria-label="Подкатегории">
        <div className="category-children-heading"><h3>Подкатегории</h3>{creator("subcategory")}</div>
        <ul>{row.subcategories.filter(t=>matches(row.name)||matches(t)).map(t=><li key={t} data-selected={child===t}>
          <Button variant="text" aria-pressed={child===t} disabled={pending} onClick={()=>setChild(t)}><span className="category-color-chip" style={{background:row.subcategoryColors[t]||row.color}} aria-hidden="true"/>{t}</Button>
          <HelpPopover title={`Цвет: ${t}`}><p>{row.subcategoryColors[t]?"Используется свой цвет.":"Цвет наследуется от категории."}</p></HelpPopover>
          <Button variant="ghost" size="icon" disabled={pending} aria-label={`Убрать ${t} из списка`} onClick={()=>setRemove(t)}><X size={15}/></Button>
        </li>)}</ul>
        {!row.subcategories.length&&<p className="workspace-note">Подкатегорий пока нет.</p>}
      </section><aside className="category-color-studio" aria-label="Цвет категории или подкатегории">
        <div className="color-studio-heading"><Button variant="text" onClick={()=>setChild(null)} aria-pressed={child===null}>{row.name}</Button><CategoryPill name={child||row.name} color={color}/></div>
        {child&&<h3>{child}</h3>}
        <fieldset disabled={pending}><legend>{child?"Цвет подкатегории":"Цвет категории"}</legend><ColorChoices value={color} inherited={child?row.color:undefined} onChange={chooseColor} disabled={pending}/></fieldset>
      </aside></div>
    </section>}
    <ConfirmDialog locale="ru" open={!!remove} title="Убрать подкатегорию?" description={`«${remove||""}» будет убрана из настроек после сохранения. Теги существующих статей сохранятся.`} confirmLabel="Убрать из списка" cancelLabel="Отмена" onCancel={()=>setRemove(null)} onConfirm={()=>{const colors={...row.subcategoryColors};delete colors[remove!];patch({subcategories:row.subcategories.filter(t=>t!==remove),subcategoryColors:colors});if(child===remove)setChild(null);setRemove(null);}}/>
  </div>;
}
