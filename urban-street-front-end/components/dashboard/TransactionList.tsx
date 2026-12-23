"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React from "react";
import { Transaction } from "@/types";
import { cn } from "@/lib/utils";
import { Trash2 } from "lucide-react";

interface TransactionListProps {
  transactions: Transaction[];
  onVoid: (id: number | string) => void | Promise<void>;
  isLoading?: boolean;
  showDate?: boolean;
}

export function TransactionList({ transactions, onVoid, isLoading, showDate }: TransactionListProps) {
  const { t } = useLanguage();
  return (
    <div className="bg-white rounded-2xl border ui-surface overflow-hidden">
      <div className="p-3 sm:p-4 border-b border-stone-50 flex justify-between items-center bg-stone-50/30">
        <div>
          <h4 className="text-sm font-semibold text-foreground">{t("รายการขายล่าสุด")}</h4>
          <p className="text-[11px] text-stone-500 mt-1">{t("ประวัติการขายในช่วงเวลาที่เลือก")}</p>
        </div>
        <div className="px-2 py-1 rounded-full bg-white border border-stone-100 text-[9px] sm:text-[10px] font-bold text-foreground uppercase tracking-wide sm:tracking-widest shadow-sm whitespace-nowrap">
          {isLoading ? "–" : transactions.length} {t("รายการ")}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-stone-50">
              <th className="px-2 sm:px-3 py-2 text-[11px] font-medium text-stone-500">
                {showDate ? t("วันที่/เวลา") : t("เวลา")}
              </th>
              <th className="px-2 sm:px-3 py-2 text-[11px] font-medium text-stone-500">{t("รายการ")}</th>
              <th className="px-2 sm:px-3 py-2 text-[11px] font-medium text-stone-500 text-right">{t("ราคา")}</th>
              <th className="px-2 sm:px-3 py-2 text-[11px] font-medium text-stone-500 text-right">{t("จัดการ")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-50">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-2 sm:px-3 py-2"><div className="h-4 bg-stone-100 rounded-full w-10 max-w-full" /></td>
                  <td className="px-2 sm:px-3 py-2"><div className="h-4 bg-stone-100 rounded-full w-20 max-w-full" /></td>
                  <td className="px-2 sm:px-3 py-2"><div className="h-4 bg-stone-100 rounded-full w-10 ml-auto" /></td>
                  <td className="px-2 sm:px-3 py-2 text-right"><div className="h-11 w-11 bg-stone-100 rounded-2xl ml-auto" /></td>
                </tr>
              ))
            ) : (
              transactions.map((tx, index) => (
                <tr key={tx.id ?? index} className={cn(
                  "group hover:bg-stone-50/50 transition-all",
                  tx.status === 'voided' && "opacity-40"
                )}>
                  <td className="px-2 sm:px-3 py-2">
                    <div className="flex flex-col">
                      {showDate && (
                        <span className="text-[10px] font-bold text-stone-300 uppercase tracking-widest mb-0.5">
                          {new Date(tx.timestamp).toLocaleDateString('th-TH', {
                            day: '2-digit',
                            month: '2-digit'
                          })}
                        </span>
                      )}
                      <span className="text-xs font-bold text-stone-400 tabular-nums">
                        {new Date(tx.timestamp).toLocaleTimeString('en-US', { 
                          hour: '2-digit', 
                          minute: '2-digit',
                          hour12: false
                        })}
                      </span>
                    </div>
                  </td>
                  <td className="px-2 sm:px-3 py-2">
                    <span className={cn(
                      "text-xs font-medium",
                      tx.status === 'voided' ? "line-through text-stone-300" : "text-foreground"
                    )}>
                      {tx.items}
                    </span>
                  </td>
                  <td className="px-2 sm:px-3 py-2 text-right">
                    <span className="text-xs font-semibold text-foreground tabular-nums">฿{tx.total}</span>
                  </td>
                  <td className="px-2 sm:px-3 py-2 text-right">
                    <div className="flex justify-end items-center gap-2">
                      {tx.status !== 'voided' ? (
                        <button 
                          onClick={() => onVoid(tx.id)}
                          aria-label={t("ยกเลิกรายการขาย")}
                          className="min-h-11 min-w-11 grid place-items-center rounded-2xl bg-white border border-stone-100 text-stone-300 hover:text-red-500 hover:border-red-100 hover:shadow-md transition-all opacity-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-red-400 uppercase tracking-widest bg-red-50 px-2 py-1 rounded-lg">{t("ยกเลิก")}</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
            
            {!isLoading && transactions.length === 0 && (
              <tr key="empty">
                <td colSpan={4} className="px-3 sm:px-5 py-10 text-center">
                  <p className="text-[10px] font-bold text-stone-200 uppercase tracking-[0.3em]">{t("ไม่มีรายการขาย")}</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
