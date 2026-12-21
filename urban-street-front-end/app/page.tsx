"use client";

import React, { useState, useRef, useEffect } from "react";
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
import { AddMenuModal } from "@/components/pos/AddMenuModal";
import { ToastNotification } from "@/components/common/ToastNotification";
import { useNativeNavigation } from "@/components/NativeNavigationContext";
import { usePOS } from "@/hooks/usePOS";

export default function POSPage() {
  const { selectTab } = useNativeNavigation();
  const {
    menus,
    cart,
    total,
    dailyRevenue,
    isLoading,
    pendingSyncCount,
    addToCart,
    removeFromCart,
    handleDragEnd,
    saveOrder,
    fetchMenus,
  } = usePOS();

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

  const showToast = (type: "success" | "error", title: string, subtitle: string) => {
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
      showToast("success", "บันทึกสำเร็จ!", "ORDER HAS BEEN SAVED");
    } else if (result?.offline) {
      showToast("error", "เน็ตขัดข้อง!", "ระบบบันทึกข้อมูลลงเครื่องให้แล้ว");
    }
  };

  return (
    <main className="flex flex-col min-h-screen bg-background text-foreground font-sans selection:bg-stone-200">
      <Header dailyRevenue={dailyRevenue} isLoading={isLoading} onNavigate={selectTab} />

      <section className={`flex-1 w-full max-w-6xl mx-auto px-3 pt-3 sm:px-5 sm:pt-4 ${cart.length ? 'pb-28' : 'pb-4'}`}>
        <div className="flex justify-between items-center gap-2 mb-3"><h2 className="text-sm font-semibold">เลือกเครื่องดื่ม</h2><span className="text-xs text-stone-500 shrink-0">{menus.filter(item => item.isActive !== false).length} เมนู</span></div>
        {pendingSyncCount > 0 && (
          <div className="mb-3 bg-amber-50 border border-amber-200 p-2.5 rounded-lg flex justify-between items-center animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600">
                <WifiOff size={18} className="sm:hidden" />
                <WifiOff size={20} className="hidden sm:block" />
              </div>
              <div>
                <p className="text-xs sm:text-sm font-bold text-amber-800 flex items-center gap-2">
                  มี {pendingSyncCount} ออเดอร์ค้างในเครื่อง (ออฟไลน์)
                </p>
                <p className="text-[9px] sm:text-[10px] font-medium text-amber-600 uppercase tracking-wide sm:tracking-widest">
                  เปิดหน้าขายอีกครั้งเมื่อเน็ตกลับมาเพื่อส่งรายการ
                </p>
              </div>
            </div>
          </div>
        )}

        {isLoading && menus.length === 0 ? (
          <div className="grid pos-menu-grid gap-2">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-[84px] md:h-[92px] rounded-lg bg-white border border-stone-100 p-3 animate-pulse flex flex-col justify-between">
                <div className="flex justify-between items-start">
                  <div className="w-7 h-7 rounded-md bg-stone-50" />
                  <div className="w-10 h-4 rounded-md bg-stone-50" />
                </div>
                <div className="space-y-2">
                  <div className="h-3 bg-stone-50 rounded-md w-20" />
                  <div className="h-4 bg-stone-50 rounded-md w-16" />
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
              items={menus.map(m => m.id)}
              strategy={rectSortingStrategy}
            >
              <div className="grid pos-menu-grid gap-2">
                {menus
                  .filter(item => item.isActive !== false)
                  .map((item) => (
                    <SortableMenuCard key={item.id} item={item} onAdd={addToCart} />
                  ))
                }
                
                <button 
                  onClick={() => setShowAddModal(true)}
                  aria-label="Add new menu item"
                  className="flex flex-col items-center justify-center p-2 rounded-lg min-h-[84px] md:min-h-[92px] border border-dashed border-stone-200 text-stone-400 hover:border-stone-300 hover:text-stone-500 hover:bg-stone-50 active:scale-95 transition-all duration-200 group"
                >
                  <Plus size={20} strokeWidth={1.5} />
                  <span className="text-xs font-medium mt-1">เพิ่มเมนู</span>
                </button>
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
        isLoading={isLoading}
      />

      <AddMenuModal 
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchMenus();
          showToast("success", "เพิ่มเมนูสำเร็จ!", "MENU HAS BEEN ADDED");
        }}
        onError={(msg) => {
          showToast("error", "เกิดข้อผิดพลาด!", msg || "Something went wrong");
        }}
        maxOrderIndex={Math.max(0, ...menus.map(m => Number(m.orderIndex) || 0))}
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
