"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { memo } from "react";
import { Plus } from "lucide-react";
import { MenuItem } from "@/types";
import { ProductThumbnail } from "./ProductThumbnail";

interface MenuCardProps { item: MenuItem; onAdd: (item: MenuItem) => void; }

export const MenuCard = memo(function MenuCard({ item, onAdd }: MenuCardProps) {
  const { t } = useLanguage();
  const tags = [...new Set(item.details?.tags ?? [])].filter(Boolean);
  return (
    <article className="flex flex-col w-full h-full min-w-0 overflow-hidden rounded-xl bg-white border border-stone-200/70 shadow-sm text-left">
      <div className="relative w-full aspect-square overflow-hidden rounded-t-xl bg-surface [&_.product-thumb]:block [&_.product-thumb]:w-full [&_.product-thumb]:h-full [&_.product-thumb]:object-contain">
        <ProductThumbnail name={item.name} image={item.details?.image} size={320} />
        {tags.length > 0 && (
          <div className="pointer-events-none absolute inset-x-1.5 top-1.5 flex items-start gap-1 flex-wrap" aria-label={tags.map(tag => t(tag)).join(", ")}>
            {tags.slice(0, 2).map(tag => (
              <span key={tag} className={`max-w-full truncate rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-4 ${["ขายดี", "เมนูใหม่", "เมนูพิเศษ"].includes(tag) ? "bg-primary text-white" : "bg-[#FFFDF8] text-primary"}`}>
                {t(tag)}
              </span>
            ))}
            {tags.length > 2 && <span className="rounded-full bg-[#FFFDF8] text-primary px-1.5 py-0.5 text-[10px] leading-4">+{tags.length - 2}</span>}
          </div>
        )}
      </div>
      <div className="flex flex-col flex-1 justify-between px-2 py-1.5 gap-0.5">
        <h3 className="text-xs font-semibold leading-snug break-words text-primary">{item.name}</h3>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-base tabular-nums text-primary">฿{item.price.toLocaleString()}</span>
          <button type="button" onPointerDown={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onAdd(item); }} aria-label={`${t("เพิ่ม")} ${item.name} ${t("ราคา")} ${item.price} ${t("บาท")}`} className="w-11 h-11 shrink-0 rounded-full bg-primary text-white grid place-items-center transition-colors active:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Plus size={18} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
});
