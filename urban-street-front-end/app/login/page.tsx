"use client";
import { useLanguage } from "@/components/LanguageProvider";

import { signIn } from "next-auth/react";
import { Lock, Mail } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const { t } = useLanguage();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const result = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (result?.error) {
        setError(t("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง"));
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError(t("เกิดข้อผิดพลาดในการเข้าสู่ระบบ"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-landscape min-h-[100dvh] bg-background flex items-start justify-center px-5">
      <section className="login-form-container w-full max-w-[340px]">
        <div className="mb-6 text-center"><Image src="/brand/logo.svg" alt="" width={84} height={64} className="mx-auto mb-2.5" unoptimized /><h1 className="text-2xl font-semibold">รินหลิวชา</h1><p className="text-[10px] tracking-[.24em] font-normal mt-1">RIN LIU CHA</p></div>
        <div className="login-panel">
          <h2 className="text-lg font-semibold">{t("เข้าสู่ระบบ")}</h2>
          <p className="text-xs text-stone-500 mt-1 mb-3">{t("สำหรับเจ้าของร้านและพนักงาน")}</p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="login-user" className="text-xs font-medium">{t("ชื่อผู้ใช้")}</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input id="login-user" type="text" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder={t("ชื่อผู้ใช้")} className="w-full min-h-12 bg-surface border border-transparent rounded-xl pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="login-password" className="text-xs font-medium">{t("รหัสผ่าน")}</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="w-full min-h-12 bg-surface border border-transparent rounded-xl pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
              </div>
            </div>
            {error && <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-100 p-2.5 rounded-xl">{error}</p>}
            <button type="submit" disabled={isLoading} className="w-full min-h-12 rounded-2xl bg-primary mt-2 text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">{isLoading ? t("กำลังเข้าสู่ระบบ...") : t("เข้าสู่ระบบ")}</button>
          </form>
        </div>
      </section>
    </main>
  );
}
