"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Coffee, ShoppingBag, Coins, Package, Target, Sparkles, Settings2, RefreshCw, TrendingUp, ChevronLeft, ChevronRight, CalendarDays, ArrowLeft, X } from "lucide-react";
import {readOrders,syncOrders,type ShopOrder} from "@/lib/orders";
import { useLanguage } from "@/components/LanguageProvider";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { TransactionList } from "@/components/dashboard/TransactionList";
import { ConfirmModal } from "@/components/pos/ConfirmModal";
import { ToastNotification } from "@/components/common/ToastNotification";
import { useDashboard, TimePeriod } from "@/hooks/useDashboard";
import { useToast } from "@/hooks/useToast";
import { formatBangkokDate, getBangkokHour } from "@/lib/date";

const periods: {id:TimePeriod;label:string}[] = [{id:"today",label:"รายวัน"},{id:"7d",label:"สัปดาห์"},{id:"month",label:"รายเดือน"},{id:"all",label:"ทั้งหมด"}];
const money = (n:number) => "฿"+n.toLocaleString("th-TH",{maximumFractionDigits:2});
const panel = "rounded-2xl bg-white border ui-surface p-3";
const storageKey = "rinliu.dashboard.settings.v1";
function dayOffset(day:string,offset:number) {
  return new Date(Date.parse(day+"T00:00:00Z")+offset*86400000).toISOString().slice(0,10);
}
export default function DashboardPage(){
  const {t,language} = useLanguage();
  const {sales,period,setPeriod,customRange,setCustomRange,start,end,today,anchor,setAnchor,weekStart,monthEnd,isLoading,metrics,voidSale,fetchSales} = useDashboard();
  const {toast,showToast}=useToast();
  const [saleToVoid,setSaleToVoid]=useState<number|string|null>(null);
  const [goal,setGoal]=useState("");
  const [cost,setCost]=useState("");
  const [editing,setEditing]=useState(false);
  const [showAll,setShowAll]=useState(false);
  const [refreshing,setRefreshing]=useState(false);
  const [showOrderHistory,setShowOrderHistory]=useState(false);
  const [showCupHistory,setShowCupHistory]=useState(false);
  const [historyOrders,setHistoryOrders]=useState<ShopOrder[]>([]);
  const [historyStatus,setHistoryStatus]=useState<"all"|"completed"|"cancelled">("all");
  const [historyQuery,setHistoryQuery]=useState("");
  const [historyDetail,setHistoryDetail]=useState<string|null>(null);
  const [historyError,setHistoryError]=useState("");
  useEffect(()=>{if(!showOrderHistory)return;const read=()=>{try{setHistoryOrders(readOrders());setHistoryError("");}catch{setHistoryError("ไม่สามารถอ่านประวัติออเดอร์ได้");}};read();window.addEventListener("orders-changed",read);void syncOrders().catch(()=>setHistoryError("ไม่สามารถซิงก์ข้อมูลล่าสุดได้ กำลังแสดงข้อมูลที่มีบนอุปกรณ์"));return()=>window.removeEventListener("orders-changed",read);},[showOrderHistory]);
  const historicalOrders=historyOrders.filter(o=>{const date=new Date(o.createdAt);if(!Number.isFinite(date.getTime()))return false;const day=formatBangkokDate(date);return (o.status==="completed"||o.status==="cancelled")&&day>=start&&day<=end&&(historyStatus==="all"||o.status===historyStatus)&&(!historyQuery||o.number.includes(historyQuery)||o.items.some(i=>i.name.includes(historyQuery)));}).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
  const historicalDetail=historicalOrders.find(o=>o.id===historyDetail);
  const openOrderHistory=()=>{setHistoryStatus("all");setHistoryQuery("");setHistoryDetail(null);setShowOrderHistory(true);};
  const openCupHistory=()=>setShowCupHistory(true);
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
  const [selectedDay,setSelectedDay]=useState("");
  const dailyGoal=Number(goal)>0?Number(goal):0;
  const dailyMap=new Map<string,number>();
  const activeDays=new Set<string>();
  const hours=Array.from({length:24},(_,hour)=>({hour,value:0}));
  metrics.completed.forEach(s=>{
    const date=new Date(s.timestamp);
    const day=formatBangkokDate(date);
    const value=Number(s.total)||0;
    dailyMap.set(day,(dailyMap.get(day)||0)+value);
    activeDays.add(day);
    const hour=getBangkokHour(date);
    if(hours[hour])hours[hour].value+=value;
  });
  const dailyMode=days===1;
  const calendarDays=period==="7d"?7:period==="month"?Number(monthEnd.slice(8)):days;
  const daily=Array.from({length:period==="all"?0:calendarDays},(_,i)=>{
    const day=dayOffset(start,i);
    return {day,value:dailyMap.get(day)||0,active:activeDays.has(day),future:day>end};
  });
  const elapsed=daily.filter(d=>!d.future);
  const trading=elapsed.filter(d=>d.active);
  const reached=dailyGoal?trading.filter(d=>d.value>=dailyGoal).length:0;
  const missed=dailyGoal?trading.length-reached:0;
  const best=[...dailyMap.entries()].sort((a,b)=>b[1]-a[1])[0];
  const worst=[...dailyMap.entries()].sort((a,b)=>a[1]-b[1])[0];
  const peak=[...hours].sort((a,b)=>b.value-a.value)[0];
  const firstHour=hours.findIndex(h=>h.value>0);
  const lastHour=hours.reduce((last,h)=>h.value>0?h.hour:last,-1);
  const hourChart=hours.slice(firstHour<0?0:firstHour,lastHour<0?24:lastHour+1);
  const monthMap=new Map<string,number>();
  dailyMap.forEach((value,day)=>{const key=day.slice(0,7);monthMap.set(key,(monthMap.get(key)||0)+value);});
  const monthly:{day:string;value:number}[]=[];
  if(period==="all"){
    let cursor=start.slice(0,7)+"-01";
    while(cursor<=end){
      monthly.push({day:cursor,value:monthMap.get(cursor.slice(0,7))||0});
      const d=new Date(cursor+"T00:00:00Z");d.setUTCMonth(d.getUTCMonth()+1);cursor=d.toISOString().slice(0,10);
    }
  }
  const bestMonth=[...monthly].sort((a,b)=>b.value-a.value)[0];
  const selected=daily.find(d=>d.day===selectedDay&&!d.future)||elapsed[elapsed.length-1];
  const dayColor=(d:{value:number;active:boolean;future:boolean})=>d.future?"bg-stone-50 text-stone-300":!d.active?"bg-stone-100 text-stone-500":!dailyGoal?"bg-primary/10 text-primary":d.value>=dailyGoal?"bg-emerald-100 text-emerald-800":d.value>=dailyGoal/2?"bg-amber-100 text-amber-800":"bg-red-100 text-red-800";
  const chartMax=Math.max(1,dailyGoal,...daily.map(d=>d.value));
  const ranking=Object.values(metrics.completed.reduce<Record<string,{name:string;count:number;revenue:number}>>((acc,s)=>{const name=s.items||t("ไม่ระบุเมนู");const item=acc[name]??(acc[name]={name,count:0,revenue:0});item.count++;item.revenue+=Number(s.total)||0;return acc;},Object.create(null))).sort((a,b)=>b.count-a.count);
  const confirmVoid=async()=>{if(saleToVoid===null)return;const id=saleToVoid;setSaleToVoid(null);try{await voidSale(id);showToast("success",t("ยกเลิกรายการขายสำเร็จ"));}catch{showToast("error",t("ไม่สามารถยกเลิกรายการขายได้"));}};
  const refresh=async()=>{setRefreshing(true);try{await fetchSales();}finally{setRefreshing(false);}};
  return <main className="flex flex-col min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground pb-6">
    {(showOrderHistory||showCupHistory)&&<div className="fixed inset-0 z-[80] flex flex-col bg-background text-primary" role="dialog" aria-modal="true" aria-label={showCupHistory?"รายการขายทั้งหมด":"ประวัติออเดอร์"}>
      <header className="brand-header pos-header ui-page-padding shrink-0"><div className="max-w-2xl mx-auto flex items-center gap-2"><button type="button" aria-label="กลับไปรายงาน" className="ui-icon-button rounded-xl bg-white border ui-surface grid place-items-center" onClick={()=>{if(showCupHistory)setShowCupHistory(false);else if(historyDetail)setHistoryDetail(null);else setShowOrderHistory(false);}}><ArrowLeft size={20}/></button><h2 className="brand-title flex-1">{showCupHistory?"รายการขายทั้งหมด":historyDetail?"รายละเอียดออเดอร์":"ประวัติออเดอร์"}</h2><button type="button" aria-label="ปิดประวัติ" className="ui-icon-button rounded-xl bg-white border ui-surface grid place-items-center" onClick={()=>{setShowOrderHistory(false);setShowCupHistory(false);}}><X size={20}/></button></div></header>
      <section className="flex-1 overflow-y-auto ui-page-padding max-w-2xl mx-auto w-full py-4 space-y-3 pb-24">
      {showCupHistory?<><p className="text-xs text-stone-500">ช่วงวันที่ {start} – {end} · ตามช่วงที่เลือกในรายงาน</p><p className="text-sm text-stone-500">จำนวน {metrics.cupCount.toLocaleString("th-TH")} แก้ว</p><TransactionList transactions={[...metrics.allFiltered].sort((a,b)=>b.timestamp.localeCompare(a.timestamp))} onVoid={id=>{setShowCupHistory(false);setSaleToVoid(id);}} isLoading={isLoading} showDate={days>1}/></>:historyDetail&&historicalDetail?<><div className="flex justify-between items-center"><h3 className="text-xl font-bold">#{historicalDetail.number}</h3><span className={"rounded-lg px-2 py-1 text-xs "+(historicalDetail.status==="cancelled"?"bg-red-50 text-red-700":"bg-green-50 text-green-800")}>{historicalDetail.status==="cancelled"?"ยกเลิก":"ส่งมอบแล้ว"}</span></div><p className="text-xs text-stone-500">{new Date(historicalDetail.createdAt).toLocaleString("th-TH",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Bangkok"})}</p><div className="rounded-2xl bg-white border ui-surface p-4 space-y-3">{historicalDetail.items.map((item,i)=><div key={i} className="flex justify-between gap-3"><div><p>{item.name}</p><p className="text-xs text-stone-500">{item.sweetness} {item.size}</p></div><b>฿{item.price.toFixed(2)}</b></div>)}<div className="border-t pt-3 flex justify-between font-bold"><span>ยอดรวม</span><span>฿{historicalDetail.total.toFixed(2)}</span></div></div><p className="text-sm">การชำระเงิน: {historicalDetail.paidAt?"ชำระแล้ว":"ยังไม่ชำระ"}</p></>:<>
      <p className="text-xs text-stone-500">ช่วงวันที่ {start} – {end} · ตามช่วงที่เลือกในรายงาน</p>
      <div className="grid grid-cols-3 gap-1 bg-surface rounded-full p-1">{([{key:"all",label:"ทั้งหมด"},{key:"completed",label:"ส่งมอบแล้ว"},{key:"cancelled",label:"ยกเลิก"}] as const).map(s=><button key={s.key} type="button" onClick={()=>setHistoryStatus(s.key)} aria-pressed={historyStatus===s.key} className={"min-h-10 rounded-full text-xs font-medium "+(historyStatus===s.key?"bg-primary text-white":"text-stone-500")}>{s.label}</button>)}</div>
      <input aria-label="ค้นหาประวัติออเดอร์" className="w-full bg-surface rounded-xl p-3 text-sm" placeholder="ค้นหาออเดอร์" value={historyQuery} onChange={e=>setHistoryQuery(e.target.value)}/>
      {historyError&&<p role="status" className="text-xs text-amber-800">{historyError}</p>}
      {historicalOrders.map(o=><button key={o.id} type="button" onClick={()=>setHistoryDetail(o.id)} className="w-full text-left bg-white rounded-2xl border ui-surface p-4 space-y-2"><div className="flex items-center justify-between"><b className="text-lg">#{o.number.split("-").pop()}</b><span className={"rounded-lg px-2 py-1 text-xs "+(o.status==="cancelled"?"bg-red-50 text-red-700":"bg-green-50 text-green-800")}>{o.status==="cancelled"?"ยกเลิก":"ส่งมอบแล้ว"}</span></div><div className="flex justify-between text-xs text-stone-500"><span>{new Date(o.createdAt).toLocaleString("th-TH",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Bangkok"})}</span><span>{o.items.length} แก้ว</span></div><div className="border-t border-stone-100 pt-2">{o.items.map((item,i)=><p key={i} className="text-sm">{item.name} × 1</p>)}</div><div className="flex justify-between items-center"><b className="text-lg">฿{o.total.toFixed(2)}</b><span className="text-xs text-primary">รายละเอียด</span></div></button>)}
      {!historicalOrders.length&&<p className="text-center text-sm text-stone-500 py-10">ไม่มีประวัติออเดอร์ในช่วงวันที่เลือก</p>}</>}
      </section></div>}
    <header className="brand-header pos-header ui-page-padding sticky top-0 z-30 shrink-0"><div className="max-w-6xl mx-auto flex items-center gap-2">
      <Image src="/brand/logo.svg" alt="" width={40} height={31} unoptimized className="shrink-0"/>
      <div className="flex-1 min-w-0"><h1 className="brand-title">รินหลิวชา</h1><p className="text-xs text-stone-500 font-normal">{t("ภาพรวมร้าน")} · {new Intl.DateTimeFormat(language==="th"?"th-TH":"en-GB",{dateStyle:"medium",timeZone:"Asia/Bangkok"}).format(new Date(end+"T12:00:00Z"))}</p></div>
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
        <div className="flex items-center gap-2 flex-wrap"><strong className="text-4xl tabular-nums">{isLoading?<span className="inline-block h-9 w-32 rounded-lg bg-white/25 animate-pulse"/>:money(metrics.revenue)}</strong>{!isLoading&&change!==null&&<span className={"text-xs rounded-full px-2 py-1 "+(change>=0?"bg-emerald-700":"bg-red-700")}>{change>=0?"+":""}{change.toFixed(1)}%</span>}</div>
        <p className="text-xs text-white/80">{period==="all"?t("ยอดขายสะสมทั้งหมด"):change===null?t("ไม่มีฐานยอดขายช่วงก่อนหน้า"):t("เทียบช่วงก่อนหน้า")}</p>
        {target>0?<><div className="flex justify-between text-xs"><span>{t("เป้าหมาย")} {money(target)}</span><span>{isLoading?"—":progress.toFixed(0)+"%"}</span></div><div className="h-2 rounded-full bg-white/25 overflow-hidden"><div className="h-full rounded-full bg-white" style={{width:Math.min(100,progress)+"%"}}/></div><p className="text-xs flex gap-2 items-center"><Target size={16}/>{isLoading?"—":remaining>0?t("อีก")+" "+money(remaining)+" "+t("จะถึงเป้าหมาย"):t("ถึงเป้าหมายแล้ว")}</p></>:period==="all"?null:<button type="button" onClick={()=>setEditing(true)} className="text-xs underline">{t("ตั้งเป้าหมายยอดขาย")}</button>}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={openCupHistory} aria-label={t("จำนวนแก้ว")+" — ดูรายการขาย"} className="block w-full text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"><MetricCard title={t("จำนวนแก้ว")} value={metrics.cupCount} subtitle={t("เฉลี่ย")+" "+money(average)+" / "+t("แก้ว")+" · แตะดูรายการ"} icon={Coffee} isLoading={isLoading}/></button>
        <button type="button" onClick={openOrderHistory} aria-label={t("จำนวนออเดอร์")+" — ดูประวัติออเดอร์"} className="block w-full text-left rounded-2xl focus-visible:outline-2 focus-visible:outline-primary"><MetricCard title={t("จำนวนออเดอร์")} value={metrics.orderCount} subtitle={t("เฉลี่ยต่อบิล")+" "+money(metrics.aov)+" · แตะดูประวัติ"} icon={ShoppingBag} isLoading={isLoading}/></button>
        <MetricCard title={t("กำไรขั้นต้นโดยประมาณ")} value={hasCost?money(profit):"—"} subtitle={hasCost?(metrics.revenue?"Margin "+(profit/metrics.revenue*100).toFixed(1)+"%":t("ยังไม่มียอดขาย")):t("ตั้งค่าต้นทุนก่อน")} icon={Coins} isLoading={isLoading}/>
        <MetricCard title={t("ต้นทุนสินค้าโดยประมาณ")} value={hasCost?money(estimatedCost):"—"} subtitle={hasCost?money(Number(cost))+" / "+t("แก้ว"):t("ยังไม่ได้ตั้งค่า")} icon={Package} isLoading={isLoading}/>
      </div>
      <div className={panel+" space-y-3"}><h2 className="font-bold flex items-center gap-2"><Sparkles size={19}/>{t("ผู้ช่วยเจ้าของร้าน")}</h2>
        {isLoading?<div aria-busy="true" className="space-y-3 animate-pulse">{[0,1,2].map(i=><div key={i} className="flex gap-2 items-start"><div className="w-[18px] h-[18px] rounded bg-surface shrink-0"/><div className="flex-1 space-y-1.5"><div className="h-4 w-3/4 rounded bg-surface"/><div className="h-3 w-1/2 rounded bg-surface"/></div></div>)}</div>:<>
          <div className="flex gap-2 items-start"><Target size={18} className="shrink-0"/><div className="text-sm font-medium">{period==="all"?t("เลือกช่วงวันที่เพื่อดูเป้าหมาย"):!target?t("ตั้งเป้าหมายเพื่อวางแผนยอดขาย"):remaining===0?t("ทำยอดขายถึงเป้าหมายแล้ว"):extra!==null?t("ขายเพิ่มประมาณ")+" "+extra+" "+t("แก้วเพื่อถึงเป้าหมาย"):t("ยอดขายที่เหลือ")+" "+money(remaining)}<p className="text-xs text-stone-500">{t("อิงราคาขายเฉลี่ยจริงในช่วงที่เลือก")}</p></div></div>
          <div className="flex gap-2 items-start"><TrendingUp size={18} className="shrink-0"/><div className="text-sm font-medium">{dailyMode&&peak?.value?t("ช่วงขายดีที่สุด")+" "+String(peak.hour).padStart(2,"0")+":00":!dailyMode&&best?t("วันที่ขายดีที่สุด")+" "+dateLabel(best[0],{day:"numeric",month:"short"}):t("ยังไม่มีข้อมูลช่วงขายดี")}<p className="text-xs text-stone-500">{dailyMode&&peak?.value?money(peak.value):!dailyMode&&best?money(best[1]):t("รอข้อมูลการขาย")}</p></div></div>
          <div className="flex gap-2 items-start"><Coffee size={18} className="shrink-0"/><div className="text-sm font-medium">{ranking[0]?.name||t("ยังไม่มีเมนูขายดี")}<p className="text-xs text-stone-500">{ranking[0]?ranking[0].count+" "+t("แก้ว")+" · "+(ranking[0].count/metrics.cupCount*100).toFixed(1)+"%":t("รอข้อมูลการขาย")}</p></div></div>
        </>}
      </div>
      {isLoading?<div className={panel+" space-y-3 animate-pulse"} aria-busy="true"><div className="h-5 w-40 rounded bg-surface"/><div className="h-3 w-28 rounded bg-surface"/>{period==="month"?<div className="grid grid-cols-7 gap-1">{Array.from({length:Number(monthEnd.slice(8))},(_,i)=><div key={i} className="aspect-square rounded-lg bg-surface"/>)}</div>:<div className="flex items-end gap-2 h-40">{[35,55,40,80,60,90,45].map((h,i)=><div key={i} className="flex-1 rounded-t bg-surface" style={{height:h+"%"}}/>)}</div>}<div className="border-t pt-3 flex justify-between"><div className="h-4 w-24 rounded bg-surface"/><div className="h-4 w-20 rounded bg-surface"/></div></div>:dailyMode?<div className={panel+" space-y-3"}>
        <h2 className="font-bold">{t("ช่วงเวลาขายดี")}</h2><p className="text-xs text-stone-500">{t("ยอดขายแยกตามชั่วโมง")}</p>
        <div className="overflow-x-auto"><div className="flex items-end gap-2 h-40" style={{minWidth:Math.max(280,hourChart.length*32)}}>{hourChart.map(h=><div key={h.hour} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center"><span className="text-[10px]">{h.value?money(h.value):"—"}</span><div className={"w-full rounded-t "+(h.value>0&&h.hour===peak.hour?"bg-primary":"bg-primary/25")} style={{height:(h.value/Math.max(1,peak.value)*75)+"%"}}/><span className="text-[10px] text-stone-500">{String(h.hour).padStart(2,"0")}:00</span></div>)}</div></div>
        <div className="border-t pt-3 flex justify-between text-sm"><span>{t("ช่วงขายดีที่สุด")}</span><strong>{peak.value?String(peak.hour).padStart(2,"0")+":00 – "+String(peak.hour+1).padStart(2,"0")+":00 · "+money(peak.value):"—"}</strong></div>
      </div>:period==="all"?<div className={panel+" space-y-3"}><h2 className="font-bold">{t("การเติบโตของยอดขายรายเดือน")}</h2><div className="overflow-x-auto"><div className="flex items-end gap-3 h-44" style={{minWidth:Math.max(280,monthly.length*65)}}>{monthly.map(m=><div key={m.day} className="flex-1 h-full flex flex-col items-center justify-end"><span className="text-xs">{money(m.value)}</span><div className={"w-full max-w-16 rounded-t "+(m.day===bestMonth?.day?"bg-primary":"bg-primary/30")} style={{height:m.value/Math.max(1,bestMonth?.value||0)*75+"%"}}/><span className="text-[10px]">{dateLabel(m.day,{month:"short",year:"2-digit"})}</span></div>)}</div></div><div className="border-t pt-3 text-sm flex justify-between"><span>{t("เดือนที่ขายดีที่สุด")}</span><strong>{bestMonth?.value?dateLabel(bestMonth.day,{month:"long",year:"numeric"})+" · "+money(bestMonth.value):"—"}</strong></div></div>:<>
        <div className="grid grid-cols-2 gap-2.5">{[{label:"วันที่ถึงเป้า",value:dailyGoal?reached+" "+t("วัน"):"—",color:"text-emerald-700"},{label:"วันที่ไม่ถึงเป้า",value:dailyGoal?missed+" "+t("วัน"):"—",color:"text-amber-700"},{label:"ยอดขายเฉลี่ยต่อวันขาย",value:money(trading.length?metrics.revenue/trading.length:0),color:"text-primary"},{label:"อัตราวันที่ถึงเป้า",value:dailyGoal&&trading.length?Math.round(reached/trading.length*100)+"%":"—",color:"text-primary"}].map(m=><div key={m.label} className={panel}><p className="text-xs text-stone-500">{t(m.label)}</p><strong className={"text-xl "+m.color}>{m.value}</strong></div>)}</div>
        <div className={panel+" space-y-3"}><h2 className="font-bold">{t(period==="month"?"ปฏิทินยอดขาย":"ยอดขายเทียบเป้าหมายรายวัน")}</h2><p className="text-xs text-stone-500">{dailyGoal?t("เป้าหมายต่อวัน")+" "+money(dailyGoal):t("ตั้งเป้าหมายเพื่อดูผลเทียบเป้า")}</p>
        {period==="month"?<div className="grid grid-cols-7 gap-1">{["จ.","อ.","พ.","พฤ.","ศ.","ส.","อา."].map(d=><span key={d} className="text-center text-xs text-stone-500">{d}</span>)}{Array.from({length:(new Date(start+"T00:00:00Z").getUTCDay()+6)%7},(_,i)=><span key={"blank"+i}/>)}{daily.map(d=><button key={d.day} type="button" disabled={d.future} onClick={()=>setSelectedDay(d.day)} className={"aspect-square rounded-lg text-sm font-medium "+dayColor(d)+(selected?.day===d.day?" ring-2 ring-primary ring-inset":"")}>{Number(d.day.slice(8))}</button>)}</div>:<div className="overflow-x-auto"><div className="relative flex items-end gap-2 h-44" style={{minWidth:Math.max(280,daily.length*38)}}>{dailyGoal>0&&<div className="absolute left-0 right-0 border-t border-dashed border-amber-600 pointer-events-none" style={{bottom:20+dailyGoal/chartMax*100}}/>}{daily.map(d=><button type="button" key={d.day} disabled={d.future} onClick={()=>setSelectedDay(d.day)} className="flex-1 h-full flex flex-col justify-end items-center"><span className="text-[10px]">{d.future?"":money(d.value)}</span><div className={"w-full rounded-t "+(d.future?"bg-stone-100":dailyGoal&&d.value>=dailyGoal?"bg-emerald-600":"bg-primary/35")} style={{height:d.future?0:Math.max(d.active?2:0,d.value/chartMax*100)}}/><span className="text-xs h-5">{dateLabel(d.day,{day:"numeric"})}</span></button>)}</div></div>}
        <div className="flex flex-wrap gap-2 text-[10px]">{(dailyGoal?[["bg-emerald-100","ถึงเป้า"],["bg-amber-100","50–99%"],["bg-red-100","ต่ำกว่า 50%"]]:[["bg-primary/10","มียอดขาย"]]).map(([cls,label])=><span key={label} className={cls+" rounded px-2 py-1"}>{t(label)}</span>)}<span className="bg-stone-100 rounded px-2 py-1">{t("ไม่มียอดขาย")}</span></div>
        {selected&&<div className="border-t pt-3"><p className="text-xs text-stone-500">{dateLabel(selected.day,{dateStyle:"long"})}</p><div className="flex justify-between items-center"><strong className="text-xl text-primary">{money(selected.value)}</strong><span className="text-xs">{!selected.active?t("ไม่มียอดขาย"):dailyGoal?Math.round(selected.value/dailyGoal*100)+"% "+t("ของเป้า"):"—"}</span></div>{dailyGoal>0&&<div className="h-1.5 rounded-full bg-stone-100 mt-2 overflow-hidden"><div className="h-full bg-primary" style={{width:Math.min(100,selected.value/dailyGoal*100)+"%"}}/></div>}</div>}
        <div className="border-t pt-3 grid grid-cols-2 gap-2 text-sm"><div><p className="text-xs text-stone-500">{t("วันที่ขายดีที่สุด")}</p><strong>{best?dateLabel(best[0],{day:"numeric",month:"short"})+" · "+money(best[1]):"—"}</strong></div><div><p className="text-xs text-stone-500">{t("วันที่ขายน้อยที่สุด")}</p><strong>{worst?dateLabel(worst[0],{day:"numeric",month:"short"})+" · "+money(worst[1]):"—"}</strong></div></div><p className="text-xs text-stone-500">{t("วันที่ไม่มียอดขายไม่นับเป็นวันที่ไม่ถึงเป้า เนื่องจากยังไม่มีข้อมูลวันหยุดร้าน")}</p>
        </div>
      </>}
      <div className={panel+" space-y-3"}><div className="flex items-center justify-between"><h2 className="font-bold">{t("เมนูขายดี")}</h2>{ranking.length>3&&<button type="button" className="text-xs underline min-h-10" onClick={()=>setShowAll(!showAll)}>{t(showAll?"แสดงน้อยลง":"ดูทั้งหมด")}</button>}</div>
        {isLoading?<div className="space-y-3 animate-pulse" aria-busy="true">{[0,1,2].map(i=><div key={i} className="pb-2"><div className="flex items-center gap-2"><div className="w-6 h-6 rounded-full bg-surface"/><div className="h-4 flex-1 rounded bg-surface"/><div className="h-4 w-12 rounded bg-surface"/></div><div className="h-1.5 mt-1 rounded-full bg-surface"/></div>)}</div>:!ranking.length?<p className="text-center text-xs text-stone-500 py-6">{t(isLoading?"กำลังโหลด...":"ไม่มีข้อมูลการขาย")}</p>:ranking.slice(0,showAll?ranking.length:3).map((m,i)=><div key={m.name} className="border-b border-stone-100 pb-2 last:border-0"><div className="flex items-center gap-2"><span className="rounded-full bg-surface w-6 h-6 grid place-items-center text-xs shrink-0">{i+1}</span><span className="flex-1 text-sm font-medium break-words">{m.name}</span><span className="text-xs shrink-0">{m.count} {t("แก้ว")}</span><strong className="text-sm shrink-0">{money(m.revenue)}</strong></div><div className="flex items-center gap-2 mt-1"><div className="flex-1 bg-surface rounded-full h-1.5"><div className="bg-primary rounded-full h-full" style={{width:m.count/metrics.cupCount*100+"%"}}/></div><span className="text-[10px]">{(m.count/metrics.cupCount*100).toFixed(1)}%</span></div></div>)}
      </div>
    </section>
    <ConfirmModal isOpen={saleToVoid!==null} onClose={()=>setSaleToVoid(null)} onConfirm={confirmVoid} title={t("ยืนยันการยกเลิกรายการขาย")} message={t("คุณแน่ใจหรือไม่ที่จะยกเลิกรายการขายนี้?")} confirmText={t("ยกเลิกรายการขาย")} cancelText={t("ยกเลิก")} variant="danger"/>
    <ToastNotification show={toast.show} type={toast.type} title={toast.title} subtitle={toast.subtitle}/>
  </main>;
}
