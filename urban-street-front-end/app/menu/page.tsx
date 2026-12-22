"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, GripVertical, Coffee, Pencil } from "lucide-react";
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
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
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
      
      showToast("success", "ลบเมนูสำเร็จ");
    } catch {
      showToast("error", "เกิดข้อผิดพลาด", "ไม่สามารถลบเมนูได้");
      fetchMenus();
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <main className="min-h-[calc(100dvh-var(--app-nav-height))] bg-background pb-4">
      {/* Header */}
      <header className="brand-header menu-management-header px-3 sm:px-5 border-b border-stone-100 sticky top-0 z-20 flex items-center justify-between">
        <div>
          <h1 className="brand-title">จัดการเมนู</h1><p className="brand-subtitle">จัดการรายการเครื่องดื่ม</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="bg-primary text-white px-3 min-h-11 rounded-full text-xs font-medium flex items-center gap-1 hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} strokeWidth={1.7} aria-hidden="true" />
          เพิ่มเมนู
        </button>
      </header>

      <div className="px-3 py-3 sm:px-5 sm:py-4 max-w-3xl mx-auto space-y-3">
        <div className="menu-summary">{[{ label: "ทั้งหมด", count: menus.length }, { label: "เปิดขาย", count: menus.filter(m => m.isActive !== false).length }, { label: "ปิดขาย", count: menus.filter(m => m.isActive === false).length }].map(({label,count}) => <div key={label} className="flex items-center justify-center gap-1.5 py-1.5"><p className="text-xs text-stone-500">{label}</p><p className="text-xs font-medium tabular-nums">{isLoading && menus.length === 0 ? "–" : count}</p></div>)}</div>
        {isLoading && menus.length === 0 ? (
          <div className="grid gap-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="bg-white p-2.5 rounded-2xl border ui-surface flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-2 flex-1">
                  <div className="w-8 h-8 rounded-lg bg-stone-100 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 sm:h-5 bg-stone-100 rounded-lg w-28 sm:w-32" />
                    <div className="h-4 bg-stone-50 rounded-lg w-16" />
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
                  {menus.length === 0 && (
                    <div className="flex flex-col items-center text-center py-6 px-3">
                      <Coffee size={24} strokeWidth={1.5} className="text-accent mb-2" aria-hidden="true" />
                      <p className="text-sm font-medium">ยังไม่มีเมนู</p>
                      <p className="text-xs text-stone-500 mt-1">เพิ่มเครื่องดื่มเพื่อเริ่มขาย</p>
                      <button type="button" onClick={() => setShowAddModal(true)}
                        className="mt-2 min-h-11 inline-flex items-center justify-center gap-1 px-3 text-xs font-medium text-primary rounded-xl hover:bg-surface">
                        <Plus size={15} strokeWidth={1.7} aria-hidden="true" /> เพิ่มเมนูแรก
                      </button>
                    </div>
                  )}
                  {menus.map((item) => (
                    <SortableMenuListItem
                      key={item.id}
                      item={item}
                      onEdit={setEditingItem}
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
        key={editingItem ? `edit-${editingItem.id}` : "add"}
        editingItem={editingItem ?? undefined}
        isOpen={showAddModal || editingItem !== null}
        onClose={() => { setShowAddModal(false); setEditingItem(null); }}
        onSuccess={() => {
          fetchMenus();
          showToast("success", editingItem ? "แก้ไขเมนูสำเร็จ" : "เพิ่มเมนูสำเร็จ");
        }}
        onError={(msg) => {
          showToast("error", "เกิดข้อผิดพลาด", msg || "กรุณาลองใหม่อีกครั้ง");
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

function SortableMenuListItem({ item, onToggle, onDelete, onEdit }: {
  item: MenuItem,
  onToggle: (item: MenuItem) => void,
  onEdit: (item: MenuItem) => void,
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
      className={`bg-[#FFFFFF] p-2 rounded-2xl border ui-surface flex items-center justify-between transition-all ${!item.isActive ? 'opacity-60 grayscale-[0.5]' : ''} ${isDragging ? 'shadow-lg ring-2 ring-black/5 z-50' : ''}`}
    >
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <div {...attributes} {...listeners} className="flex items-center gap-2 cursor-grab active:cursor-grabbing flex-1 touch-none min-w-0">
          <div className="p-1 text-stone-300 hover:text-stone-500 transition-colors">
            <GripVertical size={16} />
          </div>

          <ProductThumbnail name={item.name} size={48} className="w-12 h-12 rounded-xl" />
          <div className="min-w-0">
            <h3 className="font-semibold text-sm leading-snug break-words">{item.name}</h3>
            <p className="text-stone-500 text-xs">฿ {item.price} · {item.isActive !== false ? "เปิดขาย" : "ปิดขาย"}</p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:gap-2 relative z-10 shrink-0">
        <button type="button" onClick={() => onEdit(item)} aria-label={`แก้ไข ${item.name}`} className="min-h-11 min-w-11 grid place-items-center rounded-full text-primary hover:bg-surface transition-colors"><Pencil size={16} /></button>
        <button
          onClick={() => onToggle(item)}
          role="switch"
          aria-checked={item.isActive !== false}
          aria-label={`เปิดขาย ${item.name}`}
          className="min-h-11 min-w-11 grid place-items-center rounded-xl"
        >
          <span aria-hidden="true" className={`w-9 h-5 rounded-full p-0.5 flex transition-colors ${item.isActive !== false ? "bg-primary justify-end" : "bg-stone-300 justify-start"}`}><span className="w-4 h-4 bg-white rounded-full shadow-sm" /></span>
        </button>
        <button
          onClick={() => onDelete(item.id)}
          aria-label={`ลบ ${item.name}`}
          className="min-h-11 min-w-11 grid place-items-center text-stone-400 rounded-full hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <Trash2 size={16} className="sm:hidden" />
          <Trash2 size={16} className="hidden sm:block" />
        </button>
      </div>
    </div>
  );
}
