"use client";

import React from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";
import { ModalPortal } from "@/components/common/ModalPortal";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "warning" | "info";
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "danger"
}: ConfirmModalProps) {
  return (
    <ModalPortal isOpen={isOpen}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="app-modal-layer flex items-center justify-center"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close confirmation"
          className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm"
        />
          
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="bg-white w-full max-w-[320px] max-h-full rounded-2xl p-4 sm:p-5 shadow-md relative z-10 overflow-hidden text-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-modal-title"
        >
            <div className="flex justify-center mb-3">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center ${
                variant === "danger" ? "bg-red-50 text-red-500" : "bg-amber-50 text-amber-500"
              }`}>
                <AlertCircle size={20} strokeWidth={1.8} className="sm:hidden" />
                <AlertCircle size={20} strokeWidth={1.8} className="hidden sm:block" />
              </div>
            </div>

            <div className="space-y-1.5 mb-4">
              <h2 id="confirm-modal-title" className="text-base font-semibold">{title}</h2>
              <p className="text-stone-500 text-sm leading-relaxed">{message}</p>
            </div>

            <div className="flex flex-col gap-2">
              <button 
                onClick={() => {
                  onConfirm();
                  onClose();
                }}
                className={`w-full min-h-11 py-2 rounded-xl font-medium text-sm transition-all active:scale-95  ${
                  variant === "danger" 
                    ? "bg-red-500 text-white shadow-red-500/20 hover:bg-red-600" 
                    : "bg-primary text-white shadow-black/10 hover:bg-primary/90"
                }`}
              >
                {confirmText}
              </button>
              <button 
                onClick={onClose}
                className="w-full min-h-11 py-2 font-medium text-sm text-stone-400 hover:text-foreground transition-colors"
              >
                {cancelText}
              </button>
            </div>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
}
