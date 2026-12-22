"use client";

import React, { useState } from "react";
import { Coffee, Tag, Palette, X, Check, Save } from "lucide-react";
import type { MenuItem } from "@/types";
import { sheetyApi } from "@/lib/api";
import { motion } from "framer-motion";
import { ModalPortal } from "@/components/common/ModalPortal";

interface AddMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onError?: (message: string) => void;
  maxOrderIndex: number;
  editingItem?: MenuItem;
}

const COLOR_OPTIONS = [
  { name: "Cream", value: "bg-[#F8F5F2]" },
  { name: "Matcha", value: "bg-[#E7F0DC]" },
  { name: "Thai Tea", value: "bg-[#FFEDD5]" },
  { name: "Latte", value: "bg-[#F5E6D3]" },
  { name: "Cocoa", value: "bg-[#A68A7D] text-white" },
  { name: "Espresso", value: "bg-[#2D2424] text-white" },
  { name: "Berry", value: "bg-[#FDE2E4]" },
  { name: "Lemon", value: "bg-[#FEF9C3]" },
  { name: "Mint", value: "bg-[#D1FAE5]" },
  { name: "Sky", value: "bg-[#E0F2FE]" },
  { name: "Lavender", value: "bg-[#EDE9FE]" },
  { name: "Honey", value: "bg-[#FEF3C7]" },
  { name: "Rose", value: "bg-[#FFE4E6]" },
  { name: "Charcoal", value: "bg-[#4B5563] text-white" },
  { name: "Midnight", value: "bg-[#111827] text-white" },
];

export function AddMenuModal({ isOpen, onClose, onSuccess, onError, maxOrderIndex, editingItem }: AddMenuModalProps) {
  const [newName, setNewName] = useState(editingItem?.name ?? "");
  const [newPrice, setNewPrice] = useState(editingItem ? String(editingItem.price) : "");
  const [newColor, setNewColor] = useState(editingItem?.color ?? "bg-[#F8F5F2]");
  const [isLoading, setIsLoading] = useState(false);

  const handleAddMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    const priceNum = Number(newPrice);

    if (isLoading) return;
    if (!trimmedName || !newPrice.trim() || !Number.isFinite(priceNum) || priceNum < 0) {
      onError?.("กรุณากรอกชื่อและราคาที่ถูกต้อง");
      return;
    }

    setIsLoading(true);
    try {
      if (editingItem) {
        await sheetyApi.updateMenuItem(editingItem.id, { name: trimmedName, price: priceNum, color: newColor });
      } else {
        await sheetyApi.addMenuItem({
        name: trimmedName,
        price: priceNum,
        color: newColor,
        isActive: true,
        orderIndex: (Math.max(0, Number(maxOrderIndex) || 0)) + 1
      });
      }
      setNewName("");
      setNewPrice("");
      onSuccess();
      onClose();
    } catch {
      onError?.(editingItem ? "ไม่สามารถแก้ไขเมนูได้" : "ไม่สามารถเพิ่มเมนูได้");
    } finally {
      setIsLoading(false);
    }
  };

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
          disabled={isLoading}
          aria-label="Close modal"
          className="absolute inset-0"
        />
          
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="bg-white w-full max-w-[360px] max-h-full overflow-y-auto rounded-2xl p-4 sm:p-5 shadow-md relative z-10"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-menu-title"
        >
            <div className="flex justify-between items-center mb-3">
              <div>
                <h2 id="add-menu-title" className="text-lg font-semibold">{editingItem ? "แก้ไขเมนู" : "เพิ่มเมนูใหม่"}</h2>
                
              </div>
              <button 
                onClick={onClose}
          disabled={isLoading}
                aria-label="Close modal"
                className="min-h-11 min-w-11 grid place-items-center bg-stone-50 rounded-xl hover:bg-stone-100 transition-colors text-stone-400 hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddMenu} className="space-y-3">
              {/* Menu Name */}
              <div className="space-y-1">
                <label 
                  htmlFor="menu-name"
                  className="text-xs font-medium text-foreground flex items-center gap-1.5"
                >
                  <Coffee size={14} strokeWidth={2.5} />
                  ชื่อรายการ
                </label>
                <div className="relative group">
                  <input
                    id="menu-name"
                    type="text" 
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="เช่น Espresso, Latte"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl min-h-11 py-2 pl-9 pr-3 text-sm font-medium outline-none focus:bg-white focus:border-black transition-all group-hover:bg-stone-100/50"
                    required
                    autoFocus
                  />
                  <Coffee className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-300 group-focus-within:text-foreground transition-colors" size={16} />
                </div>
              </div>

              {/* Price */}
              <div className="space-y-1">
                <label 
                  htmlFor="menu-price"
                  className="text-xs font-medium text-foreground flex items-center gap-1.5"
                >
                  <Tag size={14} strokeWidth={2.5} />
                  ราคาจำหน่าย
                </label>
                <div className="relative group">
                  <input 
                    id="menu-price"
                    type="number" min="0" step="0.01" 
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="55"
                    className="w-full bg-stone-50 border border-stone-200 rounded-xl min-h-11 py-2 pl-9 pr-3 text-sm font-medium outline-none focus:bg-white focus:border-black transition-all group-hover:bg-stone-100/50"
                    required
                  />
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-300 font-medium text-sm group-focus-within:text-foreground transition-colors">฿</span>
                </div>
              </div>

              {/* Color Selection */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-foreground flex items-center gap-1.5">
                  <Palette size={14} strokeWidth={2.5} />
                  เลือกธีมสี
                </label>
                <div className="grid grid-cols-5 gap-1.5 py-1">
                  {COLOR_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setNewColor(option.value)}
                      aria-label={`Select color ${option.name}`}
                      aria-pressed={newColor === option.value}
                      className={`min-h-11 w-full rounded-xl transition-all flex items-center justify-center border-2 ${
                        newColor === option.value 
                          ? 'border-black scale-110 shadow-lg ring-4 ring-black/5' 
                          : 'border-stone-50 scale-100 hover:scale-105 hover:border-stone-200'
                      } ${option.value.split(' ')[0]}`}
                      title={option.name}
                    >
                      {newColor === option.value && (
                        <Check size={16} strokeWidth={3} className={option.value.includes('text-white') ? 'text-white' : 'text-foreground'} />
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <button 
                  type="button"
                  onClick={onClose}
          disabled={isLoading}
                  className="flex-1 min-h-11 py-2 font-medium text-sm text-stone-400 hover:text-foreground transition-colors"
                >
                  ยกเลิก
                </button>
                <button 
                  type="submit"
                  disabled={isLoading}
                  className="flex-[2] bg-primary text-white min-h-11 py-2 rounded-xl font-medium text-sm flex items-center justify-center gap-2 sm:gap-3 active:scale-95 transition-all disabled:opacity-50  hover:bg-primary/90"
                >
                  {isLoading ? (
                    <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Save size={16} strokeWidth={1.7} />
                      บันทึก
                    </>
                  )}
                </button>
              </div>
            </form>
        </motion.div>
      </motion.div>
    </ModalPortal>
  );
}
