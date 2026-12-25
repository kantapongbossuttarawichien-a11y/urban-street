"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { ProductThumbnail } from "./ProductThumbnail";

const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024;
const MAX_ENCODED_LENGTH = 40_000;
const CROP_SIZES = [384, 320, 256, 192] as const;
const CROP_QUALITIES = [0.85, 0.7, 0.55, 0.4] as const;

interface MenuImagePickerProps {
  name: string;
  image?: string;
  onChange: (image?: string) => void;
  disabled: boolean;
  hero?: boolean;
}

export function MenuImagePicker({
  name,
  image,
  onChange,
  disabled,
  hero = false,
}: MenuImagePickerProps) {
  const { t } = useLanguage();
  const inputRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLImageElement>(null);

  const [source, setSource] = useState<string>();
  const [dimensions, setDimensions] = useState({ w: 1, h: 1 });
  const [zoom, setZoom] = useState(1);
  const [x, setX] = useState(50);
  const [y, setY] = useState(50);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source);
    };
  }, [source]);

  const side = Math.min(dimensions.w, dimensions.h) / zoom;
  const left = ((dimensions.w - side) * x) / 100;
  const top = ((dimensions.h - side) * y) / 100;

  function cropImage() {
    if (!photoRef.current?.complete || !photoRef.current.naturalWidth) return;

    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    for (const size of CROP_SIZES) {
      canvas.width = size;
      canvas.height = size;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, size, size);
      ctx.drawImage(photoRef.current, left, top, side, side, 0, 0, size, size);

      for (const quality of CROP_QUALITIES) {
        const webpData = canvas.toDataURL("image/webp", quality);
        const result = webpData.startsWith("data:image/webp")
          ? webpData
          : canvas.toDataURL("image/jpeg", quality);

        if (result.length <= MAX_ENCODED_LENGTH) {
          onChange(result);
          setSource(undefined);
          setError("");
          return;
        }
      }
    }

    setError(t("รูปมีขนาดใหญ่เกินไป"));
  }

  const sliders: Array<{
    label: string;
    value: number;
    set: (next: number) => void;
    min: number;
    max: number;
    step: number;
  }> = [
    { label: t("ซูม"), value: zoom, set: setZoom, min: 1, max: 3, step: 0.05 },
    { label: t("ตำแหน่งแนวนอน"), value: x, set: setX, min: 0, max: 100, step: 1 },
    { label: t("ตำแหน่งแนวตั้ง"), value: y, set: setY, min: 0, max: 100, step: 1 },
  ];

  return (
    <div className={hero ? "relative w-full" : "w-24 shrink-0 space-y-1"}>
      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          if (file.size > MAX_FILE_SIZE_BYTES) {
            setError(t("รูปมีขนาดใหญ่เกินไป"));
            return;
          }
          setError("");
          setZoom(1);
          setX(50);
          setY(50);
          setSource(URL.createObjectURL(file));
        }}
      />

      <button
        type="button"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
        aria-label={t(image ? "เปลี่ยนรูป" : "เพิ่มรูป")}
        className={hero ? "relative block w-full h-[32dvh] min-h-[180px] max-h-[280px] overflow-hidden bg-surface" : "relative block w-24 h-24 rounded-2xl overflow-hidden"}
      >
        <ProductThumbnail
          name={name}
          image={image}
          size={hero ? 384 : 104}
          className={hero ? "w-full h-full object-contain" : "w-full h-full object-cover"}
        />
        <span className={hero ? "absolute right-4 rounded-full bg-white/95 text-primary min-h-11 px-4 flex items-center gap-2 text-sm font-medium" : "absolute bottom-1 right-1 rounded-full bg-primary text-white w-7 h-7 grid place-items-center"} style={hero ? { top: "calc(env(safe-area-inset-top, 0px) + 12px)" } : undefined}>
          {hero ? <><Camera size={18} />{t(image ? "เปลี่ยนรูป" : "เพิ่มรูป")}</> : <Plus size={16} />}
        </span>
      </button>

      {image && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(undefined)}
          className={hero ? "absolute bottom-5 right-4 rounded-full bg-white/95 px-3 min-h-11 text-xs flex items-center gap-1 text-stone-600" : "text-xs flex items-center gap-1 text-stone-600"}
        >
          <Trash2 size={12} />
          {t("ลบรูป")}
        </button>
      )}

      {!source && error && (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      )}

      {source && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t("ตัดรูป")}
          className="menu-image-cropper fixed inset-0 z-[1100] bg-background flex flex-col items-center justify-center gap-4 p-5 overflow-y-auto"
        >
          <h2 className="font-bold text-lg">{t("ตัดรูป")} · 1:1</h2>

          <div
            className="relative w-full max-w-[320px] aspect-square overflow-hidden rounded-xl bg-stone-200 touch-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const width = e.currentTarget.clientWidth;
              setX((prev) =>
                Math.max(
                  0,
                  Math.min(
                    100,
                    prev -
                      ((e.movementX * side) / width / Math.max(1, dimensions.w - side)) *
                        100,
                  ),
                ),
              );
              setY((prev) =>
                Math.max(
                  0,
                  Math.min(
                    100,
                    prev -
                      ((e.movementY * side) / width / Math.max(1, dimensions.h - side)) *
                        100,
                  ),
                ),
              );
            }}
          >
            <img
              ref={photoRef}
              src={source}
              alt=""
              draggable={false}
              onLoad={(e) =>
                setDimensions({
                  w: e.currentTarget.naturalWidth,
                  h: e.currentTarget.naturalHeight,
                })
              }
              onError={() => {
                setSource(undefined);
                setError(t("ไม่สามารถเปิดรูปนี้ได้"));
              }}
              className="absolute max-w-none pointer-events-none"
              style={{
                width: `${(dimensions.w / side) * 100}%`,
                height: `${(dimensions.h / side) * 100}%`,
                left: `${(-left / side) * 100}%`,
                top: `${(-top / side) * 100}%`,
              }}
            />
          </div>

          <div className="w-full max-w-[320px] space-y-2">
            {sliders.map((slider) => (
              <label key={slider.label} className="block text-xs">
                {slider.label}
                <input
                  className="w-full accent-primary"
                  type="range"
                  value={slider.value}
                  min={slider.min}
                  max={slider.max}
                  step={slider.step}
                  onChange={(e) => slider.set(Number(e.target.value))}
                />
              </label>
            ))}
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          )}

          <button
            type="button"
            onClick={cropImage}
            className="w-full max-w-[320px] min-h-12 rounded-full bg-primary text-white"
          >
            {t("ใช้รูปนี้")}
          </button>
          <button
            type="button"
            onClick={() => {
              setSource(undefined);
              setError("");
            }}
            className="min-h-11"
          >
            {t("ยกเลิก")}
          </button>
        </div>
      )}
    </div>
  );
}
