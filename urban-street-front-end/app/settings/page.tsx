"use client";

import { PaymentSettings } from "@/components/settings/PaymentSettings";
import { PrinterSettings } from "@/components/settings/PrinterSettings";
import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Info, Languages, LogOut, RefreshCw, UserRound } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useSalesCache } from "@/components/DataCacheProvider";
import { useAppUpdate } from "@/components/PWAProvider";
import { STORAGE_KEYS } from "@/lib/constants";

export default function SettingsPage() {
  const { data: session } = useSession();
  const update = useAppUpdate();
  const { pendingSyncCount, syncingSales, syncSales } = useSalesCache();
  const { language, setLanguage, t } = useLanguage();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");

  const checkUpdate = async () => {
    setChecking(true);
    setMessage("");
    try {
      const pending = await update?.check();
      setMessage(
        pending
          ? t("กำลังตรวจสอบเวอร์ชันใหม่")
          : t("ไม่พบอัปเดตที่พร้อมติดตั้ง"),
      );
    } catch {
      setMessage(t("ตรวจสอบไม่สำเร็จ กรุณาลองใหม่"));
    } finally {
      setChecking(false);
    }
  };

  const handleSignOut = () => {
    if (!window.confirm(t("ออกจากระบบ? รายการในตะกร้าจะถูกล้าง"))) return;
    try {
      sessionStorage.removeItem(STORAGE_KEYS.cart);
      sessionStorage.removeItem(STORAGE_KEYS.activeTab);
    } catch {
      // Continue signing out even when storage is unavailable.
    }
    void signOut();
  };

  return (
    <main className="min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground">
      <header className="brand-header pos-header ui-page-padding sticky top-0 z-30">
        <h1 className="brand-title">{t("ตั้งค่า")}</h1>
        <p className="brand-subtitle">{t("บัญชีและการตั้งค่าแอป")}</p>
      </header>

      <section className="max-w-xl mx-auto ui-page-padding py-4 space-y-3">
        <div className="flex items-center gap-3 rounded-2xl border ui-surface bg-white p-3">
          <span className="grid place-items-center rounded-full bg-surface w-12 h-12">
            <UserRound size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">
              {session?.user?.name || t("บัญชีผู้ใช้")}
            </p>
            <p className="text-xs text-stone-500 truncate">
              {session?.user?.email || "RIN LIU CHA"}
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-medium text-stone-500">{t("การขายและอุปกรณ์")}</h2>
        <PaymentSettings />
        <PrinterSettings />
        <div className="rounded-2xl border ui-surface bg-white px-3">
          <div className="flex items-center gap-3 min-h-12 py-3 text-sm">
            <RefreshCw size={18} className="shrink-0" />
            <div className="flex-1 min-w-0">
              <p>{t("การส่งข้อมูลยอดขาย")}</p>
              <p className="text-xs text-stone-500 mt-1">{syncingSales ? t("กำลังส่งข้อมูล") : pendingSyncCount ? `${pendingSyncCount} ${t("ออเดอร์รอส่ง")}` : t("ไม่มีออเดอร์รอส่ง")}</p>
            </div>
            <button type="button" disabled={syncingSales || !pendingSyncCount} onClick={()=>void syncSales()} className="text-sm text-primary shrink-0 disabled:opacity-40 min-h-11 px-1">{t("ส่งข้อมูลอีกครั้ง")}</button>
          </div>
        </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-medium text-stone-500">{t("การตั้งค่าทั่วไป")}</h2>
          <div className="rounded-2xl border ui-surface bg-white px-3">
            <label className="flex items-center gap-3 min-h-12 py-3 text-sm">
              <Languages size={18} className="shrink-0" />
              <span className="flex-1 min-w-0">
                <span className="block">{t("ภาษาแอป")}</span>
                <span className="block text-xs text-stone-500 mt-1">{t("เปลี่ยนภาษาทั้งแอป")}</span>
              </span>
              <select
                aria-label={t("ภาษาแอป")}
                className="bg-transparent text-sm min-h-11 shrink-0 text-right"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="th">ไทย</option>
                <option value="en">English</option>
              </select>
            </label>
          </div>
        </div>

        <div className="space-y-3">
        <div>
          <h2 className="text-sm font-medium text-stone-500 mb-2">{t("แอปพลิเคชัน")}</h2>
          <div className="rounded-2xl border ui-surface bg-white px-3 divide-y divide-stone-200">
            <button
              type="button"
              disabled={checking}
              onClick={update?.available ? update.apply : checkUpdate}
              className="flex items-center gap-3 min-h-12 w-full text-left text-sm"
            >
              <RefreshCw size={18} />
              <span className="flex-1">
                {update?.available
                  ? t("อัปเดตแอป")
                  : checking
                    ? t("กำลังตรวจสอบ")
                    : t("ตรวจสอบการอัปเดต")}
              </span>
              {update?.available && (
                <span className="text-xs text-primary">
                  {t("มีเวอร์ชันใหม่")}
                </span>
              )}
            </button>

            {message && (
              <p role="status" className="text-xs text-stone-500 py-2">
                {message}
              </p>
            )}

            <div className="flex items-center gap-3 min-h-12 text-sm">
              <Info size={18} />
              <span className="flex-1">{t("เกี่ยวกับแอป")}</span>
              <span className="text-xs text-stone-500">RIN LIU CHA POS</span>
            </div>
          </div>
        </div>

        </div>

        <button
          type="button"
          className="flex items-center gap-3 min-h-12 w-full rounded-2xl border ui-surface bg-white px-3 text-sm text-red-700"
          onClick={handleSignOut}
        >
          <LogOut size={18} />
          {t("ออกจากระบบ")}
        </button>
      </section>
    </main>
  );
}
