"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useEffect } from "react";
import { ShoppingCart, ChevronUp, Trash2 } from "lucide-react";
import { CartCup } from "@/types";
import { SWEETNESS_LEVELS } from "@/lib/constants";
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
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const update = () => setWide(query.matches);
    update(); query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  const showDetails = wide || isExpanded;
  const itemCount = cart.length;

  // Reset expanded state when cart is empty
  useEffect(() => {
    if (itemCount === 0) {
      setIsExpanded(false);
    }
  }, [itemCount]);

  if (itemCount === 0) return null;

  return (
    <>
      {/* Backdrop when expanded — no backdrop-blur for perf */}
      {isExpanded && !wide && <div onClick={() => setIsExpanded(false)} className="fixed inset-0 bg-black/50 z-40" />}

      <div
        className={cn(
          "checkout-sheet fixed left-2 right-2 sm:left-4 sm:right-4 bg-[#FFFFFF] border border-stone-200 z-50 rounded-xl flex flex-col overflow-hidden lg:!static lg:!inset-auto lg:!w-full lg:!max-w-none lg:!m-0 lg:!h-[calc(100dvh-112px)] lg:sticky lg:top-4 lg:z-10",
          showDetails ? "h-[65dvh] mb-1.5" : "h-auto mb-1.5"
        )}
      >
        <div className="ui-page-padding py-2 flex flex-col min-h-0 flex-1">
          <div className="flex gap-2 items-center">
            <button type="button" aria-expanded={showDetails} aria-label={isExpanded ? t("ย่อรายการ") : t("ดูรายการ")}
              onClick={() => {if (!wide) setIsExpanded(!isExpanded);}}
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
                if (!showDetails && cart.some(item => (item.details?.sizesEnabled && item.details.sizes.length > 0) || item.details?.sweetnessEnabled)) {
                  setIsExpanded(true);
                  return;
                }
                setIsExpanded(false);
                onSave();
              }}
              disabled={isLoading}
              className="bg-primary hover:bg-primary/90 text-white flex items-center gap-2 px-3 ui-button-primary rounded-xl disabled:opacity-50 transition-colors group shrink-0"
            >
              <span className="text-sm font-medium">
                {isLoading ? t("กำลังบันทึก...") : t("สร้างออเดอร์")}
              </span>
              {!isLoading && <ShoppingCart size={16} strokeWidth={1.8} className="group-hover:rotate-12 transition-transform" />}
              {isLoading && <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
            </button>
          </div>

          {/* Expanded Content: Item List */}
            {showDetails && (
              <div className="flex-1 flex flex-col overflow-hidden mt-3"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">{t("รายละเอียดออเดอร์")}</h3>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-2 pb-3">
                  {cart.map((item,index) => {
                    const sizes = item.details?.sizesEnabled ? item.details.sizes : [];
                    const hasSweetness = !!item.details?.sweetnessEnabled;
                    const configurable = sizes.length>0 || hasSweetness;
                    
                    return <div key={`${item.id}-${index}`} className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
                      <div className="flex items-center gap-1 p-2">
                        <div className="flex flex-1 min-w-0 items-center gap-2 text-left p-1">
                          <span className="w-8 h-8 shrink-0 rounded-xl bg-stone-100 grid place-items-center text-xs font-semibold">{index+1}</span>
                          <span className="flex-1 min-w-0"><span className="block font-semibold text-sm">{item.name}</span><span className="block text-xs text-stone-500">{[item.selectedSize,item.selectedSweetness ? t(item.selectedSweetness) : undefined].filter(Boolean).join(" · ")}</span><span className="block text-sm font-semibold mt-1">฿ {item.price.toLocaleString()}</span></span>
                        </div>
                        <button type="button" disabled={isLoading} onClick={()=>{onRemoveItem(index);}} aria-label={`${t("ลบ")} ${item.name}`} className="min-h-11 min-w-11 grid place-items-center text-stone-400 hover:text-red-600"><Trash2 size={18}/></button>
                      </div>
                      {configurable && <div className="border-t border-stone-100 p-3 space-y-3">
                        {sizes.length>0 && <div><p className="text-xs font-semibold mb-2">{t("ขนาดแก้ว")}</p><div className="flex flex-wrap gap-2">{sizes.map((size,i)=><button type="button" key={i} aria-pressed={item.selectedSize===size.label} disabled={isLoading} onClick={()=>onUpdateCup(index,size.label,item.selectedSweetness)} className={cn("rounded-xl min-h-11 px-3 text-xs border",item.selectedSize===size.label?"border-primary bg-primary/10 text-primary":"border-stone-200")}>{size.label}{size.extra>0?` +฿${size.extra}`:""}</button>)}</div></div>}
                        {hasSweetness && <div><p className="text-xs font-semibold mb-2">{t("ระดับความหวาน")}</p><div className="grid grid-cols-3 gap-1">{SWEETNESS_LEVELS.map(level=><button type="button" key={level} aria-pressed={item.selectedSweetness===level} disabled={isLoading} onClick={()=>onUpdateCup(index,item.selectedSize,level)} className={cn("rounded-xl min-h-11 px-1 text-xs border",item.selectedSweetness===level?"border-primary bg-primary/10 text-primary":"border-stone-200")}>{t(level)}</button>)}</div></div>}
                      </div>}
                    </div>;
                  })}
                </div>
              </div>
            )}
        </div>
      </div>
    </>
  );
}
