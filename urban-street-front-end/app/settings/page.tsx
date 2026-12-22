"use client";

import { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { UserRound, Languages, RefreshCw, Info, LogOut } from "lucide-react";
import { useAppUpdate } from "@/components/PWAProvider";

export default function SettingsPage() {
  const { data: session } = useSession();
  const update = useAppUpdate();
  const [language, setLanguage] = useState("th");
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => {
    try { setLanguage(localStorage.getItem("urban-language") === "en" ? "en" : "th"); } catch { /* Keep the default language when storage is unavailable. */ }
  }, []);
  const en = language === "en";
  const t = (th: string, english: string) => en ? english : th;
  const changeLanguage = (value: string) => {
    setLanguage(value);
    try { localStorage.setItem("urban-language", value); } catch { /* Keep the selected language for this session. */ }
  };
  const checkUpdate = async () => {
    setChecking(true); setMessage("");
    try {
      const pending = await update?.check();
      setMessage(pending ? t("กำลังตรวจสอบเวอร์ชันใหม่","Checking new version") : t("ไม่พบอัปเดตที่พร้อมติดตั้ง","No update ready to install"));
    } catch { setMessage(t("ตรวจสอบไม่สำเร็จ กรุณาลองใหม่","Check failed. Try again.")); }
    finally { setChecking(false); }
  };
  return (
    <main className="min-h-[calc(100dvh-var(--app-nav-height))] bg-background text-foreground">
      <header className="brand-header pos-header px-3 sm:px-5 sticky top-0 z-30"><h1 className="brand-title">{t("ตั้งค่า","Settings")}</h1><p className="brand-subtitle">{t("บัญชีและการตั้งค่าแอป","Account and app preferences")}</p></header>
      <section className="max-w-xl mx-auto px-3 py-4 space-y-4">
        <div className="flex items-center gap-3 rounded-2xl border ui-surface bg-white p-3">
          <span className="grid place-items-center rounded-full bg-surface w-12 h-12"><UserRound size={20}/></span>
          <div className="min-w-0"><p className="text-sm font-medium truncate">{session?.user?.name || t("บัญชีผู้ใช้","Account")}</p><p className="text-xs text-stone-500 truncate">{session?.user?.email || "RIN LIU CHA"}</p></div>
        </div>
        <div>
          <h2 className="text-xs text-stone-500 mb-2">{t("ทั่วไป","General")}</h2>
          <div className="rounded-2xl border ui-surface bg-white px-3">
            <label className="flex items-center gap-3 min-h-14 text-sm"><Languages size={18}/><span className="flex-1">{t("ภาษาหน้าตั้งค่า","Settings language")}</span><select className="bg-transparent text-sm min-h-11" value={language} onChange={e => changeLanguage(e.target.value)}><option value="th">ไทย</option><option value="en">English</option></select></label>
            <p className="text-xs text-stone-500 pb-3">{t("ภาษาอื่นของระบบยังไม่เปลี่ยนตาม","Other screens remain in Thai for now.")}</p>
          </div>
        </div>
        <div>
          <h2 className="text-xs text-stone-500 mb-2">{t("แอปพลิเคชัน","Application")}</h2>
          <div className="rounded-2xl border ui-surface bg-white px-3 divide-y divide-stone-200">
            <button type="button" disabled={checking} onClick={update?.available ? update.apply : checkUpdate} className="flex items-center gap-3 min-h-14 w-full text-left text-sm"><RefreshCw size={18}/><span className="flex-1">{update?.available ? t("อัปเดตแอป","Update app") : checking ? t("กำลังตรวจสอบ","Checking") : t("ตรวจสอบการอัปเดต","Check for updates")}</span>{update?.available && <span className="text-xs text-primary">{t("มีเวอร์ชันใหม่","Available")}</span>}</button>
            {message && <p role="status" className="text-xs text-stone-500 py-2">{message}</p>}
            <div className="flex items-center gap-3 min-h-14 text-sm"><Info size={18}/><span className="flex-1">{t("เกี่ยวกับแอป","About")}</span><span className="text-xs text-stone-500">RIN LIU CHA POS</span></div>
          </div>
        </div>
        <button type="button" className="flex items-center gap-3 min-h-14 w-full rounded-2xl border ui-surface bg-white px-3 text-sm text-red-700" onClick={() => {
          if (!window.confirm(t("ออกจากระบบ? รายการในตะกร้าจะถูกล้าง","Sign out? Your cart will be cleared."))) return;
          try { sessionStorage.removeItem("urban-cart"); sessionStorage.removeItem("urban-active-tab"); } catch { /* Continue signing out even when storage is unavailable. */ }
          void signOut();
        }}><LogOut size={18}/>{t("ออกจากระบบ","Sign out")}</button>
      </section>
    </main>
  );
}
