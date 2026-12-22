"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React from "react";
import { Zap } from "lucide-react";
import { motion } from "framer-motion";

interface InsightCardProps {
  title: string;
  itemName: string;
  metric: string;
  description: string;
  isLoading?: boolean;
}

export function InsightCard({
  title,
  itemName,
  metric,
  description,
  isLoading
}: InsightCardProps) {
  const { t } = useLanguage();
  if (!isLoading && metric.startsWith("0")) return null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white p-3 sm:p-4 rounded-2xl text-foreground relative overflow-hidden group border ui-surface"
    >
      {/* Decorative background element */}
      

      <div className="relative z-10 flex flex-col h-full justify-between">
        <div>
          <div className="flex items-center gap-2 sm:gap-3 mb-3">
            <div className="p-1.5 rounded-lg bg-[#FFFFFF]/50 text-[#082D68] shadow-sm">
              <Zap size={15} fill="currentColor" className="sm:hidden" />
              <Zap size={15} fill="currentColor" className="hidden sm:block" />
            </div>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wide sm:tracking-[0.2em] text-[#082D68]/80">{title}</span>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              <div className="h-8 sm:h-10 bg-[#FFFFFF]/30 animate-pulse rounded-2xl sm:rounded-2xl w-40 sm:w-48" />
              <div className="h-4 bg-[#FFFFFF]/30 animate-pulse rounded-2xl w-full" />
            </div>
          ) : (
            <div className="space-y-2">
              <div>
                <h3 className="text-base font-semibold leading-snug mb-1 text-[#082D68]">
                  {itemName}
                </h3>
                <div className="flex items-center gap-2 sm:gap-3">
                  <span className="text-base font-semibold text-[#082D68]">{metric}</span>
                  <span className="text-[9px] sm:text-[10px] font-bold text-[#082D68]/60 uppercase tracking-wide sm:tracking-widest">{description}</span>
                </div>
              </div>
              
              <p className="text-xs text-[#082D68]/70 leading-relaxed font-medium max-w-full">
                {t("รายการนี้มีอัตราการขายสูงสุดในช่วงเวลาที่เลือก ลองพิจารณาเตรียมวัตถุดิบเพิ่มสำหรับวันพรุ่งนี้")}
              </p>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
