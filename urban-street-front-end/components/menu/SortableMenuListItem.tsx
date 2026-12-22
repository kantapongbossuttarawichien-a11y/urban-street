"use client";

import React, { useRef, useState } from "react";
import { ChevronRight, GripVertical, Trash2 } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useLanguage } from "@/components/LanguageProvider";
import { ProductThumbnail } from "@/components/pos/ProductThumbnail";
import type { MenuItem } from "@/types";

const SWIPE_REVEAL_WIDTH = 72;

interface SortableMenuListItemProps {
  item: MenuItem;
  onToggle: (item: MenuItem) => void;
  onEdit: (item: MenuItem) => void;
  onDelete: (id: number | string) => void;
  revealed: boolean;
  onReveal: (value: boolean) => void;
}

export function SortableMenuListItem({
  item,
  onToggle,
  onDelete,
  onEdit,
  revealed,
  onReveal,
}: SortableMenuListItemProps) {
  const { t } = useLanguage();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const start = useRef<{
    x: number;
    y: number;
    id: number;
    horizontal: boolean;
    vertical: boolean;
  } | null>(null);
  const suppressClick = useRef(false);
  const [offset, setOffset] = useState<number | null>(null);
  const active = item.isActive !== false;

  const finishSwipe = (
    e: React.PointerEvent<HTMLDivElement>,
    cancelled = false,
  ) => {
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
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : 0,
      }}
      className="relative overflow-hidden rounded-2xl"
    >
      <button
        type="button"
        tabIndex={revealed ? 0 : -1}
        aria-hidden={!revealed}
        aria-label={`${t("ลบ")} ${item.name}`}
        onClick={() => {
          onReveal(false);
          onDelete(item.id);
        }}
        style={{
          visibility: revealed || (offset !== null && offset < 0) ? "visible" : "hidden",
        }}
        className="absolute inset-y-1 right-0 w-[68px] rounded-xl bg-red-50 text-red-600 flex flex-col items-center justify-center gap-1 text-xs font-medium"
      >
        <Trash2 size={20} />
        {t("ลบ")}
      </button>

      <div
        className={`relative flex items-center gap-1.5 bg-white p-2.5 rounded-2xl border border-stone-100 ${isDragging ? "shadow-lg" : ""}`}
        style={{
          transform: `translateX(${offset ?? (revealed ? -SWIPE_REVEAL_WIDTH : 0)}px)`,
          transition: offset === null ? "transform 180ms ease" : "none",
          touchAction: "pan-y",
        }}
        onPointerDown={(e) => {
          suppressClick.current = false;
          if (e.button !== 0 || (e.target as Element).closest("button[data-control]")) {
            return;
          }
          start.current = {
            x: e.clientX,
            y: e.clientY,
            id: e.pointerId,
            horizontal: false,
            vertical: false,
          };
        }}
        onPointerMove={(e) => {
          const gesture = start.current;
          if (!gesture || gesture.id !== e.pointerId || gesture.vertical) return;

          const dx = e.clientX - gesture.x;
          const dy = e.clientY - gesture.y;

          if (!gesture.horizontal && Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
            gesture.vertical = true;
            return;
          }
          if (!gesture.horizontal && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
            gesture.horizontal = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          if (gesture.horizontal) {
            const base = revealed ? -SWIPE_REVEAL_WIDTH : 0;
            setOffset(Math.max(-SWIPE_REVEAL_WIDTH, Math.min(0, base + dx)));
          }
        }}
        onPointerUp={(e) => finishSwipe(e)}
        onPointerCancel={(e) => finishSwipe(e, true)}
        onClick={(e) => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          if ((e.target as Element).closest("button[data-control]")) return;
          if (revealed) {
            onReveal(false);
          } else {
            onEdit(item);
          }
        }}
      >
        <button
          type="button"
          data-control
          {...attributes}
          {...listeners}
          aria-label={`${t("จัดลำดับ")} ${item.name}`}
          className="shrink-0 touch-none cursor-grab text-stone-400 min-h-11 w-6 grid place-items-center"
        >
          <GripVertical size={17} />
        </button>

        <button
          type="button"
          aria-label={`${t("แก้ไข")} ${item.name}`}
          className="flex items-center gap-2.5 flex-1 min-w-0 text-left"
          onKeyDown={(e) => {
            if (e.key === "Delete") {
              e.preventDefault();
              onReveal(true);
            }
          }}
        >
          <ProductThumbnail
            name={item.name}
            image={item.details?.image}
            size={64}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl shrink-0 object-cover"
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm leading-snug break-words">
              {item.name}
            </h3>
            {item.details?.description && (
              <p className="text-xs text-stone-500 line-clamp-2 mt-1">
                {item.details.description}
              </p>
            )}
            <span className="inline-flex items-center mt-1 text-xs font-semibold text-primary">
              ฿ {item.price}
            </span>
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            data-control
            onClick={() => {
              onReveal(false);
              onToggle(item);
            }}
            role="switch"
            aria-checked={active}
            aria-label={`${t("เปิดขาย")} ${item.name}`}
            className="min-h-11 min-w-11 grid place-items-center"
          >
            <span
              className={`w-9 h-5 rounded-full p-0.5 flex items-center ${active ? "bg-primary justify-end" : "bg-stone-300 justify-start"}`}
            >
              <span className="w-4 h-4 bg-white rounded-full shadow-sm" />
            </span>
          </button>
          <ChevronRight size={15} className="text-stone-400" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}
