"use client";
import { useEffect, useState } from "react";
type Event = {id:string;source:string;amount:number;currency:string;observedAt:string;status:string;possibleDuplicate?:boolean};
export default function PaymentEventInbox({total,orderCreatedAt}:{total:number;orderCreatedAt:string}){
 const [events,setEvents]=useState<Event[]>([]);
 const [error,setError]=useState("");
 useEffect(()=>{
  let active=true;
  const load=async()=>{
   if(document.visibilityState==="hidden")return;
   try{
    const response=await fetch("/api/payment-events",{cache:"no-store"});
    if(!response.ok)throw new Error("Payment backend not ready");
    const data=await response.json();
    if(active){setEvents(Array.isArray(data.events)?data.events:[]);setError("");}
   }catch{if(active)setError("ยังโหลดแจ้งเตือนเงินเข้าไม่ได้ — รอติดตั้ง Google Apps Script");}
  };
  void load();const timer=setInterval(()=>{void load();},10000);
  return()=>{active=false;clearInterval(timer);};
 },[]);
 const createdAt=Date.parse(orderCreatedAt);
 // Never suggest a payment observed before this order was created.
 // This is only a candidate notification, not a verified order match.
 const visible=events.filter(e=>e.amount===total&&Number.isFinite(createdAt)&&Number.isFinite(Date.parse(e.observedAt))&&Date.parse(e.observedAt)>=createdAt).slice(0,8);
 return <section className="bg-white rounded-2xl p-4 space-y-3">
  <div><h3 className="font-semibold">แจ้งเตือนเงินเข้า</h3><p className="text-xs text-stone-500">จาก LINE Krungthai Connext · ข้อมูลยังไม่ผ่านการยืนยันจากธนาคาร</p></div>
  {error&&<p role="status" className="text-xs text-amber-800">{error}</p>}
  {!visible.length&&!error&&<p className="text-sm text-stone-500">ยังไม่พบแจ้งเตือนเงินเข้าหลังสร้างออเดอร์นี้</p>}
  {visible.map(e=><div key={e.id} className="flex justify-between gap-3 border-t border-stone-100 pt-3">
   <div><p className="font-medium">฿{e.amount.toFixed(2)}</p><p className="text-xs text-stone-500">{new Date(e.observedAt).toLocaleString("th-TH",{timeZone:"Asia/Bangkok"})}</p>{e.possibleDuplicate&&<p className="text-xs text-amber-700">อาจเป็นแจ้งเตือนซ้ำ</p>}</div>
   <span className="text-xs font-medium text-green-800 self-start rounded-lg bg-green-50 px-2 py-1">พบแจ้งเตือนเงินเข้า</span>
  </div>)}
  <p className="text-xs text-stone-500">ยอดเงินเท่ากันไม่ได้ยืนยันว่าเป็นออเดอร์นี้ กรุณาตรวจสอบบัญชีธนาคารก่อนกดยืนยันรับเงิน</p>
 </section>;
}
