"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useMemo } from "react";
import {createOrder,syncOrders} from "@/lib/orders";
import {useNativeNavigation} from "@/components/NativeNavigationContext";
import { Plus } from "lucide-react";
import { Header } from "@/components/pos/Header";
import { CheckoutBar } from "@/components/pos/CheckoutBar";
import {
  DndContext,
  closestCenter,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  rectSortingStrategy,
} from "@dnd-kit/sortable";
import { SortableMenuCard } from "@/components/pos/SortableMenuCard";
import dynamic from "next/dynamic";
const AddMenuModal = dynamic(() => import("@/components/pos/AddMenuModal").then(m => m.AddMenuModal));
import { ToastNotification } from "@/components/common/ToastNotification";
import { usePOS } from "@/hooks/usePOS";
import { useToast } from "@/hooks/useToast";
import { useMenuDndSensors } from "@/hooks/useMenuDndSensors";

export default function POSPage() {
  const { t } = useLanguage();
  const {
    menus,
    cart,
    total,
    dailyRevenue,
    isLoading,
    isRevenueLoading,

    addToCart,
    removeFromCart,
    updateCup,
    handleDragEnd,
    clearCart,
    fetchMenus,
  } = usePOS();

  const activeMenus = useMemo(() => menus.filter(item => item.isActive !== false), [menus]);
  const activeMenuIds = useMemo(() => activeMenus.map(item => item.id), [activeMenus]);
  const [showAddModal, setShowAddModal] = useState(false);
  const {selectTab}=useNativeNavigation();
  const { toast, showToast } = useToast();
  const openPayment=()=>{if(!cart.length)return;try{createOrder(cart,"qr");clearCart();selectTab("orders");void syncOrders().catch(()=>showToast("error","ออเดอร์บันทึกในเครื่องแล้ว","รอ Sync Google Sheets"));}catch{showToast("error","สร้างออเดอร์ไม่สำเร็จ");}};
  const sensors = useMenuDndSensors();

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over) {
      handleDragEnd(active.id, over.id);
    }
  };


  return (
    <main className="pos-page flex flex-col min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground font-sans selection:bg-stone-200">
      <Header dailyRevenue={dailyRevenue} isLoading={isRevenueLoading} />

      <div className={`pos-workspace ${cart.length ? "pos-workspace-with-cart" : ""}`}>
      <section className={`pos-menu-panel flex-1 w-full min-w-0 ui-page-padding pt-3 sm:pt-4 ${cart.length ? 'pb-24 lg:pb-6' : 'pb-4'}`}>
        <div className="flex justify-between items-center gap-2 mb-3">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-base font-semibold">{t("เลือกเครื่องดื่ม")}</h2>
            <span className="text-[11px] text-stone-500 shrink-0">{activeMenus.length} {t("เมนู")}</span>
          </div>
          <button type="button" onClick={() => setShowAddModal(true)} className="inline-flex items-center justify-center gap-1 ui-button-secondary px-2 font-medium text-primary shrink-0 rounded-xl hover:bg-surface" aria-label={t("เพิ่มเมนู")}>
            <Plus size={16} strokeWidth={1.7} aria-hidden="true" /> {t("เพิ่มเมนู")}
          </button>
        </div>
        {!isLoading && activeMenus.length === 0 && <p className="py-10 text-center text-sm text-stone-500">{t("ยังไม่มีเมนูที่เปิดขาย")}</p>}
        {isLoading && menus.length === 0 ? (
          <div className="grid pos-menu-grid gap-3" aria-busy="true">
            {[...Array(8)].map((_, i) => (
              <div key={i} aria-hidden="true" className="flex flex-col w-full min-w-0 overflow-hidden rounded-xl bg-white border border-stone-200/70 shadow-sm p-1 animate-pulse">
                <div className="relative w-full aspect-square rounded-lg bg-surface overflow-hidden">
                  <div className="absolute top-0 right-0 min-w-[54px] rounded-bl-xl bg-white px-[7px] pb-1 pt-0.5"><div className="h-5 w-10 rounded bg-stone-100"/></div>
                </div>
                <div className="flex flex-col flex-1 px-1.5 py-1.5 gap-0.5 w-full">
                  <div className="h-[25px] flex items-center"><div className="h-4 w-3/4 rounded bg-stone-100"/></div>
                  <div className="h-8 flex flex-col justify-center gap-1.5"><div className="h-2.5 w-full rounded bg-stone-100"/><div className="h-2.5 w-4/5 rounded bg-stone-100"/></div>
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
        onSave={openPayment} 
        onRemoveItem={removeFromCart}
        onUpdateCup={updateCup}
      />

      </div>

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
