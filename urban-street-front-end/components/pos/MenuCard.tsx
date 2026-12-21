"use client";
import { Coffee, Plus } from "lucide-react";
import { MenuItem } from "@/types";
import { cn } from "@/lib/utils";
interface MenuCardProps { item: MenuItem; onAdd: (item: MenuItem) => void; }
export function MenuCard({ item, onAdd }: MenuCardProps) {
  return (
    <button type="button" onClick={() => onAdd(item)} aria-label={`เพิ่ม ${item.name} ราคา ${item.price} บาท`} className="pos-card flex flex-col justify-between w-full text-left p-3.5 sm:p-5 gap-3 transition-colors active:scale-[.98]">
      <div className="flex items-center justify-between gap-2"><span className={cn("w-10 h-10 sm:w-12 sm:h-12 rounded-xl grid place-items-center shrink-0", item.color || "bg-surface")}><Coffee size={21} strokeWidth={1.6} aria-hidden="true" /></span><span className="font-bold text-lg sm:text-xl tabular-nums">฿{item.price}</span></div>
      <div className="flex items-end justify-between gap-2"><h3 className="text-sm sm:text-base font-bold leading-snug break-words min-w-0">{item.name}</h3><span className="w-8 h-8 rounded-full bg-primary text-white grid place-items-center shrink-0" aria-hidden="true"><Plus size={17} /></span></div>
    </button>
  );
}
