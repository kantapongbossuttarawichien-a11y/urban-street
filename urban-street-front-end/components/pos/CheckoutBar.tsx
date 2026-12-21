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
          "checkout-sheet fixed left-2 right-2 sm:left-4 sm:right-4 bg-[#FFFDF9] border border-stone-200 shadow-sm z-50 rounded-xl flex flex-col overflow-hidden",
          isExpanded ? "h-[65dvh]" : "h-auto mb-1.5"
        )}
      >
        {/* Pull Handle / Toggle Header */}
        <button type="button" aria-expanded={isExpanded} aria-label={isExpanded ? 'ย่อรายการ' : 'ดูรายการ'}
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center justify-center gap-1.5 min-h-7 cursor-pointer group text-xs text-stone-500"
        >
          <ChevronUp size={14} className={isExpanded ? 'rotate-180' : ''} />
          {isExpanded ? 'ย่อรายการ' : 'ดูรายการ'}
        </button>

        <div className="px-3 sm:px-5 pb-2 flex flex-col min-h-0 flex-1">
          {/* Main Info Bar */}
          <div className="flex gap-2 items-center mb-1">
            <div className="flex-1">
              <p className="text-xs text-stone-500 font-medium">ยอดรวม ({itemCount} แก้ว)</p>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-semibold text-foreground tabular-nums">฿ {total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setIsExpanded(false);
                onSave();
              }}
              disabled={isLoading}
              className="bg-primary hover:bg-primary/90 text-white flex items-center gap-2 px-3 h-11 rounded-full disabled:opacity-50 transition-all active:scale-95 shadow-sm group"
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
                className="flex-1 flex flex-col overflow-hidden"
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold">รายละเอียดออเดอร์</h3>
                </div>

                <div className="flex-1 overflow-y-auto pr-2 -mr-2 space-y-2 pb-3">
                  {cart.map((item, index) => (
                    <div
                      key={`${item.id}-${index}`}
                      className="flex items-center justify-between p-2 bg-stone-50 rounded-lg border border-stone-100"
                    >
                      <div className="flex items-center gap-2">
                        <div className={cn("w-7 h-7 rounded-md flex items-center justify-center text-black/40", item.color || "bg-stone-200")}>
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
