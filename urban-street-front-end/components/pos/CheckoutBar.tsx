"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useEffect } from "react";
import { ShoppingCart, ChevronUp, Trash2, ChevronDown } from "lucide-react";
import { CartCup } from "@/types";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface CheckoutBarProps {
  cart: CartCup[];
  total: number;
  onSave: () => void;
  onRemoveItem: (index: number) => void;
  onUpdateCup: (index:number,size:string | undefined,sweetness:string | undefined) => void;
  isLoading?: boolean;
}

export function CheckoutBar({ cart, total, onSave, onRemoveItem, onUpdateCup, isLoading }: CheckoutBarProps) {
  const { t } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const [editingIndex,setEditingIndex] = useState<number | null>(null);
  const itemCount = cart.length;

  // Reset expanded state when cart is empty tst
  useEffect(() => {
    if (itemCount === 0) {
      setIsExpanded(false);
      setEditingIndex(null);
    }
  }, [itemCount]);

  if (itemCount === 0) return null;

  return (
    <>
      {/* Backdrop when expanded — no backdrop-blur for perf */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setIsExpanded(false)}
            className="fixed inset-0 bg-black/50 z-40"
          />
        )}
      </AnimatePresence>

      <motion.div
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ type: "spring", damping: 32, stiffness: 380, mass: 0.8 }}
        style={{ willChange: "transform" }}
        className={cn(
          "checkout-sheet fixed left-2 right-2 sm:left-4 sm:right-4 bg-[#FFFFFF] border border-stone-200 z-50 rounded-xl flex flex-col overflow-hidden",
          isExpanded ? "h-[65dvh] mb-1.5" : "h-auto mb-1.5"
        )}
      >
        <div className="px-3 sm:px-5 py-2 flex flex-col min-h-0 flex-1">
          <div className="flex gap-2 items-center">
            <button type="button" aria-expanded={isExpanded} aria-label={isExpanded ? t("ย่อรายการ") : t("ดูรายการ")}
              onClick={() => {setIsExpanded(!isExpanded);setEditingIndex(null);}}
              className="flex-1 min-w-0 min-h-11 flex items-center gap-2 text-left rounded-lg">
              <div className="min-w-0">
                <p className="text-[11px] text-stone-500">{t("ยอดรวม")} ({itemCount} {t("แก้ว")})</p>
                <p className="text-base font-semibold text-foreground tabular-nums">฿ {total.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
              <ChevronUp size={16} strokeWidth={1.7} className={cn("text-stone-500 shrink-0", isExpanded && "rotate-180")} aria-hidden="true" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(false);
                onSave();
              }}
              disabled={isLoading}
              className="bg-primary hover:bg-primary/90 text-white flex items-center gap-2 px-3 min-h-11 rounded-xl disabled:opacity-50 transition-colors group shrink-0"
            >
              <span className="text-sm font-medium">
                {isLoading ? t("กำลังบันทึก...") : t("บันทึกการขาย")}
              </span>
              {!isLoading && <ShoppingCart size={16} strokeWidth={1.8} className="sm:hidden group-hover:rotate-12 transition-transform" />}
              {!isLoading && <ShoppingCart size={16} strokeWidth={1.8} className="hidden sm:block group-hover:rotate-12 transition-transform" />}
              {isLoading && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            </button>
          </div>

          {/* Expanded Content: Item List */}
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 20 }}
                className="flex-1 flex flex-col overflow-hidden mt-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">{t(t("รายละเอียดออเดอร์"))}</h3>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-2 pb-3">
                  {cart.map((item,index) => {
                    const sizes = item.details?.sizesEnabled ? item.details.sizes : [];
                    const hasSweetness = !!item.details?.sweetnessEnabled;
                    const configurable = sizes.length>0 || hasSweetness;
                    const expanded = editingIndex===index && configurable;
                    return <div key={`${item.id}-${index}`} className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                      <div className="flex items-center gap-1 p-2">
                        <button type="button" disabled={!configurable || isLoading} aria-expanded={configurable?expanded:undefined} onClick={()=>setEditingIndex(expanded?null:index)} className="flex flex-1 min-w-0 items-center gap-2 text-left p-1">
                          <span className="w-8 h-8 shrink-0 rounded-xl bg-stone-100 grid place-items-center text-xs font-semibold">{index+1}</span>
                          <span className="flex-1 min-w-0"><span className="block font-semibold text-sm">{item.name}</span><span className="block text-xs text-stone-500">{[item.selectedSize,item.selectedSweetness ? t(item.selectedSweetness) : undefined].filter(Boolean).join(" · ")}</span><span className="block text-sm font-semibold mt-1">฿ {item.price.toLocaleString()}</span></span>
                          {configurable && <ChevronDown size={17} className={cn("shrink-0 text-stone-500",expanded&&"rotate-180")}/>}
                        </button>
                        <button type="button" disabled={isLoading} onClick={()=>{setEditingIndex(null);onRemoveItem(index);}} aria-label={`${t("ลบ")} ${item.name}`} className="min-h-11 min-w-11 grid place-items-center text-stone-400 hover:text-red-600"><Trash2 size={18}/></button>
                      </div>
                      {expanded && <div className="border-t border-stone-100 p-3 space-y-3">
                        {sizes.length>0 && <div><p className="text-xs font-semibold mb-2">{t(t("ขนาดแก้ว"))}</p><div className="flex flex-wrap gap-2">{sizes.map((size,i)=><button type="button" key={i} aria-pressed={item.selectedSize===size.label} onClick={()=>onUpdateCup(index,size.label,item.selectedSweetness)} className={cn("rounded-xl min-h-11 px-3 text-xs border",item.selectedSize===size.label?"border-primary bg-primary/10 text-primary":"border-stone-200")}>{size.label}{size.extra>0?` +฿${size.extra}`:""}</button>)}</div></div>}
                        {hasSweetness && <div><p className="text-xs font-semibold mb-2">{t(t("ระดับความหวาน"))}</p><div className="grid grid-cols-3 gap-1">{["ไม่หวาน","หวานน้อย","หวานปกติ"].map(level=><button type="button" key={level} aria-pressed={item.selectedSweetness===level} onClick={()=>onUpdateCup(index,item.selectedSize,level)} className={cn("rounded-xl min-h-11 px-1 text-xs border",item.selectedSweetness===level?"border-primary bg-primary/10 text-primary":"border-stone-200")}>{t(level)}</button>)}</div></div>}
                        <button type="button" onClick={()=>setEditingIndex(null)} className="w-full min-h-11 rounded-xl bg-primary text-white text-sm">{t(t("เรียบร้อย"))}</button>
                      </div>}
                    </div>;
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </>
  );
}
