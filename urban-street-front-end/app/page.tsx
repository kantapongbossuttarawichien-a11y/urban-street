"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Plus, WifiOff } from "lucide-react";
import { Header } from "@/components/pos/Header";
import { CheckoutBar } from "@/components/pos/CheckoutBar";
import {
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { SortableMenuCard } from "@/components/pos/SortableMenuCard";
import dynamic from "next/dynamic";
const AddMenuModal = dynamic(() => import("@/components/pos/AddMenuModal").then(m => m.AddMenuModal));
import { ToastNotification } from "@/components/common/ToastNotification";
import { usePOS } from "@/hooks/usePOS";

export default function POSPage() {
  const { t } = useLanguage();
  const {
    menus,
    cart,
    total,
    dailyRevenue,
    isLoading,
    isRevenueLoading,
    isSaving,
    pendingSyncCount,
    addToCart,
    removeFromCart,
    updateCup,
    handleDragEnd,
    saveOrder,
    fetchMenus,
  } = usePOS();

  const activeMenus = useMemo(() => menus.filter(item => item.isActive !== false), [menus]);
  const activeMenuIds = useMemo(() => activeMenus.map(item => item.id), [activeMenus]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [toast, setToast] = useState<{
    show: boolean;
    type: "success" | "error";
    title: string;
    subtitle: string;
  }>({
    show: false,
    type: "success",
    title: "",
    subtitle: "",
  });

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = (type: "success" | "error", title: string, subtitle = "") => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ show: true, type, title, subtitle });
    toastTimerRef.current = setTimeout(() => setToast(prev => ({ ...prev, show: false })), 3000);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        delay: 250,
        tolerance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over) {
      handleDragEnd(active.id, over.id);
    }
  };

  const onSaveOrder = async () => {
    const result = await saveOrder();
    if (result?.success) {
      showToast("success", t("บันทึกการขายสำเร็จ"));
    } else if (result?.offline) {
      showToast("error", t("เน็ตขัดข้อง!"), t("ระบบบันทึกข้อมูลลงเครื่องให้แล้ว"));
    }
  };

  return (
    <main className="flex flex-col min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground font-sans selection:bg-stone-200">
      <Header dailyRevenue={dailyRevenue} isLoading={isRevenueLoading} />

      <section className={`flex-1 w-full max-w-6xl mx-auto px-3 pt-3 sm:px-5 sm:pt-4 ${cart.length ? 'pb-24' : 'pb-4'}`}>
        <div className="flex justify-between items-center gap-2 mb-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-base font-semibold">{t("เลือกเครื่องดื่ม")}</h2>
            <span className="text-[11px] text-stone-500 shrink-0">{activeMenus.length} {t("เมนู")}</span>
          </div>
          <button type="button" onClick={() => setShowAddModal(true)} className="inline-flex items-center justify-center gap-1 min-h-11 px-2 text-xs font-medium text-primary shrink-0 rounded-xl hover:bg-surface" aria-label={t("เพิ่มเมนู")}>
            <Plus size={16} strokeWidth={1.7} aria-hidden="true" /> {t("เพิ่มเมนู")}
          </button>
        </div>
        {pendingSyncCount > 0 && (
          <div className="mb-3 bg-amber-50 border border-amber-200 p-2.5 rounded-xl flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                <WifiOff size={18} className="sm:hidden" />
                <WifiOff size={20} className="hidden sm:block" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-amber-800 flex items-center gap-2">
                  มี {pendingSyncCount} {t("ออเดอร์")}ค้างในเครื่อง (ออฟไลน์)
                </p>
                <p className="text-[9px] sm:text-[10px] font-medium text-amber-600 uppercase tracking-wide sm:tracking-widest">
                  เปิดหน้าขายอีกครั้งเมื่อเน็ตกลับมาเพื่อส่งรายการ
                </p>
              </div>
            </div>
          </div>
        )}

        {!isLoading && activeMenus.length === 0 && <p className="py-10 text-center text-sm text-stone-500">{t(t("ยังไม่มีเมนูที่เปิดขาย"))}</p>}
        {isLoading && menus.length === 0 ? (
          <div className="grid pos-menu-grid gap-3">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="rounded-2xl bg-white border ui-surface overflow-hidden animate-pulse">
                <div className="pos-product-image bg-surface" />
                <div className="space-y-2 p-2.5">
                  <div className="h-3 bg-stone-50 rounded-lg w-20" />
                  <div className="h-4 bg-stone-50 rounded-lg w-16" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <DndContext 
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={onDragEnd}
          >
            <SortableContext 
              items={activeMenuIds}
              strategy={rectSortingStrategy}
            >
              <div className="grid pos-menu-grid gap-3">
                {activeMenus
                  .map((item) => (
                    <SortableMenuCard key={item.id} item={item} onAdd={addToCart} />
                  ))
                }
                

              </div>
            </SortableContext>
          </DndContext>
        )}
      </section>

      <CheckoutBar 
        cart={cart}
        total={total} 
        onSave={onSaveOrder} 
        onRemoveItem={removeFromCart}
        onUpdateCup={updateCup}
        isLoading={isSaving}
      />

      {showAddModal && <AddMenuModal 
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchMenus();
          showToast("success", t("เพิ่มเมนูสำเร็จ"));
        }}
        onError={(msg) => {
          showToast("error", t("เกิดข้อผิดพลาด!"), msg || t("กรุณาลองใหม่อีกครั้ง"));
        }}
        maxOrderIndex={Math.max(0, ...menus.map(m => Number(m.orderIndex) || 0))}
      />}

      <ToastNotification 
        show={toast.show}
        type={toast.type}
        title={toast.title}
        subtitle={toast.subtitle}
      />
    </main>
  );
}
