'use client';
import { useLanguage } from "@/components/LanguageProvider";
import { STORAGE_KEYS } from "@/lib/constants";

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const UpdateContext = createContext<{ available: boolean; check: () => Promise<boolean>; apply: () => void } | null>(null);
export function useAppUpdate() { return useContext(UpdateContext); }

export function PWAProvider({ children }: { children: ReactNode }) {
  const { t } = useLanguage();
  const [install, setInstall] = useState<InstallEvent | null>(null);
  const [ios, setIos] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    let disposed = false;
    const syncConnection = () => setOffline(!navigator.onLine);
    const onInstall = (event: Event) => { event.preventDefault(); setInstall(event as InstallEvent); };
    const installed = () => { setInstall(null); setIos(false); };
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone;
    const preventGesture = (event: Event) => event.preventDefault();
    const preventPinch = (event: TouchEvent) => {
      if (event.touches.length > 1) event.preventDefault();
    };
    if (standalone) {
      document.documentElement.classList.add('pwa-standalone');
      document.addEventListener('gesturestart', preventGesture, { passive: false });
      document.addEventListener('gesturechange', preventGesture, { passive: false });
      document.addEventListener('gestureend', preventGesture, { passive: false });
      document.addEventListener('touchmove', preventPinch, { passive: false });
    }
    setIos(!standalone && (/iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)));
    try { setDismissed(sessionStorage.getItem(STORAGE_KEYS.installDismissed) === '1'); } catch { setDismissed(false); }
    syncConnection();
    window.addEventListener('online', syncConnection);
    window.addEventListener('offline', syncConnection);
    window.addEventListener('beforeinstallprompt', onInstall);
    window.addEventListener('appinstalled', installed);
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).then(reg => {
        if (disposed) return;
        if (reg.waiting) setWaiting(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const worker = reg.installing;
          worker?.addEventListener('statechange', () => {
            if (!disposed && worker.state === 'installed' && navigator.serviceWorker.controller) setWaiting(reg.waiting);
          });
        });
      }).catch(error => console.error('PWA registration failed', error));
    }
    return () => {
      disposed = true;
      window.removeEventListener('online', syncConnection);
      window.removeEventListener('offline', syncConnection);
      window.removeEventListener('beforeinstallprompt', onInstall);
      window.removeEventListener('appinstalled', installed);
      if (standalone) {
        document.documentElement.classList.remove('pwa-standalone');
        document.removeEventListener('gesturestart', preventGesture);
        document.removeEventListener('gesturechange', preventGesture);
        document.removeEventListener('gestureend', preventGesture);
        document.removeEventListener('touchmove', preventPinch);
      }
    };
  }, []);

  const dismiss = () => {
    setDismissed(true);
    try { sessionStorage.setItem(STORAGE_KEYS.installDismissed, '1'); } catch { /* Storage may be disabled. */ }
  };

  const apply = () => {
    if (!waiting || !window.confirm(t("กรุณาบันทึกรายการขายก่อนอัปเดต ต้องการอัปเดตตอนนี้หรือไม่?"))) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    waiting.postMessage({ type: 'SKIP_WAITING' });
  };
  const check = async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.getRegistration('/');
    if (!reg) return false;
    await reg.update();
    if (reg.waiting) setWaiting(reg.waiting);
    return !!reg.waiting || !!reg.installing;
  };
  return (
    <UpdateContext.Provider value={{ available: !!waiting, check, apply }}>
      <div className="pwa-notices">
      {offline && <div className="pwa-status" role="status">{t("ออฟไลน์ — รายการขายที่บันทึกในเครื่องยังอยู่ กรุณาเปิดหน้าขายอีกครั้งเมื่อเน็ตกลับมา")}</div>}
      {!dismissed && (install || ios) && <aside className="pwa-install" aria-label={t("ติดตั้งแอป")}>
        <img src="/icons/icon-192.png" alt="" width="40" height="40" />
        <div><strong>รินหลิวชา</strong><p>{ios ? t("ติดตั้ง: กดแชร์ แล้วเลือกเพิ่มไปยังหน้าจอโฮม") : t("เพิ่มแอปไว้บนหน้าจอหลัก")}</p></div>
        {install && <button onClick={async () => {
          try { await install.prompt(); await install.userChoice; setInstall(null); } catch { setInstall(null); }
        }}>{t("ติดตั้ง")}</button>}
        <button onClick={dismiss} aria-label={t("ปิดคำแนะนำติดตั้ง")}>×</button>
      </aside>}
      </div>
      {children}
    </UpdateContext.Provider>
  );
}
