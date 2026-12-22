"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { useState } from "react";
import { ArrowLeft, Plus, Trash2, Check, Save } from "lucide-react";
import { sheetyApi } from "@/lib/api";
import type { MenuItem, MenuDetails } from "@/types";
import { ModalPortal } from "@/components/common/ModalPortal";
import { MenuImagePicker } from "./MenuImagePicker";
const COLOR_OPTIONS = [
  { name: "Cream", value: "bg-[#F8F5F2]" },
  { name: "Matcha", value: "bg-[#E7F0DC]" },
  { name: "Thai Tea", value: "bg-[#FFEDD5]" },
  { name: "Latte", value: "bg-[#F5E6D3]" },
  { name: "Cocoa", value: "bg-[#A68A7D] text-white" },
  { name: "Espresso", value: "bg-[#2D2424] text-white" },
  { name: "Berry", value: "bg-[#FDE2E4]" },
  { name: "Lemon", value: "bg-[#FEF9C3]" },
  { name: "Mint", value: "bg-[#D1FAE5]" },
  { name: "Sky", value: "bg-[#E0F2FE]" },
  { name: "Lavender", value: "bg-[#EDE9FE]" },
  { name: "Honey", value: "bg-[#FEF3C7]" },
  { name: "Rose", value: "bg-[#FFE4E6]" },
  { name: "Charcoal", value: "bg-[#4B5563] text-white" },
  { name: "Midnight", value: "bg-[#111827] text-white" },
];


const SWEETNESS = ["ไม่หวาน", "หวานน้อย", "หวานปกติ"];
interface Props { isOpen: boolean; onClose: () => void; onSuccess: () => void; onError?: (message: string) => void; maxOrderIndex: number; editingItem?: MenuItem }
export function AddMenuModal(props: Props) {
  return <ModalPortal isOpen={props.isOpen}>{props.isOpen && <MenuEditor key={props.editingItem?.id ?? "new"} {...props}/>}</ModalPortal>;
}
function MenuEditor({editingItem, onClose, onSuccess, onError, maxOrderIndex}: Props) {
  const { t } = useLanguage();
  const translateTag = t;
  const [name,setName] = useState(editingItem?.name ?? "");
  const [price,setPrice] = useState(String(editingItem?.price ?? ""));
  const [color,setColor] = useState(editingItem?.color ?? COLOR_OPTIONS[0].value);
  const [active,setActive] = useState(editingItem?.isActive ?? true);
  const [details,setDetails] = useState<MenuDetails>(editingItem?.details ?? {description:"",sizesEnabled:false,sizes:[{label:"16 oz",extra:0}],sweetnessEnabled:false,sweetness:"หวานปกติ",tags:[]});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const patch = (value: Partial<MenuDetails>) => setDetails(d => ({...d,...value}));
  const input = "w-full min-h-11 rounded-xl bg-stone-50 border border-stone-200 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30";
  const card = "rounded-2xl bg-white p-3 space-y-3 border border-stone-100";
  const pill = (selected:boolean) => "min-h-11 px-3 rounded-full text-xs font-medium border " + (selected ? "bg-primary/10 border-primary text-primary" : "bg-stone-50 border-stone-100 text-stone-600");
  const toggle = (checked:boolean, change:(v:boolean)=>void,label:string) => <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={()=>change(!checked)} className="min-h-11 min-w-11 grid place-items-center"><span className={"w-10 h-6 rounded-full p-1 flex "+(checked?"bg-primary justify-end":"bg-stone-300")}><span className="w-4 h-4 bg-white rounded-full"/></span></button>;
  async function save(e:React.FormEvent) {
    e.preventDefault();
    if(busy) return;
    if(!name.trim() || !price.trim() || !Number.isFinite(Number(price)) || Number(price)<0 || (details.sizesEnabled && (!details.sizes.length || details.sizes.some(s=>!s.label.trim() || !Number.isFinite(s.extra) || s.extra<0)))) {setError(t("กรุณาตรวจสอบชื่อ ราคา และขนาดแก้ว"));return;}
    setBusy(true);setError("");
    try {
      const payload = {name:name.trim(),price:Number(price),color,isActive:active,details};
      if(editingItem) await sheetyApi.updateMenuItem(editingItem.id,payload);
      else await sheetyApi.addMenuItem({...payload,orderIndex:Math.max(0,maxOrderIndex)+1});
      onSuccess();onClose();
    } catch {setError(t("บันทึกไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อและการตั้งค่า Google Sheets"));onError?.(t("ไม่สามารถบันทึกเมนูได้"));}
    finally {setBusy(false);}
  }
  return <div className="fixed inset-0 z-[1000] bg-background flex flex-col" style={{paddingTop:"env(safe-area-inset-top, 0px)",paddingBottom:"env(safe-area-inset-bottom, 0px)"}}>
    <header className="flex items-center gap-3 px-4 py-3 shrink-0"><button type="button" disabled={busy} onClick={onClose} aria-label={t("ย้อนกลับ")} className="min-h-11 min-w-11 grid place-items-center"><ArrowLeft size={22}/></button><div><h1 className="text-xl font-bold">{editingItem?t("แก้ไขเมนู"):t("เพิ่มเมนู")}</h1><p className="text-xs text-stone-500">{t(t("ข้อมูลและตัวเลือกเครื่องดื่ม"))}</p></div></header>
    <form onSubmit={save} className="flex flex-col flex-1 min-h-0">
      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-4 space-y-3 w-full max-w-xl mx-auto">
        <div className="flex gap-3 items-start"><MenuImagePicker name={name} image={details.image} onChange={image=>patch({image})} disabled={busy}/><div className="flex-1 min-w-0 space-y-2"><label className="block text-xs font-medium">{t(t("ชื่อเมนู"))}<input required value={name} onChange={e=>setName(e.target.value)} className={input+" mt-1"}/></label><label className="block text-xs font-medium">{t(t("คำอธิบาย"))}<textarea rows={2} value={details.description} onChange={e=>patch({description:e.target.value})} className={input+" mt-1 py-2 resize-y"}/></label></div></div>
        <div className="grid grid-cols-2 gap-3 items-end"><label className="text-xs font-medium">{t(t("ราคาจำหน่าย (บาท)"))}<input type="number" min="0" step="0.01" required value={price} onChange={e=>setPrice(e.target.value)} className={input+" mt-1 font-semibold"}/></label><div className="text-xs font-medium">{t(t("สถานะการขาย"))}<div className="flex items-center gap-2">{toggle(active,setActive,t("สถานะการขาย"))}{active?t("เปิดขาย"):t("ปิดขาย")}</div></div></div>
        <section className={card}><div className="flex justify-between items-center"><h2 className="font-semibold text-sm">{t(t("ขนาดแก้ว"))}</h2>{toggle(details.sizesEnabled,v=>patch({sizesEnabled:v}),t("เปิดตัวเลือกขนาดแก้ว"))}</div>{details.sizesEnabled && <><div className="space-y-2">{details.sizes.map((s,i)=><div key={i} className="flex gap-2 items-center"><input aria-label={t("ขนาดแก้ว")} value={s.label} onChange={e=>patch({sizes:details.sizes.map((x,j)=>j===i?{...x,label:e.target.value}:x)})} className={input+" flex-1 min-w-0"}/><label className="text-xs w-24 shrink-0">{t(t("เพิ่มราคา ฿"))}<input type="number" min="0" step="0.01" value={s.extra} onChange={e=>patch({sizes:details.sizes.map((x,j)=>j===i?{...x,extra:Number(e.target.value)}:x)})} className={input}/></label><button type="button" aria-label={t("ลบขนาด")} disabled={details.sizes.length<=1} onClick={()=>patch({sizes:details.sizes.filter((_,j)=>j!==i)})} className="min-h-11 min-w-11 grid place-items-center text-stone-500 disabled:opacity-30"><Trash2 size={16}/></button></div>)}</div><button type="button" className="flex items-center gap-1 min-h-11 text-primary text-sm" onClick={()=>patch({sizes:[...details.sizes,{label:"",extra:0}]})}><Plus size={16}/>{t(t("เพิ่มขนาด"))}</button></>}</section>
        <section className={card}><div className="flex items-center justify-between"><h2 className="font-semibold text-sm">{t(t("ระดับความหวาน"))}</h2>{toggle(details.sweetnessEnabled,v=>patch({sweetnessEnabled:v}),t("เปิดตัวเลือกความหวาน"))}</div>{details.sweetnessEnabled && <><p className="text-xs text-stone-500">{t(t("เลือกค่าเริ่มต้น"))}</p><div className="grid grid-cols-3 gap-1">{SWEETNESS.map(s=><button type="button" key={s} aria-pressed={details.sweetness===s} onClick={()=>patch({sweetness:s})} className={pill(details.sweetness===s)}>{t(s)}</button>)}</div></>}</section>
        <section className={card}><h2 className="font-semibold text-sm">{t(t("ธีมสี"))}</h2><div className="flex gap-2 overflow-x-auto py-1">{COLOR_OPTIONS.map(c=><button type="button" key={c.value} aria-label={c.name} aria-pressed={color===c.value} onClick={()=>setColor(c.value)} className={"w-11 h-11 shrink-0 rounded-xl grid place-items-center border "+c.value+(color===c.value?" ring-2 ring-primary":" border-stone-100")}>{color===c.value&&<Check size={17}/>}</button>)}</div></section>
        <section className={card}><h2 className="font-semibold text-sm">{t(t("แท็ก"))}</h2><div className="flex flex-wrap gap-2">{["เมนูแนะนำ","ขายดี","เมนูใหม่","เมนูพิเศษ"].map(t=><button type="button" key={t} aria-pressed={details.tags.includes(t)} className={pill(details.tags.includes(t))} onClick={()=>patch({tags:details.tags.includes(t)?details.tags.filter(x=>x!==t):[...details.tags,t]})}>{translateTag(t)}</button>)}</div></section>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
      <footer className="shrink-0 bg-background border-t border-stone-100 px-4 py-3 w-full max-w-xl mx-auto space-y-1"><button disabled={busy} type="submit" className="w-full min-h-12 rounded-full bg-primary text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"><Save size={18}/>{busy?t("กำลังบันทึก..."):t("บันทึกการเปลี่ยนแปลง")}</button><button disabled={busy} type="button" onClick={onClose} className="w-full min-h-11 text-sm text-stone-600">{t(t("ยกเลิก"))}</button></footer>
    </form>
  </div>;
}
