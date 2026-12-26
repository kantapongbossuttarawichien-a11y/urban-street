"use client";
import {useEffect,useState} from "react";
import {CreditCard,ChevronRight,LockKeyhole} from "lucide-react";
import { BackButton } from "@/components/ui/BackButton";
import {promptPayPayload,paymentMatrix} from "@/lib/promptpay";
export function PaymentSettings(){
 const [phone,setPhone]=useState("");const [draft,setDraft]=useState("");const [message,setMessage]=useState("");
 const [view,setView]=useState<"closed"|"unlock"|"edit">("closed");
 const [pin,setPin]=useState("");
 const [ready,setReady]=useState(false);const [saving,setSaving]=useState(false);
 useEffect(()=>{let active=true;const load=async()=>{try{const r=await fetch("/api/shop-settings",{cache:"no-store"});if(!r.ok)throw Error();const d=await r.json();if(active){setPhone(d.phone);setReady(true);}}catch{if(active)setMessage("โหลดเบอร์พร้อมเพย์ส่วนกลางไม่สำเร็จ");}};void load();const timer=setInterval(()=>void load(),30000);return()=>{active=false;clearInterval(timer);};},[]);
 function close(){setView("closed");setPin("");setDraft("");setMessage("");}
 function open(){try{setDraft(phone);setMessage("");setView("unlock");}catch{setMessage("อ่านการตั้งค่าไม่ได้");}}
 function unlock(){setMessage("");if(pin.length!==4)return;setView("edit");}
 async function save(){setSaving(true);try{promptPayPayload(draft,1);const r=await fetch("/api/shop-settings",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({phone:draft.trim(),pin})});if(!r.ok){const err=await r.json().catch(()=>({error:"บันทึกส่วนกลางไม่สำเร็จ"}));throw Error(err.error||"บันทึกส่วนกลางไม่สำเร็จ");}const d=await r.json();setPhone(d.phone);close();}catch(e){setMessage(e instanceof Error?e.message:"บันทึกไม่สำเร็จ");}finally{setSaving(false);}}
 return <><button type="button" disabled={!ready} onClick={open} className="flex items-center gap-3 min-h-16 w-full rounded-2xl border ui-surface bg-white px-3 text-sm text-left"><CreditCard size={18}/><span className="flex-1">การชำระเงิน PromptPay</span><span className="text-xs text-stone-500">{phone?"•••• "+phone.slice(-4):"ยังไม่ตั้งค่า"}</span><ChevronRight size={16}/></button>
 {view==="closed"&&message&&<p role="status" className="text-xs text-red-700">{message}</p>}
 {view!=="closed"&&<div role="dialog" aria-modal="true" aria-label="ตั้งค่า PromptPay" className="payment-settings-dialog fixed inset-0 z-[100] bg-background overflow-y-auto"><div className="payment-dialog-panel"><header className="brand-header pos-header sticky top-0 z-30 ui-page-padding"><div className="payment-settings-header max-w-md mx-auto flex items-center gap-2"><BackButton label="กลับไปหน้าตั้งค่า" onClick={close} /><h1 className="brand-title">การชำระเงิน PromptPay</h1></div></header><section className="payment-settings-workspace max-w-md mx-auto ui-page-padding py-4 space-y-3"><div className="rounded-2xl border ui-surface bg-white p-4 space-y-3">
 {view==="edit"?<><label className="block text-sm">เบอร์มือถือที่ผูกพร้อมเพย์<input type="tel" autoComplete="off" value={draft} onChange={e=>setDraft(e.target.value)} className="block w-full min-h-11 border rounded-xl px-3 mt-2"/></label><button disabled={saving} onClick={()=>void save()} className="w-full ui-button-primary bg-primary text-white rounded-xl">บันทึก</button></>:<><LockKeyhole size={24}/><h2 className="font-semibold">ใส่ PIN เพื่อปลดล็อก</h2><p className="text-xs text-stone-500">PIN 4 หลักสำหรับป้องกันการแก้ไขผ่านหน้าจอนี้</p><input aria-label="PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,""))} className="w-full min-h-11 border rounded-xl px-3" placeholder="PIN 4 หลัก"/><button disabled={pin.length!==4} onClick={unlock} className="w-full ui-button-primary bg-primary text-white rounded-xl disabled:opacity-40">ปลดล็อก</button></>}
 <p role="status" className="text-xs text-red-700">{message}</p></div></section></div></div>}</>;
}
export function PaymentQR({phone,total}:{phone:string;total:number}){
 try{const matrix=paymentMatrix(promptPayPayload(phone,total));return <svg viewBox="0 0 45 45" className="w-56 max-w-full mx-auto bg-white" shapeRendering="crispEdges" role="img" aria-label="PromptPay QR"><rect width="45" height="45" fill="white"/><path fill="black" d={matrix.flatMap((row,y)=>row.map((v,x)=>v?`M${x+4} ${y+4}h1v1h-1z`:"")).join("")}/></svg>;}catch(e){return <p className="text-sm text-red-700">{e instanceof Error?e.message:"สร้าง QR ไม่สำเร็จ"}</p>;}
}
