"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useEffect, useCallback } from "react";
import { Plus, Coffee } from "lucide-react";
import { MenuItem } from "@/types";
import { sheetyApi } from "@/lib/api";
import {
  DndContext,
  closestCenter,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { AddMenuModal } from "@/components/pos/AddMenuModal";
import { ConfirmModal } from "@/components/pos/ConfirmModal";
import { ToastNotification } from "@/components/common/ToastNotification";
import { SortableMenuListItem } from "@/components/menu/SortableMenuListItem";
import { useMenuOrderSync } from "@/hooks/useMenuOrderSync";
import { useMenuDndSensors } from "@/hooks/useMenuDndSensors";
import { useToast } from "@/hooks/useToast";
import { useMenuCache } from "@/components/DataCacheProvider";
import { useNativeNavigation } from "@/components/NativeNavigationContext";

export default function MenuManagementPage() {
  const { t } = useLanguage();
  const { activeTab } = useNativeNavigation();
  const {
    menus,
    isMenusInitialLoading: isLoading,
    refreshMenus,
    replaceMenus,
  } = useMenuCache();
  const [openSwipe, setOpenSwipe] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<number | string | null>(null);

  const { reorderMenus } = useMenuOrderSync();
  const { toast, showToast } = useToast();
  const sensors = useMenuDndSensors();

  const fetchMenus = useCallback(
    () => refreshMenus({ force: true }),
    [refreshMenus],
  );

  useEffect(() => {
    if (activeTab !== "menu") return;
    void refreshMenus();
  }, [activeTab, refreshMenus]);

  const handleDragEnd = (event: DragEndEvent) => {
    setOpenSwipe(null);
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
      showToast("error", t("เกิดข้อผิดพลาด"), t("ไม่สามารถอัปเดตสถานะได้"));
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
      
      showToast("success", t("ลบเมนูสำเร็จ"));
    } catch {
      showToast("error", t("เกิดข้อผิดพลาด"), t("ไม่สามารถลบเมนูได้"));
      fetchMenus();
    } finally {
      setItemToDelete(null);
    }
  };

  return (
    <main className="min-h-[calc(100dvh-var(--app-nav-height))] bg-background pb-4">
      {/* Header */}
      <header className="brand-header menu-management-header ui-page-padding border-b border-stone-100 sticky top-0 z-20 flex items-center justify-between">
        <div>
          <h1 className="brand-title">{t("จัดการเมนู")}</h1><p className="brand-subtitle">{t("จัดการรายการเครื่องดื่ม")}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="bg-primary text-white px-3 ui-button-primary rounded-full font-medium flex items-center gap-1 hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} strokeWidth={1.7} aria-hidden="true" />
          {t("เพิ่มเมนู")}
        </button>
      </header>

      <div className="ui-page-padding py-3 sm:py-4 max-w-[1280px] mx-auto space-y-3 menu-workspace">
        <div className="menu-summary">{[{ label: "ทั้งหมด", count: menus.length }, { label: "เปิดขาย", count: menus.filter(m => m.isActive !== false).length }, { label: "ปิดขาย", count: menus.filter(m => m.isActive === false).length }].map(({label,count}) => <div key={label} className="flex items-center justify-center gap-1.5 py-1.5"><p className="text-xs text-stone-500">{t(label)}</p><p className="text-xs font-medium tabular-nums">{isLoading && menus.length === 0 ? "–" : count}</p></div>)}</div>
        {isLoading && menus.length === 0 ? (
          <>
          <div className="ml-1 h-4 flex items-center"><div className="h-3 w-28 rounded bg-stone-100 animate-pulse"/></div>
          <div className="grid gap-2 lg:grid-cols-2 2xl:grid-cols-3" aria-busy="true">
            {Array.from({length:8},(_,i)=><div key={i} aria-hidden="true" className="flex items-center gap-1.5 bg-white p-2.5 rounded-2xl border border-stone-100 animate-pulse">
              <div className="w-6 shrink-0 grid place-items-center"><div className="w-3 h-5 rounded bg-stone-100"/></div>
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-surface shrink-0"/>
                <div className="flex-1 min-w-0"><div className="h-4 w-3/4 rounded bg-stone-100"/><div className="mt-1 h-8 flex flex-col justify-center gap-1.5"><div className="h-2.5 w-full rounded bg-stone-100"/><div className="h-2.5 w-3/4 rounded bg-stone-100"/></div><div className="mt-1 h-4 w-10 rounded bg-stone-100"/></div>
              </div>
              <div className="flex items-center gap-0.5 shrink-0"><div className="w-11 h-11 grid place-items-center"><div className="w-9 h-5 rounded-full bg-stone-100"/></div><div className="w-[15px] h-4 rounded bg-stone-100"/></div>
            </div>)}
          </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between ml-1">
              <p className="text-xs font-medium text-stone-500">
                {t("รายการเมนูทั้งหมด")} ({menus.length})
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
                <div className="grid gap-2 lg:grid-cols-2 2xl:grid-cols-3 items-start">
                  {menus.length === 0 && (
                    <div className="flex flex-col items-center text-center py-6 px-3">
                      <Coffee size={24} strokeWidth={1.5} className="text-accent mb-2" aria-hidden="true" />
                      <p className="text-sm font-medium">{t("ยังไม่มีเมนู")}</p>
                      <p className="text-xs text-stone-500 mt-1">{t("เพิ่มเครื่องดื่มเพื่อเริ่มขาย")}</p>
                      <button type="button" onClick={() => setShowAddModal(true)}
                        className="mt-2 min-h-11 inline-flex items-center justify-center gap-1 px-3 text-xs font-medium text-primary rounded-xl hover:bg-surface">
                        <Plus size={15} strokeWidth={1.7} aria-hidden="true" /> {t("เพิ่มเมนูแรก")}
                      </button>
                    </div>
                  )}
                  {menus.map((item) => (
                    <SortableMenuListItem
                      key={item.id}
                      item={item}
                      onEdit={setEditingItem}
                      revealed={openSwipe === String(item.id)}
                      onReveal={(value) => setOpenSwipe(value ? String(item.id) : null)}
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
          showToast("success", editingItem ? t("แก้ไขเมนูสำเร็จ") : t("เพิ่มเมนูสำเร็จ"));
        }}
        onError={(msg) => {
          showToast("error", t("เกิดข้อผิดพลาด"), msg || t("กรุณาลองใหม่อีกครั้ง"));
        }}
        maxOrderIndex={Math.max(0, ...menus.map(m => Number(m.orderIndex) || 0))}
      />

      <ConfirmModal
        isOpen={showConfirmDelete}
        onClose={() => setShowConfirmDelete(false)}
        onConfirm={confirmDelete}
        title={t("ยืนยันการลบเมนู")}
        message={t("คุณแน่ใจหรือไม่ที่จะลบเมนูนี้? ข้อมูลที่ลบแล้วไม่สามารถกู้คืนได้")}
        confirmText={t("ลบรายการ")}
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
