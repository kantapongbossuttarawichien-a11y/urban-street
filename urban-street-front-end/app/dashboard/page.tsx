"use client";
import { useEffect, useState } from "react";
import { Coffee, ShoppingBag, Coins, Package, Target, Sparkles, Settings2, RefreshCw, TrendingUp, ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { TransactionList } from "@/components/dashboard/TransactionList";
import { ConfirmModal } from "@/components/pos/ConfirmModal";
import { ToastNotification } from "@/components/common/ToastNotification";
import { useDashboard, TimePeriod } from "@/hooks/useDashboard";
import { useToast } from "@/hooks/useToast";
import { formatBangkokDate } from "@/lib/date";

const periods: {id:TimePeriod;label:string}[] = [{id:"today",label:"รายวัน"},{id:"7d",label:"สัปดาห์"},{id:"month",label:"รายเดือน"},{id:"all",label:"ทั้งหมด"}];
const money = (n:number) => "฿"+n.toLocaleString("th-TH",{maximumFractionDigits:2});
const panel = "rounded-2xl bg-white border ui-surface p-3";
const storageKey = "rinliu.dashboard.settings.v1";
function dayOffset(day:string,offset:number) {
  return new Date(Date.parse(day+"T00:00:00Z")+offset*86400000).toISOString().slice(0,10);
}
export default function DashboardPage(){
  const {t,language} = useLanguage();
  const {sales,period,setPeriod,customRange,setCustomRange,start,end,today,anchor,setAnchor,weekStart,monthEnd,isLoading,metrics,rushHourData,voidSale,fetchSales} = useDashboard();
  const {toast,showToast}=useToast();
  const [saleToVoid,setSaleToVoid]=useState<number|string|null>(null);
  const [goal,setGoal]=useState("");
  const [cost,setCost]=useState("");
  const [editing,setEditing]=useState(false);
  const [showAll,setShowAll]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  useEffect(()=>{try{const v=JSON.parse(localStorage.getItem(storageKey)||"{}");setGoal(typeof v.goal==="string"?v.goal:"");setCost(typeof v.cost==="string"?v.cost:"");}catch { /* Storage unavailable; keep settings unset. */ }},[]);
  const saveSettings=()=>{try{localStorage.setItem(storageKey,JSON.stringify({goal,cost}));setEditing(false);}catch{showToast("error",t("ไม่สามารถบันทึกการตั้งค่าได้"));}};
  const [weekView,setWeekView]=useState(weekStart);
  const [yearView,setYearView]=useState(Number(today.slice(0,4)));
  const dateLabel=(d:string,options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat(language==="th"?"th-TH":"en-GB",{...options,timeZone:"UTC"}).format(new Date(d+"T00:00:00Z"));
  const selectPeriod=(p:TimePeriod)=>{setAnchor(today);setWeekView(dayOffset(today,-((new Date(today+"T00:00:00Z").getUTCDay()+6)%7)));setYearView(Number(today.slice(0,4)));setPeriod(p);setShowAll(false);};
  const visibleWeek=period==="7d"?weekStart:weekView;
  const days=Math.max(1,Math.round((Date.parse(end)-Date.parse(start))/86400000)+1);
  const previousStart=dayOffset(start,period==="7d"?-7:-days);
  const previousEnd=dayOffset(previousStart,days-1);
  const valid=sales.filter(s=>s.status!=="voided"&&Number.isFinite(Date.parse(s.timestamp)));
  const previous=valid.filter(s=>{const d=formatBangkokDate(new Date(s.timestamp));return d>=previousStart&&d<=previousEnd&&d<start;}).reduce((sum,s)=>sum+(Number(s.total)||0),0);
  const change=period!=="all"&&previous>0?(metrics.revenue-previous)/previous*100:null;
  const target=period!=="all"&&Number(goal)>0?Number(goal)*(period==="7d"?7:period==="month"?Number(monthEnd.slice(8)):days):0;
  const progress=target?metrics.revenue/target*100:0;
  const remaining=Math.max(0,target-metrics.revenue);
  const average=metrics.cupCount?metrics.revenue/metrics.cupCount:0;
  const extra=average>0?Math.ceil(remaining/average):null;
  const hasCost=cost.trim()!==""&&Number.isFinite(Number(cost))&&Number(cost)>=0;
  const estimatedCost=Number(cost)*metrics.cupCount;
  const profit=metrics.revenue-estimatedCost;
  const bucketSize=Math.max(1,Math.ceil(days/7));
  const trend=Array.from({length:Math.ceil(days/bucketSize)},(_,i)=>{
    const day=dayOffset(start,i*bucketSize);
    const last=dayOffset(day,Math.min(bucketSize-1,days-i*bucketSize-1));
    return {day,value:valid.filter(s=>{const d=formatBangkokDate(new Date(s.timestamp));return d>=day&&d<=last;}).reduce((sum,s)=>sum+(Number(s.total)||0),0)};
  });
  const trendX=(i:number)=>trend.length===1?160:10+i*300/(trend.length-1);
  const trendMax=Math.max(1,...trend.map(d=>d.value));
  const peak=[...rushHourData].sort((a,b)=>b.count-a.count)[0];
  const ranking=Object.values(metrics.completed.reduce<Record<string,{name:string;count:number;revenue:number}>>((acc,s)=>{const name=s.items||t("ไม่ระบุเมนู");const item=acc[name]??(acc[name]={name,count:0,revenue:0});item.count++;item.revenue+=Number(s.total)||0;return acc;},Object.create(null))).sort((a,b)=>b.count-a.count);
  const confirmVoid=async()=>{if(saleToVoid===null)return;const id=saleToVoid;setSaleToVoid(null);try{await voidSale(id);showToast("success",t("ยกเลิกรายการขายสำเร็จ"));}catch{showToast("error",t("ไม่สามารถยกเลิกรายการขายได้"));}};
  const refresh=async()=>{setRefreshing(true);try{await fetchSales();}finally{setRefreshing(false);}};
  return <main className="flex flex-col min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground pb-6">
    <header className="brand-header ui-page-padding py-3"><div className="max-w-6xl mx-auto flex items-center gap-3">
      <div className="w-10 h-10 bg-primary shrink-0" style={{mask:"url('/brand/logo.svg') center / contain no-repeat"}} aria-hidden="true"/>
      <div className="flex-1 min-w-0"><h1 className="brand-title">รินหลิวชา</h1><p className="brand-subtitle">{t("ภาพรวมร้าน")} · {new Intl.DateTimeFormat(language==="th"?"th-TH":"en-GB",{dateStyle:"medium",timeZone:"Asia/Bangkok"}).format(new Date(end+"T12:00:00Z"))}</p></div>
      <button type="button" aria-label={t("รีเฟรช")} onClick={refresh} disabled={refreshing} className="ui-icon-button rounded-xl bg-white border ui-surface grid place-items-center"><RefreshCw className={refreshing?"animate-spin":""}/></button>
      <button type="button" aria-label={t("ตั้งค่าเป้าหมาย")} onClick={()=>setEditing(!editing)} className="ui-icon-button rounded-xl bg-white border ui-surface grid place-items-center"><Settings2/></button>
    </div></header>
    <section className="flex-1 w-full ui-page-padding max-w-6xl mx-auto space-y-3 pt-3 pb-8">
      <div className={panel+" space-y-3 min-w-0"}>
        {(period==="today"||period==="7d"||period==="month")&&<>
          <div className="flex items-center justify-between">
            <button type="button" aria-label="Previous" className="ui-icon-button grid place-items-center" onClick={()=>{if(period==="month")setYearView(y=>y-1);else if(period==="7d")setAnchor(dayOffset(weekStart,-7));else setWeekView(dayOffset(weekView,-7));}}><ChevronLeft size={20}/></button>
            <h2 className="text-sm font-semibold text-primary">{period==="month"?yearView+(language==="th"?543:0):period==="7d"?dateLabel(visibleWeek,{day:"numeric",month:"short"})+" – "+dateLabel(dayOffset(visibleWeek,6),{day:"numeric",month:"short",year:"numeric"}):dateLabel(visibleWeek,{month:"long",year:"numeric"})}</h2>
            <button type="button" aria-label="Next" disabled={period==="month"?yearView>=Number(today.slice(0,4)):dayOffset(visibleWeek,7)>today} className="ui-icon-button grid place-items-center disabled:opacity-30" onClick={()=>{if(period==="month")setYearView(y=>y+1);else if(period==="7d")setAnchor(dayOffset(weekStart,7));else setWeekView(dayOffset(weekView,7));}}><ChevronRight size={20}/></button>
          </div>
          {period==="month"?<div key={yearView} ref={el=>{if(el){const selected=el.querySelector<HTMLElement>('[aria-pressed="true"]');if(selected)el.scrollLeft=Math.max(0,selected.offsetLeft-el.offsetLeft-el.clientWidth/2+selected.clientWidth/2);}}} className="relative flex gap-1.5 overflow-x-auto snap-x pb-1 min-w-0">{Array.from({length:12},(_,i)=>{const d=yearView+"-"+String(i+1).padStart(2,"0")+"-01";const selected=anchor.slice(0,7)===d.slice(0,7);return <button type="button" key={d} disabled={d>today} aria-pressed={selected} onClick={()=>setAnchor(d)} className={"snap-center shrink-0 w-14 rounded-xl py-3 flex flex-col items-center gap-1 disabled:opacity-30 "+(selected?"bg-primary text-white":"bg-surface text-primary")}><span className="text-xs opacity-70">{String(i+1).padStart(2,"0")}</span><span className="text-sm font-medium">{dateLabel(d,{month:"short"})}</span></button>;})}</div>:<div className={"grid grid-cols-7 gap-1 rounded-xl "+(period==="7d"?"bg-primary/10 p-1":"")}>{Array.from({length:7},(_,i)=>{const d=dayOffset(visibleWeek,i);const selected=period==="today"?d===anchor:d===today;const body=<><span className="text-[10px]">{dateLabel(d,{weekday:"short"})}</span><span className="text-lg font-semibold">{Number(d.slice(8))}</span></>;const cls="rounded-xl py-2 flex flex-col items-center gap-1 "+(selected?"bg-primary text-white":d>today?"text-stone-400":"text-primary");return period==="today"?<button type="button" key={d} disabled={d>today} aria-pressed={selected} onClick={()=>setAnchor(d)} className={cls}>{body}</button>:<div key={d} className={cls}>{body}</div>;})}</div>}
        </>}
        <div className="grid grid-cols-4 gap-1 bg-surface rounded-full p-1">{periods.map(p=><button key={p.id} type="button" aria-pressed={period===p.id} onClick={()=>selectPeriod(p.id)} className={"min-h-10 rounded-full text-xs font-medium "+(period===p.id?"bg-primary text-white":"text-stone-500")}>{t(p.label)}</button>)}</div>
        <div className="flex items-center gap-2 justify-between text-xs text-stone-500"><span>{period==="all"?t("ตั้งแต่เริ่มขายจนถึงปัจจุบัน"):dateLabel(start,{day:"numeric",month:"short"})+(start===end?"":" – "+dateLabel(end,{day:"numeric",month:"short"}))}</span><button type="button" onClick={()=>{setCustomRange({start,end});setPeriod("custom");}} className="flex items-center gap-1 text-primary min-h-9"><CalendarDays size={16}/>{t("เลือกช่วงวันที่")}</button></div>
      {period==="custom"&&<div className={panel+" grid grid-cols-2 gap-2"}><label className="min-w-0 text-xs">{t("วันเริ่มต้น")}<input type="date" value={customRange.start} max={customRange.end} onChange={e=>{if(e.target.value&&e.target.value<=customRange.end)setCustomRange({...customRange,start:e.target.value});}} className="block w-full min-w-0 border border-stone-200 rounded-lg px-1 mt-1"/></label><label className="min-w-0 text-xs">{t("วันสิ้นสุด")}<input type="date" value={customRange.end} min={customRange.start} max={today} onChange={e=>{if(e.target.value&&e.target.value>=customRange.start&&e.target.value<=today)setCustomRange({...customRange,end:e.target.value});}} className="block w-full min-w-0 border border-stone-200 rounded-lg px-1 mt-1"/></label></div>}
      </div>
      {editing&&<form className={panel+" space-y-3"} onSubmit={e=>{e.preventDefault();saveSettings();}}><h2 className="font-bold">{t("ตั้งค่าเป้าหมายและต้นทุน")}</h2><label className="block text-xs">{t("เป้าหมายยอดขายต่อวัน (บาท)")}<input type="number" min="0" step="0.01" value={goal} onChange={e=>setGoal(e.target.value)} placeholder="2500" className="block w-full border border-stone-200 px-3 mt-1"/></label><label className="block text-xs">{t("ต้นทุนเฉลี่ยต่อแก้ว (บาท)")}<input type="number" min="0" step="0.01" value={cost} onChange={e=>setCost(e.target.value)} placeholder="16" className="block w-full border border-stone-200 px-3 mt-1"/></label><p className="text-xs text-stone-500">{t("บันทึกบนอุปกรณ์นี้ · กำไรเป็นค่าประมาณ ไม่รวมค่าเช่าและค่าแรง")}</p><button className="btn-primary w-full" type="submit">{t("บันทึก")}</button></form>}
      <div className="metric-hero space-y-2">
        <p className="text-sm text-white/90">{t("ยอดขายรวม")}</p>
        <div className="flex items-center gap-2 flex-wrap"><strong className="text-4xl tabular-nums">{isLoading?"—":money(metrics.revenue)}</strong>{!isLoading&&change!==null&&<span className={"text-xs rounded-full px-2 py-1 "+(change>=0?"bg-emerald-700":"bg-red-700")}>{change>=0?"+":""}{change.toFixed(1)}%</span>}</div>
        <p className="text-xs text-white/80">{period==="all"?t("ยอดขายสะสมทั้งหมด"):change===null?t("ไม่มีฐานยอดขายช่วงก่อนหน้า"):t("เทียบช่วงก่อนหน้า")}</p>
        {target>0?<><div className="flex justify-between text-xs"><span>{t("เป้าหมาย")} {money(target)}</span><span>{isLoading?"—":progress.toFixed(0)+"%"}</span></div><div className="h-2 rounded-full bg-white/25 overflow-hidden"><div className="h-full rounded-full bg-white" style={{width:Math.min(100,progress)+"%"}}/></div><p className="text-xs flex gap-2 items-center"><Target size={16}/>{isLoading?"—":remaining>0?t("อีก")+" "+money(remaining)+" "+t("จะถึงเป้าหมาย"):t("ถึงเป้าหมายแล้ว")}</p></>:period==="all"?null:<button type="button" onClick={()=>setEditing(true)} className="text-xs underline">{t("ตั้งเป้าหมายยอดขาย")}</button>}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <MetricCard title={t("จำนวนแก้ว")} value={metrics.cupCount} subtitle={t("เฉลี่ย")+" "+money(average)+" / "+t("แก้ว")} icon={Coffee} isLoading={isLoading}/>
        <MetricCard title={t("จำนวนออเดอร์")} value={metrics.orderCount} subtitle={t("เฉลี่ยต่อบิล")+" "+money(metrics.aov)} icon={ShoppingBag} isLoading={isLoading}/>
        <MetricCard title={t("กำไรขั้นต้นโดยประมาณ")} value={hasCost?money(profit):"—"} subtitle={hasCost?(metrics.revenue?"Margin "+(profit/metrics.revenue*100).toFixed(1)+"%":t("ยังไม่มียอดขาย")):t("ตั้งค่าต้นทุนก่อน")} icon={Coins} isLoading={isLoading}/>
        <MetricCard title={t("ต้นทุนสินค้าโดยประมาณ")} value={hasCost?money(estimatedCost):"—"} subtitle={hasCost?money(Number(cost))+" / "+t("แก้ว"):t("ยังไม่ได้ตั้งค่า")} icon={Package} isLoading={isLoading}/>
      </div>
      <div className={panel+" space-y-3"}><h2 className="font-bold flex items-center gap-2"><Sparkles size={19}/>{t("ผู้ช่วยเจ้าของร้าน")}</h2>
        {isLoading?<p className="text-xs">{t("กำลังโหลด...")}</p>:<>
          <div className="flex gap-2 items-start"><Target size={18} className="shrink-0"/><div className="text-sm font-medium">{period==="all"?t("เลือกช่วงวันที่เพื่อดูเป้าหมาย"):!target?t("ตั้งเป้าหมายเพื่อวางแผนยอดขาย"):remaining===0?t("ทำยอดขายถึงเป้าหมายแล้ว"):extra!==null?t("ขายเพิ่มประมาณ")+" "+extra+" "+t("แก้วเพื่อถึงเป้าหมาย"):t("ยอดขายที่เหลือ")+" "+money(remaining)}<p className="text-xs text-stone-500">{t("อิงราคาขายเฉลี่ยจริงในช่วงที่เลือก")}</p></div></div>
          <div className="flex gap-2 items-start"><TrendingUp size={18} className="shrink-0"/><div className="text-sm font-medium">{peak?.count?t("ช่วงขายดีที่สุด")+" "+peak.hour:t("ยังไม่มีข้อมูลช่วงขายดี")}<p className="text-xs text-stone-500">{peak?.count?peak.count+" "+t("ออเดอร์ในช่วง 2 ชั่วโมง"):t("รอข้อมูลการขาย")}</p></div></div>
          <div className="flex gap-2 items-start"><Coffee size={18} className="shrink-0"/><div className="text-sm font-medium">{ranking[0]?.name||t("ยังไม่มีเมนูขายดี")}<p className="text-xs text-stone-500">{ranking[0]?ranking[0].count+" "+t("แก้ว")+" · "+(ranking[0].count/metrics.cupCount*100).toFixed(1)+"%":t("รอข้อมูลการขาย")}</p></div></div>
        </>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className={panel}><h2 className="font-bold">{t("แนวโน้มยอดขาย")} · {days} {t("วัน")}</h2><p className="text-xs text-stone-500">{t("ยอดขายตามช่วงวันที่เลือก")}</p>
          {isLoading?<p className="py-8 text-center text-xs">{t("กำลังโหลด...")}</p>:<><svg viewBox="0 0 320 110" className="w-full mt-3" role="img" aria-label={t("กราฟยอดขาย")}><path d="M10 100H310 M10 55H310 M10 10H310" stroke="#E8E1D7" fill="none"/><polyline points={trend.map((d,i)=>trendX(i)+","+(100-d.value/trendMax*90)).join(" ")} fill="none" stroke="#082D68" strokeWidth="3" strokeLinejoin="round"/>{trend.map((d,i)=><circle key={d.day} cx={trendX(i)} cy={100-d.value/trendMax*90} r="4" fill="white" stroke="#082D68" strokeWidth="2"><title>{d.day+" "+money(d.value)}</title></circle>)}</svg><div className="grid text-center text-[10px] text-stone-500" style={{gridTemplateColumns:`repeat(${trend.length},minmax(0,1fr))`}}>{trend.map(d=><span key={d.day}>{d.day.slice(5)}</span>)}</div><p className="text-xs mt-2">{t("สูงสุด")} {money(Math.max(...trend.map(d=>d.value)))}</p></>}
        </div>
        <div className={panel}><h2 className="font-bold">{t("ช่วงเวลาขายดี")}</h2><p className="text-xs text-stone-500">{t("จำนวนออเดอร์ทุก 2 ชั่วโมง")}</p><div className="grid grid-cols-12 gap-1 items-end h-28 mt-3">{rushHourData.map(d=><div key={d.hour} className="h-full flex flex-col justify-end items-center min-w-0"><span className="text-[9px]">{isLoading?"":d.count}</span><div className="w-full rounded-t bg-primary/70" style={{height:(isLoading?0:d.count/Math.max(1,...rushHourData.map(x=>x.count))*75)+"%"}}/><span className="text-[9px] text-stone-500">{d.hour.slice(0,2)}</span></div>)}</div></div>
      </div>
      <div className={panel+" space-y-3"}><div className="flex items-center justify-between"><h2 className="font-bold">{t("เมนูขายดี")}</h2>{ranking.length>3&&<button type="button" className="text-xs underline min-h-10" onClick={()=>setShowAll(!showAll)}>{t(showAll?"แสดงน้อยลง":"ดูทั้งหมด")}</button>}</div>
        {!ranking.length?<p className="text-center text-xs text-stone-500 py-6">{t(isLoading?"กำลังโหลด...":"ไม่มีข้อมูลการขาย")}</p>:ranking.slice(0,showAll?ranking.length:3).map((m,i)=><div key={m.name} className="border-b border-stone-100 pb-2 last:border-0"><div className="flex items-center gap-2"><span className="rounded-full bg-surface w-6 h-6 grid place-items-center text-xs shrink-0">{i+1}</span><span className="flex-1 text-sm font-medium break-words">{m.name}</span><span className="text-xs shrink-0">{m.count} {t("แก้ว")}</span><strong className="text-sm shrink-0">{money(m.revenue)}</strong></div><div className="flex items-center gap-2 mt-1"><div className="flex-1 bg-surface rounded-full h-1.5"><div className="bg-primary rounded-full h-full" style={{width:m.count/metrics.cupCount*100+"%"}}/></div><span className="text-[10px]">{(m.count/metrics.cupCount*100).toFixed(1)}%</span></div></div>)}
      </div>
      <TransactionList transactions={metrics.allFiltered.slice(0,10)} onVoid={setSaleToVoid} isLoading={isLoading} showDate={days>1}/>
    </section>
    <ConfirmModal isOpen={saleToVoid!==null} onClose={()=>setSaleToVoid(null)} onConfirm={confirmVoid} title={t("ยืนยันการยกเลิกรายการขาย")} message={t("คุณแน่ใจหรือไม่ที่จะยกเลิกรายการขายนี้?")} confirmText={t("ยกเลิกรายการขาย")} cancelText={t("ยกเลิก")} variant="danger"/>
    <ToastNotification show={toast.show} type={toast.type} title={toast.title} subtitle={toast.subtitle}/>
  </main>;
}
