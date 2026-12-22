"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Trash2, GripVertical, Coffee, ChevronRight } from "lucide-react";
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
      <header className="brand-header menu-management-header px-3 sm:px-5 border-b border-stone-100 sticky top-0 z-20 flex items-center justify-between">
        <div>
          <h1 className="brand-title">{t("จัดการเมนู")}</h1><p className="brand-subtitle">{t("จัดการรายการเครื่องดื่ม")}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="bg-primary text-white px-3 min-h-11 rounded-full text-xs font-medium flex items-center gap-1 hover:bg-primary/90 transition-colors"
        >
          <Plus size={16} strokeWidth={1.7} aria-hidden="true" />
          {t("เพิ่มเมนู")}
        </button>
      </header>

      <div className="px-3 py-3 sm:px-5 sm:py-4 max-w-3xl mx-auto space-y-3">
        <div className="menu-summary">{[{ label: "ทั้งหมด", count: menus.length }, { label: "เปิดขาย", count: menus.filter(m => m.isActive !== false).length }, { label: "ปิดขาย", count: menus.filter(m => m.isActive === false).length }].map(({label,count}) => <div key={label} className="flex items-center justify-center gap-1.5 py-1.5"><p className="text-xs text-stone-500">{t(label)}</p><p className="text-xs font-medium tabular-nums">{isLoading && menus.length === 0 ? "–" : count}</p></div>)}</div>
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
                <div className="grid gap-2">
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

function SortableMenuListItem({ item, onToggle, onDelete, onEdit, revealed, onReveal }: {
  item: MenuItem;
  onToggle: (item: MenuItem) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: number | string) => void;
  revealed: boolean;
  onReveal: (value: boolean) => void;
}) {
  const { t } = useLanguage();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const start = useRef<{x:number;y:number;id:number;horizontal:boolean;vertical:boolean} | null>(null);
  const suppressClick = useRef(false);
  const [offset, setOffset] = useState<number | null>(null);
  const width = 72;
  const active = item.isActive !== false;
  const finish = (e: React.PointerEvent<HTMLDivElement>, cancelled = false) => {
    const gesture = start.current;
    if (!gesture || gesture.id !== e.pointerId) return;
    start.current = null;
    setOffset(null);
    if (gesture.horizontal) {
      suppressClick.current = true;
      if (!cancelled) {
        const dx = e.clientX - gesture.x;
        onReveal(revealed ? dx < 28 : dx < -35);
      }
    }
  };
  return (
    <div ref={setNodeRef} style={{transform: CSS.Transform.toString(transform), transition, zIndex:isDragging?50:0}} className="relative overflow-hidden rounded-2xl">
      <button type="button" tabIndex={revealed?0:-1} aria-hidden={!revealed} aria-label={`${t("ลบ")} ${item.name}`} onClick={()=>{onReveal(false);onDelete(item.id);}} style={{visibility: revealed || (offset !== null && offset < 0) ? "visible" : "hidden"}} className="absolute inset-y-1 right-0 w-[68px] rounded-xl bg-red-50 text-red-600 flex flex-col items-center justify-center gap-1 text-xs font-medium"><Trash2 size={20}/>{t("ลบ")}</button>
      <div
        className={`relative flex items-center gap-1.5 bg-white p-2.5 rounded-2xl border border-stone-100 ${isDragging?"shadow-lg":""}`}
        style={{transform:`translateX(${offset ?? (revealed?-width:0)}px)`,transition:offset===null?"transform 180ms ease": "none",touchAction:"pan-y"}}
        onPointerDown={e=>{
          suppressClick.current=false;
          if(e.button!==0 || (e.target as Element).closest("button[data-control]")) return;
          start.current={x:e.clientX,y:e.clientY,id:e.pointerId,horizontal:false,vertical:false};
        }}
        onPointerMove={e=>{
          const g=start.current;
          if(!g || g.id!==e.pointerId || g.vertical) return;
          const dx=e.clientX-g.x,dy=e.clientY-g.y;
          if(!g.horizontal && Math.abs(dy)>10 && Math.abs(dy)>Math.abs(dx)){g.vertical=true;return;}
          if(!g.horizontal && Math.abs(dx)>10 && Math.abs(dx)>Math.abs(dy)){g.horizontal=true;e.currentTarget.setPointerCapture(e.pointerId);}
          if(g.horizontal) setOffset(Math.max(-width,Math.min(0,(revealed?-width:0)+dx)));
        }}
        onPointerUp={e=>finish(e)}
        onPointerCancel={e=>finish(e,true)}
        onClick={e=>{if(suppressClick.current){suppressClick.current=false;return;}if((e.target as Element).closest("button[data-control]"))return;if(revealed)onReveal(false);else onEdit(item);}}
      >
        <button type="button" data-control {...attributes} {...listeners} aria-label={`${t("จัดลำดับ")} ${item.name}`} className="shrink-0 touch-none cursor-grab text-stone-400 min-h-11 w-6 grid place-items-center"><GripVertical size={17}/></button>
        <button type="button" aria-label={`${t("แก้ไข")} ${item.name}`} className="flex items-center gap-2.5 flex-1 min-w-0 text-left" onKeyDown={e=>{if(e.key==="Delete"){e.preventDefault();onReveal(true);}}}>
          <ProductThumbnail name={item.name} image={item.details?.image} size={64} className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl shrink-0 object-cover"/>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm leading-snug break-words">{item.name}</h3>
            {item.details?.description && <p className="text-xs text-stone-500 line-clamp-2 mt-1">{item.details.description}</p>}
            <span className="inline-flex items-center mt-1 text-xs font-semibold text-primary">฿ {item.price}</span>
          </div>
        </button>
        <div className="flex items-center gap-0.5 shrink-0">
          <button type="button" data-control onClick={()=>{onReveal(false);onToggle(item);}} role="switch" aria-checked={active} aria-label={`${t("เปิดขาย")} ${item.name}`} className="min-h-11 min-w-11 grid place-items-center"><span className={`w-9 h-5 rounded-full p-0.5 flex items-center ${active?"bg-primary justify-end":"bg-stone-300 justify-start"}`}><span className="w-4 h-4 bg-white rounded-full shadow-sm"/></span></button>
          <ChevronRight size={15} className="text-stone-400" aria-hidden="true"/>
        </div>
      </div>
    </div>
  );
}
