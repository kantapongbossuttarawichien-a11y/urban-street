"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface RushHourChartProps {
  data: { hour: string; count: number }[];
  isLoading?: boolean;
}

export function RushHourChart({ data, isLoading }: RushHourChartProps) {
  const { t } = useLanguage();
  const maxCount = Math.max(...data.map(d => d.count), 1);

  return (
    <div className="bg-[#FFFFFF] p-3 sm:p-4 rounded-2xl border ui-surface relative overflow-hidden group h-full">
      <div className="flex justify-between items-end mb-3">
        <div>
          <h4 className="text-sm font-semibold text-foreground">{t(t("ช่วงเวลาขายดี"))}</h4>
          <p className="text-[11px] text-stone-500 mt-1">{t(t("ความถี่ของออเดอร์ในแต่ละชั่วโมง"))}</p>
        </div>
        <div className="flex gap-2 items-center">
           <div className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-primary" />
           <span className="text-[9px] sm:text-[10px] font-bold text-stone-400 uppercase tracking-wide sm:tracking-widest">{t(t("ปริมาณออเดอร์"))}</span>
        </div>
      </div>

      <div className="flex items-end justify-between h-24 sm:h-36 gap-1.5">
        {isLoading ? (
          Array.from({ length: 7 }).map((_, i) => (
            <div key={i} className="flex-1 bg-stone-50 animate-pulse rounded-full h-full" />
          ))
        ) : (
          data.map((d, i) => (
            <div key={d.hour} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group/bar">
               <div className="relative flex-1 min-h-0 w-full flex flex-col justify-end px-1">
                {/* Tooltip on hover */}
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-primary text-white text-[10px] font-bold px-3 py-1.5 rounded-2xl opacity-0 group-hover/bar:opacity-100 transition-all scale-75 group-hover/bar:scale-100 whitespace-nowrap z-10 shadow-lg">
                  {d.count} {t("ออเดอร์")}
                </div>
                
                <motion.div 
                   initial={{ height: 0 }}
                   animate={{ height: `${(d.count / maxCount) * 100}%` }}
                   transition={{ delay: i * 0.05, duration: 1, ease: [0.16, 1, 0.3, 1] }}
                   className={cn(
                     "w-full rounded-t-md shrink-0",
                     d.count === maxCount 
                       ? "bg-primary " 
                       : "bg-[#C7D2E2] group-hover/bar:bg-primary/70"
                   )}
                />
              </div>
              <span className="text-[9px] sm:text-[10px] font-bold text-stone-300 uppercase tracking-tight">
                {d.hour}
              </span>
            </div>
          ))
        )}
      </div>

      {/* Decorative background element */}
      
    </div>
  );
}
