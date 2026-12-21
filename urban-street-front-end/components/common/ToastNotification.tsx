"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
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
  subtitle,
}: ToastNotificationProps) {
  const reduceMotion = useReducedMotion();
  const Icon = type === "success" ? CheckCircle2 : AlertCircle;

  return (
    <div className="app-toast-layer" role={type === "error" ? "alert" : "status"} aria-atomic="true">
      <AnimatePresence initial={false}>
        {show && (
          <motion.div
            initial={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -4 }}
            transition={{ duration: reduceMotion ? 0 : 0.16 }}
            className="app-toast"
          >
            <Icon size={17} strokeWidth={1.8} aria-hidden="true"
              className={cn("shrink-0", type === "success" ? "text-primary" : "text-red-700")} />
            <div className="min-w-0">
              <p className="text-[13px] font-medium leading-snug break-words">
                {title || (type === "error" ? "เกิดข้อผิดพลาด" : "สำเร็จ")}
              </p>
              {subtitle && (
                <p className="mt-0.5 text-xs text-stone-500 leading-snug break-words">{subtitle}</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
