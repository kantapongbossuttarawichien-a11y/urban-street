"use client";
import { useEffect, useRef, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { ProductThumbnail } from "./ProductThumbnail";
import { useLanguage } from "@/components/LanguageProvider";

export function MenuImagePicker({name,image,onChange,disabled}: {name:string;image?:string;onChange:(image?:string)=>void;disabled:boolean}) {
  const {t}=useLanguage();
  const input=useRef<HTMLInputElement>(null);
  const [source,setSource]=useState<string>();
  const [dimensions,setDimensions]=useState({w:1,h:1});
  const [zoom,setZoom]=useState(1);
  const [x,setX]=useState(50);
  const [y,setY]=useState(50);
  const [error,setError]=useState("");
  const photo=useRef<HTMLImageElement>(null);
  useEffect(()=>()=>{if(source) URL.revokeObjectURL(source)},[source]);
  const side=Math.min(dimensions.w,dimensions.h)/zoom;
  const left=(dimensions.w-side)*x/100;
  const top=(dimensions.h-side)*y/100;
  function crop(){
    if(!photo.current?.complete || !photo.current.naturalWidth)return;
    const canvas=document.createElement("canvas");
    const ctx=canvas.getContext("2d");
    if(!ctx)return;
    for(const size of [384,320,256,192]){
      canvas.width=canvas.height=size;
      ctx.fillStyle="#fff";ctx.fillRect(0,0,size,size);
      ctx.drawImage(photo.current,left,top,side,side,0,0,size,size);
      for(const quality of [.85,.7,.55,.4]){
        const data=canvas.toDataURL("image/webp",quality);
        const result=data.startsWith("data:image/webp")?data:canvas.toDataURL("image/jpeg",quality);
        if(result.length<=40000){onChange(result);setSource(undefined);setError("");return;}
      }
    }
    setError(t("รูปมีขนาดใหญ่เกินไป"));
  }
  return <div className="w-24 shrink-0 space-y-1">
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="hidden" onChange={e=>{
      const file=e.target.files?.[0];e.target.value="";if(!file)return;
      if(file.size>20*1024*1024){setError(t("รูปมีขนาดใหญ่เกินไป"));return;}
      setError("");setZoom(1);setX(50);setY(50);setSource(URL.createObjectURL(file));
    }}/>
    <button type="button" disabled={disabled} onClick={()=>input.current?.click()} aria-label={t(image?"เปลี่ยนรูป":"เพิ่มรูป")} className="relative block w-24 h-24 rounded-2xl overflow-hidden">
      <ProductThumbnail name={name} image={image} size={104} className="w-full h-full object-cover"/>
      <span className="absolute bottom-1 right-1 rounded-full bg-primary text-white w-7 h-7 grid place-items-center"><Plus size={16}/></span>
    </button>
    {image&&<button type="button" disabled={disabled} onClick={()=>onChange(undefined)} className="text-xs flex items-center gap-1 text-stone-600"><Trash2 size={12}/>{t("ลบรูป")}</button>}
    {!source&&error&&<p role="alert" className="text-xs text-red-700">{error}</p>}
    {source&&<div role="dialog" aria-modal="true" aria-label={t("ตัดรูป")} className="fixed inset-0 z-[1100] bg-background flex flex-col items-center justify-center gap-4 p-5 overflow-y-auto">
      <h2 className="font-bold text-lg">{t("ตัดรูป")} · 1:1</h2>
      <div className="relative w-full max-w-[320px] aspect-square overflow-hidden rounded-xl bg-stone-200 touch-none" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!e.currentTarget.hasPointerCapture(e.pointerId))return;const w=e.currentTarget.clientWidth;setX(v=>Math.max(0,Math.min(100,v-e.movementX*side/w/Math.max(1,dimensions.w-side)*100)));setY(v=>Math.max(0,Math.min(100,v-e.movementY*side/w/Math.max(1,dimensions.h-side)*100)));}}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={photo} src={source} alt="" draggable={false} onLoad={e=>setDimensions({w:e.currentTarget.naturalWidth,h:e.currentTarget.naturalHeight})} onError={()=>{setSource(undefined);setError(t("ไม่สามารถเปิดรูปนี้ได้"))}} className="absolute max-w-none pointer-events-none" style={{width:`${dimensions.w/side*100}%`,height:`${dimensions.h/side*100}%`,left:`${-left/side*100}%`,top:`${-top/side*100}%`}}/>
      </div>
      <div className="w-full max-w-[320px] space-y-2">{[[t("ซูม"),zoom,setZoom,1,3,.05],[t("ตำแหน่งแนวนอน"),x,setX,0,100,1],[t("ตำแหน่งแนวตั้ง"),y,setY,0,100,1]].map(([label,value,set,min,max,step])=><label key={String(label)} className="block text-xs">{String(label)}<input className="w-full accent-primary" type="range" value={Number(value)} min={Number(min)} max={Number(max)} step={Number(step)} onChange={e=>(set as (n:number)=>void)(Number(e.target.value))}/></label>)}</div>
      {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
      <button type="button" onClick={crop} className="w-full max-w-[320px] min-h-12 rounded-full bg-primary text-white">{t("ใช้รูปนี้")}</button>
      <button type="button" onClick={()=>{setSource(undefined);setError("")}} className="min-h-11">{t("ยกเลิก")}</button>
    </div>}
  </div>;
}
