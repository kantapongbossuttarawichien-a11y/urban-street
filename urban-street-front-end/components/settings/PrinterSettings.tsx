"use client";
import Link from "next/link";
import { useState } from "react";
import { Bluetooth, ChevronRight, ChevronLeft, Printer, Ruler, FileText, Layers } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { LABEL_SIZE } from "@/lib/printer";

export function PrinterSettings({ standalone = false }: { standalone?: boolean }) {
  const { t } = useLanguage();
  const [view, setView] = useState<"closed" | "settings" | "label">(standalone ? "settings" : "closed");
  const [sweet, setSweet] = useState("50%");
  if (view === "closed") return <Link href="/settings/printer" className="flex items-center gap-3 min-h-12 w-full rounded-2xl border ui-surface bg-white px-3 text-sm text-left"><Printer size={18} className="text-primary"/><span className="flex-1">{t("เครื่องพิมพ์สติกเกอร์")}</span><ChevronRight size={16}/></Link>;
  return <main className="min-h-[100dvh] bg-background text-foreground">
    <header className="brand-header pos-header sticky top-0 z-30"><div className="max-w-xl mx-auto flex items-center gap-2 min-h-11">{view==="label"?<button type="button" onClick={()=>setView("settings")} className="flex items-center gap-2 min-h-11 text-primary font-semibold"><ChevronLeft size={20}/><h1 className="brand-title">{t("รูปแบบสติกเกอร์")}</h1></button>:<Link href="/settings" className="flex items-center gap-2 min-h-11 text-primary font-semibold"><ChevronLeft size={20}/><h1 className="brand-title">{t("เครื่องพิมพ์")}</h1></Link>}</div></header>
    <section className="max-w-xl mx-auto ui-page-padding py-4 space-y-3 pb-[max(16px,env(safe-area-inset-bottom))]">
    {view==="settings"?<>
      <div className="rounded-2xl border ui-surface bg-white p-3 space-y-3">
        <div className="flex items-center gap-3"><div className="w-14 h-14 rounded-xl bg-surface grid place-items-center text-primary"><Printer size={28}/></div><div><h3 className="font-semibold text-primary">NIIMBOT B1</h3><p className="text-xs text-stone-500 flex items-center gap-1"><Bluetooth size={13}/> Bluetooth</p><p className="text-xs text-stone-500">{t("ยังไม่เชื่อมต่อ")}</p></div></div>
        <button type="button" disabled className="w-full min-h-11 rounded-full border text-sm opacity-50">{t("เชื่อมต่อเครื่องพิมพ์")}</button>
        <p className="text-xs text-stone-500">{t("รอการเชื่อมต่อ Driver")}</p>
      </div>
      <div className="rounded-2xl border ui-surface bg-white px-3 divide-y divide-stone-100">
        <div className="flex items-center gap-3 min-h-12 text-sm"><Ruler size={18}/><span className="flex-1">{t("ขนาดสติกเกอร์")}</span>{LABEL_SIZE.width} × {LABEL_SIZE.height} mm</div>
        <label className="flex items-center gap-3 min-h-12 text-sm"><Printer size={18}/><span className="flex-1">{t("พิมพ์อัตโนมัติ")}</span><input type="checkbox" checked={false} disabled aria-label={t("พิมพ์อัตโนมัติ")}/></label>
        <button type="button" onClick={()=>setView("label")} className="flex items-center gap-3 min-h-12 w-full text-left text-sm"><FileText size={18}/><span className="flex-1">{t("รูปแบบสติกเกอร์")}</span><ChevronRight size={16}/></button>
        <div className="flex items-center gap-3 min-h-12 text-sm"><Layers size={18}/><span className="flex-1">{t("รายการรอพิมพ์")}</span>—</div>
      </div>
      <button type="button" disabled className="w-full min-h-11 rounded-full bg-primary text-white text-sm opacity-50">{t("ทดสอบพิมพ์")}</button>
    </>:<>
      <div className="rounded-2xl bg-surface p-4"><p className="text-xs text-center text-stone-500 mb-3">50 × 30 mm · 203 DPI</p><div className="mx-auto max-w-[300px] aspect-[5/3] bg-white text-black p-3 flex flex-col justify-between rounded-sm"><div className="flex justify-between text-xs font-semibold"><span>รินหลิวชา</span><span>#012</span></div><div className="border-y border-black py-2"><h3 className="text-lg font-bold">ชาขาวนมมะลิ</h3><p className="text-xs">หวาน {sweet} · 16 oz</p></div><div className="flex justify-between text-xs"><span>23/12/26 10:45</span><span>1/2</span></div></div></div>
      <div className="rounded-2xl border ui-surface bg-white p-3 space-y-2"><p className="text-sm">{t("ทดลองระดับความหวาน")}</p><div className="grid grid-cols-4 gap-1">{["0%","25%","50%","100%"].map(s=><button type="button" key={s} onClick={()=>setSweet(s)} aria-pressed={sweet===s} className={"min-h-11 rounded-full text-xs "+(sweet===s?"bg-primary text-white":"bg-surface")}>{s}</button>)}</div></div>
      <button type="button" disabled className="w-full min-h-11 rounded-full bg-primary text-white text-sm opacity-50">{t("ทดสอบพิมพ์")}</button>
    </>}
  </section></main>;
}
