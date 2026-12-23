"use client";
import {useEffect,useState} from "react";
import {PAYMENT_KEY,promptPayPayload,paymentMatrix} from "@/lib/promptpay";
export function PaymentSettings(){
 const [phone,setPhone]=useState("");const [message,setMessage]=useState("");
 useEffect(()=>{try{setPhone(localStorage.getItem(PAYMENT_KEY)||"");}catch { setMessage("ไม่สามารถอ่านการตั้งค่าในเครื่องได้"); }},[]);
 return <section className="rounded-2xl border ui-surface bg-white p-3 space-y-3"><h2 className="font-semibold">การชำระเงิน PromptPay</h2><label className="block text-sm">เบอร์มือถือที่ผูกพร้อมเพย์<input type="tel" autoComplete="off" value={phone} onChange={e=>{setPhone(e.target.value);setMessage("");}} className="block w-full min-h-11 border rounded-xl px-3 mt-2" placeholder="08XXXXXXXX"/></label><button className="ui-button-primary bg-primary text-white rounded-xl px-4" onClick={()=>{try{if(phone.trim())promptPayPayload(phone,1);localStorage.setItem(PAYMENT_KEY,phone.trim());setMessage("บันทึกแล้ว");}catch(e){setMessage(e instanceof Error?e.message:"บันทึกไม่สำเร็จ");}}}>บันทึก</button><p role="status" className="text-xs text-stone-500">{message||"ตรวจสอบชื่อผู้รับในแอปธนาคารก่อนรับชำระ"}</p></section>;
}
export function PaymentQR({phone,total}:{phone:string;total:number}){
 try{const matrix=paymentMatrix(promptPayPayload(phone,total));return <svg viewBox="0 0 45 45" className="w-56 max-w-full mx-auto bg-white" shapeRendering="crispEdges" role="img" aria-label="PromptPay QR"><rect width="45" height="45" fill="white"/><path fill="black" d={matrix.flatMap((row,y)=>row.map((v,x)=>v?`M${x+4} ${y+4}h1v1h-1z`:"")).join("")}/></svg>;}catch(e){return <p className="text-sm text-red-700">{e instanceof Error?e.message:"สร้าง QR ไม่สำเร็จ"}</p>;}
}
