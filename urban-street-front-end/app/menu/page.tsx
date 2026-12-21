"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, GripVertical } from "lucide-react";
import { MenuItem } from "@/types";
import { ProductThumbnail } from "@/components/pos/ProductThumbnail";
import { sheetyApi } from "@/lib/api";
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
  verticalListSortingStrategy,
  useSortable
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { AddMenuModal } from "@/components/pos/AddMenuModal";
import { ConfirmModal } from "@/components/pos/ConfirmModal";
import { ToastNotification } from "@/components/common/ToastNotification";
import { useMenuOrderSync } from "@/hooks/useMenuOrderSync";
import { useDataCache } from "@/components/DataCacheProvider";
import { useNativeNavigation } from "@/components/NativeNavigationContext";

export default function MenuManagementPage() {
  const { activeTab } = useNativeNavigation();
  const {
    menus,
    isMenusInitialLoading: isLoading,
    refreshMenus,
    replaceMenus,
  } = useDataCache();
  const [showAddModal, setShowAddModal] = useState(false);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | string | null>(null);

  const { reorderMenus } = useMenuOrderSync();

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

  const fetchMenus = useCallback(
    () => refreshMenus({ force: true }),
    [refreshMenus],
  );

  useEffect(() => {
    if (activeTab !== "menu") return;
    void refreshMenus();
  }, [activeTab, refreshMenus]);

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const reorderedMenus = reorderMenus(menus, active.id, over.id);
      if (reorderedMenus !== menus) {
        replaceMenus(reorderedMenus);
      }
    }
  };

  const toggleActive = async (item: MenuItem) => {
    try {
      replaceMenus(menus.map(m =>
        String(m.id) === String(item.id) ? { ...m, isActive: !m.isActive } : m
      ));

      await sheetyApi.updateMenuItem(item.id, { isActive: !item.isActive });
    } catch {
      showToast("error", "เกิดข้อผิดพลาด", "ไม่สามารถอัปเดตสถานะได้");
      fetchMenus();
    }
  };

  const handleDelete = (id: number | string) => {
    setItemToDelete(id);
    setShowConfirmDelete(true);
  };

  const confirmDelete = async () => {
    if (itemToDelete === null) return;
    
    try {
      const id = itemToDelete;
      replaceMenus(menus.filter(m => String(m.id) !== String(id)));
      await sheetyApi.deleteMenuItem(id);
      
      showToast("success", "ลบสำเร็จ!", "MENU HAS BEEN REMOVED");
    } catch {
      showToast("error", "เกิดข้อผิดพลาด", "ไม่สามารถลบเมนูได้");
      fetchMenus();
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <main className="min-h-screen bg-background pb-4">
      {/* Header */}
      <header className="brand-header px-3 py-2.5 sm:px-5 border-b border-stone-100 sticky top-0 z-20 flex items-center justify-between">
        <div>
          <h1 className="brand-title">จัดการเมนู</h1>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="border border-primary text-primary px-3 min-h-11 rounded-full text-xs font-medium flex items-center gap-1.5 sm:gap-2 active:scale-95 transition-transform"
        >
          <Plus size={16} className="sm:hidden" />
          <Plus size={16} className="hidden sm:block" />
          เพิ่มเมนู
        </button>
      </header>

      <div className="px-3 py-3 sm:px-5 sm:py-4 max-w-3xl mx-auto space-y-3">
        <div className="grid grid-cols-3 gap-1 bg-[#EEE7DC] rounded-full p-1">{[{ label: "ทั้งหมด", count: menus.length }, { label: "เปิดขาย", count: menus.filter(m => m.isActive !== false).length }, { label: "ปิดขาย", count: menus.filter(m => m.isActive === false).length }].map(({label,count}) => <div key={label} className="flex items-center justify-center gap-1.5 py-2 rounded-full"><p className="text-xs text-stone-500">{label}</p><p className="text-xs font-medium tabular-nums">{isLoading && menus.length === 0 ? "–" : count}</p></div>)}</div>
        {isLoading && menus.length === 0 ? (
          <div className="grid gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="bg-[#FFFDF9] p-2 rounded-lg border border-stone-200 flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-8 h-8 rounded-md bg-stone-100 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 sm:h-5 bg-stone-100 rounded-md w-28 sm:w-32" />
                    <div className="h-4 bg-stone-50 rounded-md w-16" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <div className="w-11 h-11 bg-stone-50 rounded-xl sm:rounded-2xl" />
                  <div className="w-11 h-11 bg-stone-50 rounded-xl sm:rounded-2xl" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between ml-1">
              <p className="text-xs font-medium text-stone-500">
                รายการเมนูทั้งหมด ({menus.length})
              </p>
            </div>

            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={menus.map(m => m.id)}
                strategy={verticalListSortingStrategy}
              >
                <div className="grid gap-2">
                  {menus.length === 0 && <p className="text-sm text-stone-500 text-center p-8 border border-dashed border-stone-200 rounded-xl">ยังไม่มีเมนู เพิ่มเมนูเพื่อเริ่มขาย</p>}
                  {menus.map((item) => (
                    <SortableMenuListItem
                      key={item.id}
                      item={item}
                      onToggle={toggleActive}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              </SortableContext>
            </DndContext>
          </>
        )}
      </div>

      <AddMenuModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSuccess={() => {
          fetchMenus();
          showToast("success", "เพิ่มเมนูสำเร็จ!", "MENU HAS BEEN ADDED");
        }}
        onError={(msg) => {
          showToast("error", "เกิดข้อผิดพลาด", msg || "PLEASE TRY AGAIN");
        }}
        maxOrderIndex={Math.max(0, ...menus.map(m => Number(m.orderIndex) || 0))}
      />

      <ConfirmModal
        isOpen={showConfirmDelete}
        onClose={() => setShowConfirmDelete(false)}
        onConfirm={confirmDelete}
        title="ยืนยันการลบเมนู"
        message="คุณแน่ใจหรือไม่ที่จะลบเมนูนี้? ข้อมูลที่ลบแล้วไม่สามารถกู้คืนได้"
        confirmText="ลบรายการ"
        cancelText="ยกเลิก"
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

function SortableMenuListItem({ item, onToggle, onDelete }: {
  item: MenuItem,
  onToggle: (item: MenuItem) => void,
  onDelete: (id: number | string) => void
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 0,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`bg-[#FFFDF9] p-2 rounded-lg border border-stone-200 flex items-center justify-between transition-all ${!item.isActive ? 'opacity-60 grayscale-[0.5]' : ''} ${isDragging ? 'shadow-lg ring-2 ring-black/5 z-50' : ''}`}
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div {...attributes} {...listeners} className="flex items-center gap-2 cursor-grab active:cursor-grabbing flex-1 touch-none min-w-0">
          <div className="p-1 text-stone-300 hover:text-stone-500 transition-colors">
            <GripVertical size={16} />
          </div>

          <ProductThumbnail name={item.name} size={44} className="w-11 h-11 rounded-md" />
          <div className="min-w-0">
            <h3 className="font-medium text-sm leading-snug break-words">{item.name}</h3>
            <p className="text-stone-500 text-xs">฿ {item.price} · {item.isActive !== false ? "เปิดขาย" : "ปิดขาย"}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 relative z-10">
        <button
          onClick={() => onToggle(item)}
          role="switch"
          aria-checked={item.isActive !== false}
          aria-label={`เปิดขาย ${item.name}`}
          className="min-h-11 min-w-11 grid place-items-center rounded-lg"
        >
          <span aria-hidden="true" className={`w-9 h-5 rounded-full p-0.5 flex transition-colors ${item.isActive !== false ? "bg-primary justify-end" : "bg-stone-300 justify-start"}`}><span className="w-4 h-4 bg-white rounded-full shadow-sm" /></span>
        </button>
        <button
          onClick={() => onDelete(item.id)}
          aria-label={`ลบ ${item.name}`}
          className="min-h-11 min-w-11 grid place-items-center bg-stone-50 text-stone-400 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <Trash2 size={16} className="sm:hidden" />
          <Trash2 size={16} className="hidden sm:block" />
        </button>
      </div>
    </div>
  );
}
