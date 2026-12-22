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
    <button type="button" onClick={() => onAdd(item)} aria-label={`${t("เพิ่ม")} ${item.name} ${t("ราคา")} ${item.price} ${t("บาท")}`} className="pos-card flex flex-col w-full h-full text-left overflow-hidden transition-[transform,background-color] active:bg-stone-50">
      <div className="pos-product-image bg-surface">
        <ProductThumbnail name={item.name} image={item.details?.image} size={320} />
      </div>
      <div className="flex flex-col flex-1 justify-between px-3 py-2.5 gap-1">
        <h3 className="text-sm font-semibold leading-snug break-words">{item.name}</h3>
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-base tabular-nums">฿{item.price.toLocaleString()}</span>
          <span className="w-7 h-7 rounded-full bg-primary text-white grid place-items-center"><Plus size={14} strokeWidth={1.8} aria-hidden="true" /></span>
        </div>
      </div>
    </button>
  );
});
