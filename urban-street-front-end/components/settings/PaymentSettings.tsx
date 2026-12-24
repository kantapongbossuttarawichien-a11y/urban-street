"use client";
import {useEffect,useState} from "react";
import {CreditCard,ChevronRight,LockKeyhole} from "lucide-react";
import {PAYMENT_KEY,promptPayPayload,paymentMatrix} from "@/lib/promptpay";
const PIN_KEY="rinliu.payment.pin.v1";
async function digest(pin:string,salt:string){
 const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(pin),"PBKDF2",false,["deriveBits"]);
 const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt:new TextEncoder().encode(salt),iterations:210000,hash:"SHA-256"},key,256);
 return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,"0")).join("");
}
export function PaymentSettings(){
 const [phone,setPhone]=useState("");const [draft,setDraft]=useState("");const [message,setMessage]=useState("");
 const [view,setView]=useState<"closed"|"setup"|"unlock"|"edit">("closed");
 const [pin,setPin]=useState("");const [confirm,setConfirm]=useState("");const [busy,setBusy]=useState(false);
 const [ready,setReady]=useState(false);
 useEffect(()=>{try{setPhone(localStorage.getItem(PAYMENT_KEY)||"");setReady(true);}catch{setMessage("อ่านการตั้งค่าไม่ได้");}},[]);
 function close(){setView("closed");setPin("");setConfirm("");setDraft("");setMessage("");}
 function open(){try{setDraft(phone);setMessage("");setView(localStorage.getItem(PIN_KEY)?"unlock":"setup");}catch{setMessage("อ่านการตั้งค่าไม่ได้");}}
 async function unlock(){
  setBusy(true);setMessage("");
  try{
   if(!/^\d{6}$/.test(pin))throw new Error("กรุณาใส่ PIN 6 หลัก");
   const raw=localStorage.getItem(PIN_KEY);
   if(view==="setup"){
    if(raw)throw new Error("มี PIN แล้ว กรุณาเปิดใหม่");
    if(pin!==confirm)throw new Error("PIN ไม่ตรงกัน");
    const salt=crypto.randomUUID();localStorage.setItem(PIN_KEY,JSON.stringify({salt,hash:await digest(pin,salt)}));
   }else{
    if(!raw)throw new Error("ไม่พบ PIN");
    const v=JSON.parse(raw);
    if(await digest(pin,v.salt)!==v.hash)throw new Error("PIN ไม่ถูกต้อง");
   }
   setPin("");setConfirm("");setView("edit");
  }catch(e){setMessage(e instanceof Error?e.message:"ปลดล็อกไม่สำเร็จ");}finally{setBusy(false);}
 }
 function save(){try{promptPayPayload(draft,1);localStorage.setItem(PAYMENT_KEY,draft.trim());setPhone(draft.trim());close();}catch(e){setMessage(e instanceof Error?e.message:"บันทึกไม่สำเร็จ");}}
 return <><button type="button" disabled={!ready} onClick={open} className="flex items-center gap-3 min-h-12 w-full rounded-2xl border ui-surface bg-white px-3 text-sm text-left"><CreditCard size={18}/><span className="flex-1">การชำระเงิน PromptPay</span><span className="text-xs text-stone-500">{phone?"•••• "+phone.slice(-4):"ยังไม่ตั้งค่า"}</span><ChevronRight size={16}/></button>
 {view==="closed"&&message&&<p role="status" className="text-xs text-red-700">{message}</p>}
 {view!=="closed"&&<div role="dialog" aria-modal="true" aria-label="ตั้งค่า PromptPay" className="fixed inset-0 z-[100] bg-background overflow-y-auto"><header className="brand-header pos-header sticky top-0 ui-page-padding"><button disabled={busy} onClick={close} className="min-h-11 text-primary font-semibold">‹ กลับตั้งค่า</button></header><section className="max-w-md mx-auto ui-page-padding py-4 space-y-3"><h1 className="brand-title">การชำระเงิน PromptPay</h1><div className="rounded-2xl border ui-surface bg-white p-4 space-y-3">
 {view==="edit"?<><label className="block text-sm">เบอร์มือถือที่ผูกพร้อมเพย์<input type="tel" autoComplete="off" value={draft} onChange={e=>setDraft(e.target.value)} className="block w-full min-h-11 border rounded-xl px-3 mt-2"/></label><button onClick={save} className="w-full ui-button-primary bg-primary text-white rounded-xl">บันทึก</button></>:<><LockKeyhole size={24}/><h2 className="font-semibold">{view==="setup"?"ตั้ง PIN สำหรับแก้ไขเบอร์":"ใส่ PIN เพื่อปลดล็อก"}</h2><p className="text-xs text-stone-500">PIN 6 หลักสำหรับป้องกันการแก้ไขผ่านหน้าจอนี้</p><input aria-label="PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={pin} onChange={e=>setPin(e.target.value.replace(/\D/g,""))} className="w-full min-h-11 border rounded-xl px-3" placeholder="PIN 6 หลัก"/>{view==="setup"&&<input aria-label="ยืนยัน PIN" type="password" inputMode="numeric" autoComplete="off" maxLength={6} value={confirm} onChange={e=>setConfirm(e.target.value.replace(/\D/g,""))} className="w-full min-h-11 border rounded-xl px-3" placeholder="ยืนยัน PIN"/>}<button disabled={busy||pin.length!==6||(view==="setup"&&confirm.length!==6)} onClick={()=>void unlock()} className="w-full ui-button-primary bg-primary text-white rounded-xl disabled:opacity-40">{view==="setup"?"ตั้ง PIN และปลดล็อก":"ปลดล็อก"}</button></>}
 <p role="status" className="text-xs text-red-700">{message}</p></div></section></div>}</>;
}
export function PaymentQR({phone,total}:{phone:string;total:number}){
 try{const matrix=paymentMatrix(promptPayPayload(phone,total));return <svg viewBox="0 0 45 45" className="w-56 max-w-full mx-auto bg-white" shapeRendering="crispEdges" role="img" aria-label="PromptPay QR"><rect width="45" height="45" fill="white"/><path fill="black" d={matrix.flatMap((row,y)=>row.map((v,x)=>v?`M${x+4} ${y+4}h1v1h-1z`:"")).join("")}/></svg>;}catch(e){return <p className="text-sm text-red-700">{e instanceof Error?e.message:"สร้าง QR ไม่สำเร็จ"}</p>;}
}
