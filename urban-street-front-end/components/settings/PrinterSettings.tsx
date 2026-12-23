"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Bluetooth, ChevronRight, ChevronLeft, Printer, Ruler, FileText, Layers } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { LABEL_SIZE } from "@/lib/printer";
const fields = [{id:"shop",name:"ชื่อร้าน",sample:"รินหลิวชา"},{id:"order",name:"เลขออเดอร์",sample:"#012"},{id:"drink",name:"ชื่อเครื่องดื่ม",sample:"ชาขาวนมมะลิ"},{id:"options",name:"รายละเอียด",sample:"หวาน 50% · 16 oz"},{id:"date",name:"วันเวลา",sample:"23/12/26 10:45"},{id:"count",name:"ลำดับแก้ว",sample:"1/2"}] as const;
type Field = { id: string; visible: boolean; x: number; y: number; size: number; bold: boolean };
const presets = [[25,15],[30,20],[30,40],[40,15],[40,20],[40,30],[40,60],[40,80],[45,20],[45,60],[50,15],[50,20],[50,30],[50,70],[50,80]];
const defaults = {shape:"rectangle" as "rectangle"|"round",width:LABEL_SIZE.width as number,height:LABEL_SIZE.height as number,auto:false,fields:fields.map((f,i):Field=>({id:f.id,visible:true,x:[5,75,5,5,5,80][i],y:[5,5,29,55,82,82][i],size:[9,9,14,9,8,9][i],bold:i===2||i===0}))};
const key="rinliu.printer.settings.v1";

export function PrinterSettings({ standalone = false }: { standalone?: boolean }) {
  const { t } = useLanguage();
  const [view, setView] = useState<"closed" | "settings" | "label" | "size">(standalone ? "settings" : "closed");
  const [config,setConfig]=useState(defaults);
  const [ready,setReady]=useState(false);
  const [selected,setSelected]=useState("drink");
  const [saved,setSaved]=useState("");
  useEffect(()=>{try {const raw=localStorage.getItem(key);if(raw){const v=JSON.parse(raw);if(Number.isFinite(v.width)&&Number.isFinite(v.height)&&v.width>=10&&v.width<=50&&v.height>=10&&v.height<=150&&Array.isArray(v.fields))setConfig({...defaults,...v});}}catch(error){console.error("Printer settings read failed",error);}finally{setReady(true);}},[]);
  function save(next:typeof defaults){setConfig(next);try{localStorage.setItem(key,JSON.stringify(next));setSaved("บันทึกแล้ว");}catch(error){console.error(error);setSaved("บันทึกในเครื่องไม่สำเร็จ");}}
  const current=config.fields.find(f=>f.id===selected)??config.fields[0];
  const edit=(patch:Partial<Field>)=>save({...config,fields:config.fields.map(f=>f.id===selected?{...f,...patch}:f)});

  if (view === "closed") return <Link href="/settings/printer" className="flex items-center gap-3 min-h-12 w-full rounded-2xl border ui-surface bg-white px-3 text-sm text-left"><Printer size={18} className="text-primary"/><span className="flex-1">{t("เครื่องพิมพ์สติกเกอร์")}</span><ChevronRight size={16}/></Link>;
  return <main className="min-h-[100dvh] bg-background text-foreground">
    <header className="brand-header pos-header sticky top-0 z-30"><div className="max-w-xl mx-auto flex items-center gap-2 min-h-11">{view!=="settings"?<button type="button" onClick={()=>setView("settings")} className="flex items-center gap-2 min-h-11 text-primary font-semibold"><ChevronLeft size={20}/><h1 className="brand-title">{t(view==="size"?"ขนาดสติกเกอร์":"รูปแบบสติกเกอร์")}</h1></button>:<Link href="/settings" className="flex items-center gap-2 min-h-11 text-primary font-semibold"><ChevronLeft size={20}/><h1 className="brand-title">{t("เครื่องพิมพ์")}</h1></Link>}</div></header>
    <section className="max-w-xl mx-auto ui-page-padding py-4 space-y-3 pb-[max(16px,env(safe-area-inset-bottom))]">
    {view==="settings"?<>
      <div className="rounded-2xl border ui-surface bg-white p-3 space-y-3">
        <div className="flex items-center gap-3"><div className="w-14 h-14 rounded-xl bg-surface grid place-items-center text-primary"><Printer size={28}/></div><div><h3 className="font-semibold text-primary">NIIMBOT B1</h3><p className="text-xs text-stone-500 flex items-center gap-1"><Bluetooth size={13}/> Bluetooth</p><p className="text-xs text-stone-500">{t("ยังไม่เชื่อมต่อ")}</p></div></div>
        <button type="button" disabled className="w-full min-h-11 rounded-full border text-sm opacity-50">{t("เชื่อมต่อเครื่องพิมพ์")}</button>
        <p className="text-xs text-stone-500">{t("รอการเชื่อมต่อ Driver")} · ตั้งค่าไว้ล่วงหน้าได้</p>
      </div>
      <div className="rounded-2xl border ui-surface bg-white px-3 divide-y divide-stone-100">
        <button type="button" onClick={()=>setView("size")} className="flex items-center gap-3 min-h-12 text-sm w-full text-left"><Ruler size={18}/><span className="flex-1">{t("ขนาดสติกเกอร์")}</span>{config.shape==="round"?"Ø "+config.width:config.width+" × "+config.height} mm<ChevronRight size={16}/></button>
        <label className="flex items-center gap-3 min-h-12 text-sm"><Printer size={18}/><span className="flex-1">{t("พิมพ์อัตโนมัติ")}</span><button type="button" role="switch" aria-checked={config.auto} aria-label={t("พิมพ์อัตโนมัติ")} disabled={!ready} onClick={()=>save({...config,auto:!config.auto})} className="min-h-11 min-w-11 grid place-items-center"><span className={"w-9 h-5 rounded-full p-0.5 flex items-center "+(config.auto?"bg-primary justify-end":"bg-stone-300 justify-start")}><span className="w-4 h-4 bg-white rounded-full shadow-sm"/></span></button></label>
        <button type="button" onClick={()=>setView("label")} className="flex items-center gap-3 min-h-12 w-full text-left text-sm"><FileText size={18}/><span className="flex-1">{t("รูปแบบสติกเกอร์")}</span><ChevronRight size={16}/></button>
        <div className="flex items-center gap-3 min-h-12 text-sm"><Layers size={18}/><span className="flex-1">{t("รายการรอพิมพ์")}</span>—</div>
      </div>
      <button type="button" disabled className="w-full min-h-11 rounded-full bg-primary text-white text-sm opacity-50">{t("ทดสอบพิมพ์")}</button>
    </>:view==="size"?<div className="rounded-2xl border ui-surface bg-white p-3 space-y-3"><p className="text-sm font-semibold">ขนาดมาตรฐาน (mm)</p>{(["rectangle","round"] as const).map(shape=><div key={shape} className="space-y-2"><p className="text-xs text-stone-500">{shape==="rectangle"?"สี่เหลี่ยม":"วงกลม"}</p><div className="grid grid-cols-3 gap-2">{(shape==="rectangle"?presets:[[20,20],[30,30],[50,50]]).map(([w,h])=><button type="button" key={w+"x"+h} aria-pressed={config.width===w&&config.height===h&&config.shape===shape} onClick={()=>setConfig(old=>({...old,width:w,height:h,shape}))} className={"min-h-11 rounded-xl border text-sm "+(config.width===w&&config.height===h&&config.shape===shape?"bg-primary text-white border-primary":"border-stone-200")}>{w} × {h}</button>)}</div></div>)}<p className="text-sm font-semibold pt-2">กำหนดขนาดเอง (mm)</p>{(["width","height"] as const).map(k=><label key={k} className="flex items-center justify-between gap-3 text-sm">{k==="width"?"ความกว้าง":"ความสูง"}<input type="number" min={10} max={k==="width"?50:150} value={config[k]} onChange={e=>{const n=e.target.valueAsNumber;if(Number.isFinite(n))setConfig(old=>({...old,[k]:n,shape:"rectangle"}));}} className="w-24 border px-2"/></label>)}<button type="button" disabled={config.width<10||config.width>50||config.height<10||config.height>150} onClick={()=>{save(config);setView("settings")}} className="w-full min-h-11 rounded-full bg-primary text-white disabled:opacity-50">บันทึกขนาด</button></div>:<>
      <div className="rounded-2xl bg-surface p-4"><p className="text-xs text-center text-stone-500 mb-3">{config.width} × {config.height} mm · 203 DPI</p><div className="relative mx-auto w-full max-w-[300px] bg-white text-black overflow-hidden" style={{aspectRatio:config.width+"/"+config.height,containerType:"inline-size",borderRadius:config.shape==="round"?"50%":0}}>{config.fields.filter(f=>f.visible).map(f=><button type="button" key={f.id} onClick={()=>setSelected(f.id)} className={"absolute whitespace-nowrap leading-tight "+(selected===f.id?"outline outline-1 outline-blue-400":"")} style={{left:f.x+"%",top:f.y+"%",fontSize:(f.size*0.352778/config.width*100)+"cqw",fontWeight:f.bold?700:400}}>{fields.find(v=>v.id===f.id)?.sample}</button>)}</div></div>
      <div className="rounded-2xl border ui-surface bg-white p-3 space-y-3"><p className="font-semibold">องค์ประกอบฉลาก</p><div className="grid grid-cols-2 gap-2">{fields.map(f=><button key={f.id} type="button" onClick={()=>setSelected(f.id)} className={"min-h-11 rounded-xl border text-sm "+(selected===f.id?"border-primary bg-surface":"border-stone-200")}>{f.name}</button>)}</div>{current&&<><label className="flex justify-between text-sm">แสดงข้อมูล<input type="checkbox" checked={current.visible} onChange={e=>edit({visible:e.target.checked})}/></label><label className="flex justify-between text-sm">ตัวหนา<input type="checkbox" checked={current.bold} onChange={e=>edit({bold:e.target.checked})}/></label>{([{key:"size",name:"ขนาดตัวอักษร (pt)",min:6,max:24},{key:"x",name:"ตำแหน่งแนวนอน (%)",min:0,max:95},{key:"y",name:"ตำแหน่งแนวตั้ง (%)",min:0,max:95}] as const).map(v=><label key={v.key} className="block text-sm"><span className="flex justify-between">{v.name}<span>{current[v.key]}</span></span><input className="w-full" type="range" min={v.min} max={v.max} value={current[v.key]} onChange={e=>edit({[v.key]:Number(e.target.value)})}/></label>)}</>}<button type="button" onClick={()=>save({...config,fields:defaults.fields})} className="min-h-11 w-full border rounded-full text-sm">คืนค่ารูปแบบเริ่มต้น</button><p role="status" className="text-xs text-stone-500">{saved}</p></div>
      <button type="button" disabled className="w-full min-h-11 rounded-full bg-primary text-white text-sm opacity-50">{t("ทดสอบพิมพ์")}</button>
    </>}
  </section></main>;
}
