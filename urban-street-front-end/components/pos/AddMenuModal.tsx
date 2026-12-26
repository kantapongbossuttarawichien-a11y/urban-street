"use client";
import { BackButton } from "@/components/ui/BackButton";

import React, { useState } from "react";
import { Check, Plus, Save, Trash2, CupSoda, Cuboid, Palette, Tag } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { ModalPortal } from "@/components/common/ModalPortal";
import { sheetyApi } from "@/lib/api";
import {
  MENU_COLOR_OPTIONS,
  MENU_TAGS,
  SWEETNESS_LEVELS,
} from "@/lib/constants";
import type { MenuDetails, MenuItem } from "@/types";
import { MenuImagePicker } from "./MenuImagePicker";

interface AddMenuModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  onError?: (message: string) => void;
  maxOrderIndex: number;
  editingItem?: MenuItem;
}

const DEFAULT_MENU_DETAILS: MenuDetails = {
  description: "",
  sizesEnabled: false,
  sizes: [{ label: "16 oz", extra: 0 }],
  sweetnessEnabled: false,
  sweetness: "หวานปกติ",
  tags: [],
};

const INPUT_CLASS =
  "w-full min-h-12 rounded-xl bg-stone-50 border border-stone-200 px-3 text-sm placeholder:text-stone-300 focus:outline-none focus:ring-2 focus:ring-primary/30";
const CARD_CLASS =
  "rounded-2xl bg-white ui-card-padding space-y-3 border border-stone-100";

function pillClass(selected: boolean) {
  return (
    "min-h-11 px-3 rounded-full text-xs font-medium border " +
    (selected
      ? "bg-primary border-primary text-white"
      : "bg-stone-50 border-stone-100 text-stone-600")
  );
}

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="min-h-11 min-w-11 grid place-items-center"
    >
      <span
        className={`w-10 h-6 rounded-full p-1 flex ${checked ? "bg-primary justify-end" : "bg-stone-300"}`}
      >
        <span className="w-4 h-4 bg-white rounded-full" />
      </span>
    </button>
  );
}

export function AddMenuModal(props: AddMenuModalProps) {
  return (
    <ModalPortal isOpen={props.isOpen}>
      {props.isOpen && (
        <MenuEditor key={props.editingItem?.id ?? "new"} {...props} />
      )}
    </ModalPortal>
  );
}

function MenuEditor({
  editingItem,
  onClose,
  onSuccess,
  onError,
  maxOrderIndex,
}: AddMenuModalProps) {
  const { t } = useLanguage();
  const [name, setName] = useState(editingItem?.name ?? "");
  const [price, setPrice] = useState(String(editingItem?.price ?? ""));
  const [color, setColor] = useState<string>(
    editingItem?.color ?? MENU_COLOR_OPTIONS[0].value,
  );
  const [active, setActive] = useState(editingItem?.isActive ?? true);
  const [details, setDetails] = useState<MenuDetails>(
    editingItem?.details ?? DEFAULT_MENU_DETAILS,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const patchDetails = (value: Partial<MenuDetails>) => {
    setDetails((current) => ({ ...current, ...value }));
  };

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;

    const numericPrice = Number(price);
    const hasInvalidSizes =
      details.sizesEnabled &&
      (details.sizes.length === 0 ||
        details.sizes.some(
          (size) =>
            !size.label.trim() ||
            !Number.isFinite(size.extra) ||
            size.extra < 0,
        ));

    if (
      !name.trim() ||
      !price.trim() ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0 ||
      hasInvalidSizes
    ) {
      setError(t("กรุณาตรวจสอบชื่อ ราคา และขนาดแก้ว"));
      return;
    }

    setBusy(true);
    setError("");

    try {
      const payload = {
        name: name.trim(),
        price: numericPrice,
        color,
        isActive: active,
        details,
      };
      if (editingItem) {
        await sheetyApi.updateMenuItem(editingItem.id, payload);
      } else {
        await sheetyApi.addMenuItem({
          ...payload,
          orderIndex: Math.max(0, maxOrderIndex) + 1,
        });
      }
      onSuccess();
      onClose();
    } catch {
      setError(
        t("บันทึกไม่สำเร็จ กรุณาตรวจสอบการเชื่อมต่อและการตั้งค่า Google Sheets"),
      );
      onError?.(t("ไม่สามารถบันทึกเมนูได้"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1000] bg-background flex flex-col"
      style={{
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
    >
      <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
        <div className="menu-editor-content flex-1 overflow-y-auto overscroll-contain w-full">
          <div className="menu-editor-hero relative w-full max-w-xl mx-auto">
            <MenuImagePicker
              hero
              name={name}
              image={details.image}
              onChange={(image) => patchDetails({ image })}
              disabled={busy}
            />
            <div className="absolute left-4 z-10" style={{ top: "calc(env(safe-area-inset-top, 0px) + 12px)" }}><BackButton label={t("ย้อนกลับ")} disabled={busy} onClick={onClose} /></div>
          </div>
          <div className="menu-editor-fields relative -mt-3 rounded-t-[28px] bg-background px-4 pt-5 pb-4 space-y-3 w-full max-w-xl mx-auto">
            <div className="space-y-2">
              <label className="block text-xs font-medium">
                {t("ชื่อเมนู")}
                <input
                  required
                  value={name}
                  placeholder={t("เช่น ชาขาวมะลิ")}
                  onChange={(e) => setName(e.target.value)}
                  className={`${INPUT_CLASS} mt-1`}
                />
              </label>
              <label className="block text-xs font-medium">
                {t("คำอธิบาย")}
                <textarea
                  rows={2}
                  value={details.description}
                  placeholder={t("ระบุรายละเอียดเครื่องดื่ม")}
                  onChange={(e) => patchDetails({ description: e.target.value })}
                  className={`${INPUT_CLASS} mt-1 py-2 resize-y`}
                />
              </label>
            </div>

          <div className="grid grid-cols-2 gap-3 items-end">
            <label className="text-xs font-medium">
              {t("ราคาจำหน่าย (บาท)")}
              <input
                type="number"
                min="0"
                step="0.01"
                required
                value={price}
                placeholder="0.00"
                onChange={(e) => setPrice(e.target.value)}
                className={`${INPUT_CLASS} mt-1 font-semibold`}
              />
            </label>
            <div className="text-xs font-medium">
              {t("สถานะการขาย")}
              <div className="flex items-center gap-2">
                <ToggleSwitch
                  checked={active}
                  onChange={setActive}
                  label={t("สถานะการขาย")}
                />
                {active ? t("เปิดขาย") : t("ปิดขาย")}
              </div>
            </div>
          </div>

          <section className={CARD_CLASS}>
            <div className="flex justify-between items-center">
              <h2 className="font-semibold ui-section-title flex items-center gap-2"><CupSoda size={19} />{t("ขนาดแก้ว")}</h2>
              <ToggleSwitch
                checked={details.sizesEnabled}
                onChange={(sizesEnabled) => patchDetails({ sizesEnabled })}
                label={t("เปิดตัวเลือกขนาดแก้ว")}
              />
            </div>

            {details.sizesEnabled && (
              <>
                <div className="space-y-2">
                  {details.sizes.map((size, index) => (
                    <div key={index} className="flex gap-2 items-end">
                      <input
                        aria-label={t("ขนาดแก้ว")}
                        value={size.label}
                        onChange={(e) =>
                          patchDetails({
                            sizes: details.sizes.map((entry, idx) =>
                              idx === index
                                ? { ...entry, label: e.target.value }
                                : entry,
                            ),
                          })
                        }
                        className={`${INPUT_CLASS} flex-1 min-w-0`}
                      />
                      <label className="flex flex-col gap-1 text-xs w-24 shrink-0">
                        {t("เพิ่มราคา ฿")}
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={size.extra}
                          onChange={(e) =>
                            patchDetails({
                              sizes: details.sizes.map((entry, idx) =>
                                idx === index
                                  ? { ...entry, extra: Number(e.target.value) }
                                  : entry,
                              ),
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <button
                        type="button"
                        aria-label={t("ลบขนาด")}
                        disabled={details.sizes.length <= 1}
                        onClick={() =>
                          patchDetails({
                            sizes: details.sizes.filter((_, idx) => idx !== index),
                          })
                        }
                        className="min-h-11 min-w-11 grid place-items-center text-stone-500 disabled:opacity-30"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="flex items-center gap-1 min-h-11 text-primary text-sm"
                  onClick={() =>
                    patchDetails({
                      sizes: [...details.sizes, { label: "", extra: 0 }],
                    })
                  }
                >
                  <Plus size={16} />
                  {t("เพิ่มขนาด")}
                </button>
              </>
            )}
          </section>

          <section className={CARD_CLASS}>
            <div className="flex items-center justify-between">
              <h2 className="font-semibold ui-section-title flex items-center gap-2"><Cuboid size={19} />{t("ระดับความหวาน")}</h2>
              <ToggleSwitch
                checked={details.sweetnessEnabled}
                onChange={(sweetnessEnabled) =>
                  patchDetails({ sweetnessEnabled })
                }
                label={t("เปิดตัวเลือกความหวาน")}
              />
            </div>

            {details.sweetnessEnabled && (
              <>
                <p className="text-xs text-stone-500">
                  {t("เลือกค่าเริ่มต้น")}
                </p>
                <div className="grid grid-cols-3 gap-1">
                  {SWEETNESS_LEVELS.map((level) => (
                    <button
                      type="button"
                      key={level}
                      aria-pressed={details.sweetness === level}
                      onClick={() => patchDetails({ sweetness: level })}
                      className={pillClass(details.sweetness === level)}
                    >
                      {t(level)}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          <section className={CARD_CLASS}>
            <h2 className="font-semibold ui-section-title flex items-center gap-2"><Tag size={19} />{t("แท็ก")}</h2>
            <div className="flex flex-wrap gap-2">
              {MENU_TAGS.map((tag) => {
                const selected = details.tags.includes(tag);
                return (
                  <button
                    type="button"
                    key={tag}
                    aria-pressed={selected}
                    className={pillClass(selected)}
                    onClick={() =>
                      patchDetails({
                        tags: selected
                          ? details.tags.filter((existing) => existing !== tag)
                          : [...details.tags, tag],
                      })
                    }
                  >
                    {t(tag)}
                  </button>
                );
              })}
            </div>
          </section>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}
          </div>
          <div className="menu-editor-appearance">          <section className={CARD_CLASS}>
            <h2 className="font-semibold ui-section-title flex items-center gap-2"><Palette size={19} />{t("ธีมสี")}</h2>
            <div className="flex gap-2 overflow-x-auto py-1">
              {MENU_COLOR_OPTIONS.map((option) => (
                <button
                  type="button"
                  key={option.value}
                  aria-label={option.name}
                  aria-pressed={color === option.value}
                  onClick={() => setColor(option.value)}
                  className={`w-11 h-11 shrink-0 rounded-xl grid place-items-center border ${option.value} ${
                    color === option.value
                      ? "ring-2 ring-primary"
                      : "border-stone-100"
                  }`}
                >
                  {color === option.value && <Check size={17} />}
                </button>
              ))}
            </div>
          </section>

</div>
        </div>

        <footer className="menu-editor-footer shrink-0 bg-background border-t border-stone-100 px-4 py-3 w-full max-w-xl mx-auto space-y-1">
          <button
            disabled={busy}
            type="submit"
            className="ui-button-primary w-full rounded-full bg-primary text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Save size={18} />
            {busy ? t("กำลังบันทึก...") : t("บันทึกการเปลี่ยนแปลง")}
          </button>
          <button
            disabled={busy}
            type="button"
            onClick={onClose}
            className="ui-button-secondary w-full text-stone-600"
          >
            {t("ยกเลิก")}
          </button>
        </footer>
      </form>
    </div>
  );
}
