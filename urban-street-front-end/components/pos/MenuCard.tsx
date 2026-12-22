"use client";
import { useLanguage } from "@/components/LanguageProvider";
import { memo } from "react";
import { Plus } from "lucide-react";
import { MenuItem } from "@/types";
import { ProductThumbnail } from "./ProductThumbnail";

interface MenuCardProps { item: MenuItem; onAdd: (item: MenuItem) => void; }

export const MenuCard = memo(function MenuCard({ item, onAdd }: MenuCardProps) {
  const { t } = useLanguage();
  return (
    <article className="flex flex-col w-full h-full min-w-0 overflow-hidden rounded-2xl bg-white border border-stone-200/70 shadow-sm text-left">
      <div className="relative w-full aspect-square overflow-hidden rounded-2xl bg-surface [&_.product-thumb]:block [&_.product-thumb]:w-full [&_.product-thumb]:h-full [&_.product-thumb]:object-contain">
        <ProductThumbnail name={item.name} image={item.details?.image} size={320} />
      </div>
      <div className="flex flex-col flex-1 justify-between px-3 py-3 gap-1">
        <h3 className="text-sm font-semibold leading-snug break-words text-primary">{item.name}</h3>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-lg tabular-nums text-primary">฿{item.price.toLocaleString()}</span>
          <button type="button" onPointerDown={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onAdd(item); }} aria-label={`${t("เพิ่ม")} ${item.name} ${t("ราคา")} ${item.price} ${t("บาท")}`} className="w-12 h-12 shrink-0 rounded-full bg-primary text-white grid place-items-center transition-colors active:opacity-75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            <Plus size={22} strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
});
