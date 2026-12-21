"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ToastNotificationProps {
  show: boolean;
  type: "success" | "error";
  title: string;
  subtitle?: string;
}

export function ToastNotification({
  show,
  type,
  title,
  subtitle
}: ToastNotificationProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className={cn(
            "fixed top-3 sm:top-4 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-xs bg-primary text-white px-3 py-2.5 rounded-lg shadow-md flex items-center gap-2 border justify-center",
            type === "success" ? "border-stone-800" : "border-red-900/50"
          )}
        >
          <div
            className={cn(
              "w-7 h-7 rounded-full flex items-center justify-center shrink-0",
              type === "success" ? "bg-[#E7DCC6] text-foreground" : "bg-red-500 text-white"
            )}
            >
            {type === "success" ? (
              <>
                <CheckCircle2 size={16} strokeWidth={2} className="sm:hidden" />
                <CheckCircle2 size={16} strokeWidth={2} className="hidden sm:block" />
              </>
            ) : (
              <>
                <AlertCircle size={16} strokeWidth={2} className="sm:hidden" />
                <AlertCircle size={16} strokeWidth={2} className="hidden sm:block" />
              </>
            )}
          </div>
          <div>
              <p className="font-medium text-sm">
              {type === "success" ? title : title || "เกิดข้อผิดพลาด!"}
            </p>
            {subtitle && (
              <p className="text-[11px] text-white/80 mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
