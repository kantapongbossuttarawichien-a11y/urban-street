"use client";
import { Plus } from "lucide-react";
import { MenuItem } from "@/types";
import { ProductThumbnail } from "./ProductThumbnail";
interface MenuCardProps { item: MenuItem; onAdd: (item: MenuItem) => void; }
export function MenuCard({ item, onAdd }: MenuCardProps) {
  return (
    <button type="button" onClick={() => onAdd(item)} aria-label={`เพิ่ม ${item.name} ราคา ${item.price} บาท`} className="pos-card flex flex-col w-full h-full text-left overflow-hidden transition-colors active:bg-stone-50">
      <div className="h-[74px] w-full bg-[#EEE7DC] flex items-center justify-center overflow-hidden">
        <ProductThumbnail name={item.name} size={80} className="h-full w-auto aspect-square" />
      </div>
      <div className="flex flex-col flex-1 justify-between px-2.5 py-2 gap-1">
        <h3 className="text-[13px] font-medium leading-snug break-words">{item.name}</h3>
        <div className="flex items-center justify-between gap-2">
          <span className="font-medium text-sm tabular-nums">฿{item.price.toLocaleString()}</span>
          <span className="w-6 h-6 rounded-full bg-primary text-white grid place-items-center"><Plus size={14} strokeWidth={1.8} aria-hidden="true" /></span>
        </div>
      </div>
    </button>
  );
}
