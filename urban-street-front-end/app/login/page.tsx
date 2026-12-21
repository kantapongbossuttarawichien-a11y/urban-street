"use client";

import { signIn } from "next-auth/react";
import { Lock, Mail } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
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
        setError("ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("เกิดข้อผิดพลาดในการเข้าสู่ระบบ");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="login-landscape min-h-[100dvh] bg-background flex items-center justify-center px-5 pt-10 pb-24">
      <section className="w-full max-w-[360px]">
        <div className="mb-8 text-center"><Image src="/brand/logo.svg" alt="" width={96} height={73} className="mx-auto mb-3" unoptimized /><h1 className="text-2xl font-medium">รินหลิวชา</h1><p className="text-[11px] tracking-[.24em] font-medium mt-1">RIN LIU CHA</p></div>
        <div className="px-1 sm:px-4">
          <h2 className="text-lg font-medium">เข้าสู่ระบบ</h2>
          <p className="text-xs text-stone-500 mt-1 mb-4">สำหรับเจ้าของร้านและพนักงาน</p>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="space-y-1">
              <label htmlFor="login-user" className="text-xs font-medium">ชื่อผู้ใช้</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input id="login-user" type="text" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="ชื่อผู้ใช้" className="w-full min-h-11 bg-white/60 border border-stone-200 rounded-lg pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="login-password" className="text-xs font-medium">รหัสผ่าน</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
                <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="w-full min-h-11 bg-white/60 border border-stone-200 rounded-lg pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" />
              </div>
            </div>
            {error && <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-100 p-2.5 rounded-lg">{error}</p>}
            <button type="submit" disabled={isLoading} className="w-full min-h-11 rounded-lg bg-primary mt-2 text-white text-sm font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">{isLoading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}</button>
          </form>
        </div>
      </section>
    </main>
  );
}
