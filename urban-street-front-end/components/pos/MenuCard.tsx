"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { memo } from "react";
import { MenuItem } from "@/types";
import { ProductThumbnail } from "./ProductThumbnail";

interface MenuCardProps { item: MenuItem; onAdd: (item: MenuItem) => void; }

export const MenuCard = memo(function MenuCard({ item, onAdd }: MenuCardProps) {
  const { t } = useLanguage();
  const tags = [...new Set(item.details?.tags ?? [])].filter(Boolean);
  return (
    <button type="button" onClick={() => onAdd(item)}
      aria-label={`${t("เพิ่ม")} ${item.name} ${t("ราคา")} ${item.price} ${t("บาท")}`}
      className="flex flex-col w-full h-full min-w-0 overflow-hidden rounded-xl bg-white border border-stone-200/70 shadow-sm text-left p-1 transition-colors active:bg-stone-100 focus-visible:outline-2 focus-visible:outline-primary">
      <div className="relative w-full aspect-square overflow-hidden rounded-lg bg-surface [&_.product-thumb]:block [&_.product-thumb]:w-full [&_.product-thumb]:h-full [&_.product-thumb]:object-contain">
        <ProductThumbnail name={item.name} image={item.details?.image} size={320} />
        <div className="pointer-events-none absolute top-0 right-0 min-w-[54px] max-w-[65%] rounded-bl-xl bg-white px-[7px] pb-1 pt-0.5 text-center text-sm font-semibold tabular-nums text-primary">
          <svg aria-hidden="true" viewBox="0 0 12 12" className="absolute -left-3 top-0 w-3 h-3 fill-white"><path d="M0 0H12V12Q12 0 0 0Z" /></svg>
          <svg aria-hidden="true" viewBox="0 0 12 12" className="absolute right-0 -bottom-3 w-3 h-3 fill-white"><path d="M0 0H12V12Q12 0 0 0Z" /></svg>
          <span className="block truncate">฿{item.price.toLocaleString()}</span>
        </div>
        {tags.length > 0 && (
          <div className="pointer-events-none absolute left-1 top-1 max-w-[48%] flex flex-col items-start gap-0.5" aria-label={tags.map(tag => t(tag)).join(", ")}>
            {tags.slice(0, 2).map(tag => (
              <span key={tag} className={`max-w-full truncate rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-3 ${["ขายดี", "เมนูใหม่", "เมนูพิเศษ"].includes(tag) ? "bg-primary text-white" : "bg-[#FFFDF8] text-primary"}`}>
                {t(tag)}
              </span>
            ))}
            {tags.length > 2 && <span className="rounded-full bg-[#FFFDF8] text-primary px-1.5 py-0.5 text-[10px] leading-3">+{tags.length - 2}</span>}
          </div>
        )}
      </div>
      <div className="flex flex-col flex-1 px-1.5 py-1.5 gap-0.5 w-full">
        <h3 className="text-[18px] font-semibold leading-snug break-words text-primary">{item.name}</h3>
        <p className="text-[12px] leading-4 min-h-8 line-clamp-2 break-words text-stone-500">{item.details?.description ?? ""}</p>
      </div>
    </button>
  );
});
