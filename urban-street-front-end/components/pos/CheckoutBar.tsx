"use client";

import React, { useState, useEffect } from "react";
import { ShoppingCart, ChevronUp, Trash2 } from "lucide-react";
import { MenuItem } from "@/types";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

interface CheckoutBarProps {
  cart: MenuItem[];
  total: number;
  onSave: () => void;
  onRemoveItem: (index: number) => void;
  isLoading?: boolean;
}

export function CheckoutBar({ cart, total, onSave, onRemoveItem, isLoading }: CheckoutBarProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const itemCount = cart.length;

  // Reset expanded state when cart is empty tst
  useEffect(() => {
    if (itemCount === 0) {
      setIsExpanded(false);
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
            <button type="button" aria-expanded={isExpanded} aria-label={isExpanded ? "ย่อรายการ" : "ดูรายการ"}
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex-1 min-w-0 min-h-11 flex items-center gap-2 text-left rounded-lg">
              <div className="min-w-0">
                <p className="text-[11px] text-stone-500">ยอดรวม ({itemCount} แก้ว)</p>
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
                {isLoading ? "กำลังบันทึก..." : "บันทึกการขาย"}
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
                  <h3 className="text-sm font-semibold">รายละเอียดออเดอร์</h3>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-2 pb-3">
                  {cart.map((item, index) => (
                    <div
                      key={`${item.id}-${index}`}
                      className="flex items-center justify-between p-2 bg-stone-50 rounded-xl border border-stone-100"
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn("w-7 h-7 rounded-lg flex items-center justify-center text-black/40", item.color || "bg-stone-200")}>
                          <span className="text-xs font-bold">{index + 1}</span>
                        </div>
                        <div>
                          <p className="font-medium text-sm">{item.name}</p>
                          <p className="text-[10px] font-bold text-stone-400">฿ {item.price.toLocaleString()}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => onRemoveItem(index)}
                        className="min-h-11 min-w-11 grid place-items-center text-stone-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-all"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </>
  );
}
