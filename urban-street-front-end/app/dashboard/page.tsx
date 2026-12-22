"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState } from "react";
import { 
  TrendingUp, 
  Coffee, 
  ShoppingBag, 
  DollarSign
} from "lucide-react";
import { cn } from "@/lib/utils";
import { motion, Variants } from "framer-motion";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { RushHourChart } from "@/components/dashboard/RushHourChart";
import { TopItemsChart } from "@/components/dashboard/TopItemsChart";
import { InsightCard } from "@/components/dashboard/InsightCard";
import { TransactionList } from "@/components/dashboard/TransactionList";
import { ConfirmModal } from "@/components/pos/ConfirmModal";
import { ToastNotification } from "@/components/common/ToastNotification";
import { useDashboard, TimePeriod } from "@/hooks/useDashboard";
import { useToast } from "@/hooks/useToast";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      duration: 0.2,
      staggerChildren: 0.06,
    }
  }
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: [0.25, 0.46, 0.45, 0.94],
    }
  }
};

const TIME_PERIODS: { id: TimePeriod; label: string; fullLabel: string }[] = [
  { id: "today", label: "วันนี้", fullLabel: "วันนี้" },
  { id: "yesterday", label: "เมื่อวาน", fullLabel: "เมื่อวาน" },
  { id: "7d", label: "7 วัน", fullLabel: "7 วันล่าสุด" },
  { id: "month", label: "เดือนนี้", fullLabel: "เดือนนี้" },
];

export default function DashboardPage() {
  const { t } = useLanguage();
  const {
    period,
    setPeriod,
    isLoading,
    metrics,
    rushHourData,
    topItemsData,
    fastestItem,
    voidSale,
  } = useDashboard();
  const { toast, showToast } = useToast();
  const [saleToVoid, setSaleToVoid] = useState<number | string | null>(null);

  const confirmVoid = async () => {
    if (saleToVoid === null) return;
    const id = saleToVoid;
    setSaleToVoid(null);

    try {
      await voidSale(id);
      showToast("success", t("ยกเลิกรายการขายสำเร็จ"));
    } catch (error) {
      console.error("Void failed", error);
      showToast("error", t("เกิดข้อผิดพลาด"), t("ไม่สามารถยกเลิกรายการขายได้"));
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground font-sans pb-4 selection:bg-stone-200">
      <header className="brand-header ui-page-padding py-2.5 sticky top-0 z-20 border-b border-stone-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="brand-title">{t("รายงาน")}</h1><p className="brand-subtitle">{t("ภาพรวมยอดขายของร้าน")}</p>
          </div>
          <div className="hidden md:flex items-center gap-2 bg-stone-50 p-1 rounded-xl border border-stone-100">
             {TIME_PERIODS.map(({ id, label }) => (
               <button
                 key={id}
                 onClick={() => setPeriod(id)}
                 className={cn(
                   "px-6 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest transition-all relative",
                   period === id ? "text-white" : "text-stone-400 hover:text-stone-600"
                 )}
               >
                 {period === id && (
                   <motion.div 
                     layoutId="active-tab"
                     className="absolute inset-0 bg-primary rounded-xl"
                   />
                 )}
                 <span className="relative z-10">{t(label)}</span>
               </button>
             ))}
          </div>
        </div>
      </header>

      <motion.section 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        key={period}
        className="ui-page-padding py-3 sm:py-4 max-w-6xl mx-auto space-y-3"
      >
        <div className="grid grid-cols-4 md:hidden gap-1 bg-[#F0EEEB] rounded-full p-1">
          {TIME_PERIODS.map(({ id, fullLabel }) => (
            <button
              key={id}
              onClick={() => setPeriod(id)}
              className={cn(
                "px-1 min-h-10 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap",
                period === id 
                 ? "bg-primary text-white" 
                 : "text-stone-500"
              )}
            >
              {t(fullLabel === "7 วันล่าสุด" ? "7 วัน" : fullLabel)}
            </button>
          ))}
        </div>

        <motion.div variants={itemVariants} className="grid grid-cols-2 lg:grid-cols-6 gap-2.5 sm:gap-3">
          <MetricCard 
            className="col-span-2 lg:col-span-3 metric-hero"
            title={t("ยอดขายรวม")}
            value={`฿${metrics.revenue.toLocaleString()}`}
            icon={DollarSign}
            isLoading={isLoading}
            subtitle={t("ยอดขายสุทธิทั้งหมด")}
          />
          <MetricCard 
            className="lg:col-span-1"
            title={t("จำนวนแก้ว")}
            value={metrics.cupCount}
            icon={Coffee}
            isLoading={isLoading}
            subtitle={t("จำนวนที่ขายได้")}
          />
          <MetricCard 
            className="lg:col-span-1"
            title={t("จำนวนออเดอร์")}
            value={metrics.orderCount}
            icon={ShoppingBag}
            isLoading={isLoading}
            subtitle={t("รายการสั่งซื้อ")}
          />
          <MetricCard 
            className="col-span-2 lg:col-span-1"
            title={t("เฉลี่ยต่อบิล")}
            value={`฿${Math.round(metrics.aov)}`}
            icon={TrendingUp}
            isLoading={isLoading}
            subtitle={t("ยอดเฉลี่ยต่อออเดอร์")}
          />
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <motion.div 
            variants={itemVariants} 
            className={cn(
              "lg:col-span-2",
              (!isLoading && !fastestItem) && "lg:col-span-3"
            )}
          >
            <RushHourChart data={rushHourData} isLoading={isLoading} />
          </motion.div>
          {(!isLoading && fastestItem) && (
            <motion.div variants={itemVariants} className="lg:col-span-1">
              <InsightCard 
                title={t("ขายดีที่สุด")}
                itemName={fastestItem?.name || "-"}
                metric={`${fastestItem?.count || 0} ${t("แก้ว")}`}
                description={t("ขายได้ในช่วงนี้")}
                isLoading={isLoading}
              />
            </motion.div>
          )}
          {isLoading && (
            <motion.div variants={itemVariants} className="lg:col-span-1">
              <InsightCard 
                title={t("ขายดีที่สุด")}
                itemName="-"
                metric={t("0 แก้ว")}
                description={t("ขายได้ในช่วงนี้")}
                isLoading={true}
              />
            </motion.div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <motion.div variants={itemVariants} className="lg:col-span-1">
            <TopItemsChart data={topItemsData} isLoading={isLoading} />
          </motion.div>
          <motion.div variants={itemVariants} className="lg:col-span-2">
            <TransactionList 
              transactions={metrics.allFiltered.slice(0, 10)} 
              onVoid={setSaleToVoid}
              isLoading={isLoading}
              showDate={period === "7d" || period === "month"}
            />
          </motion.div>
        </div>
      </motion.section>

      <ConfirmModal
        isOpen={saleToVoid !== null}
        onClose={() => setSaleToVoid(null)}
        onConfirm={confirmVoid}
        title={t("ยืนยันการยกเลิกรายการขาย")}
        message={t("คุณแน่ใจหรือไม่ที่จะยกเลิกรายการขายนี้?")}
        confirmText={t("ยกเลิกรายการขาย")}
        cancelText={t("ยกเลิก")}
        variant="danger"
      />

      <ToastNotification
        show={toast.show}
        type={toast.type}
        title={toast.title}
        subtitle={toast.subtitle}
      />
    </main>
  );
}
