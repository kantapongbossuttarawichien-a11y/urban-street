"use client";
import { Coffee, Plus } from "lucide-react";
import { MenuItem } from "@/types";
import { cn } from "@/lib/utils";
interface MenuCardProps { item: MenuItem; onAdd: (item: MenuItem) => void; }
export function MenuCard({ item, onAdd }: MenuCardProps) {
  return (
    <button type="button" onClick={() => onAdd(item)} aria-label={`เพิ่ม ${item.name} ราคา ${item.price} บาท`} className="pos-card flex flex-col justify-between w-full text-left p-2.5 gap-2 transition-colors active:bg-stone-50">
      <div className="flex items-center gap-2 min-w-0">
        <span className={cn("w-7 h-7 rounded-md grid place-items-center shrink-0", item.color || "bg-surface")}><Coffee size={15} strokeWidth={1.6} aria-hidden="true" /></span>
        <h3 className="text-[13px] font-medium leading-snug break-words min-w-0">{item.name}</h3>
      </div>
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold text-sm tabular-nums">฿{item.price}</span>
        <Plus size={16} strokeWidth={1.7} className="text-stone-500" aria-hidden="true" />
      </div>
    </button>
  );
}
