"use client";

import { signIn } from "next-auth/react";
import { Lock, Mail } from "lucide-react";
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
    <main className="min-h-[100dvh] bg-background flex items-center justify-center p-5 sm:p-10">
      <div className="w-full max-w-4xl overflow-hidden rounded-3xl border border-stone-200 bg-white grid md:grid-cols-[.9fr_1.1fr]">
        <section className="relative bg-primary text-white px-8 py-10 sm:p-12 flex flex-col justify-between overflow-hidden">
          <div aria-hidden="true" className="absolute -right-24 -bottom-24 w-72 h-72 rounded-full border border-white/20" />
          <div aria-hidden="true" className="absolute -right-16 -bottom-16 w-56 h-56 rounded-full border border-white/20" />
          <div className="relative"><p className="text-xs tracking-[.22em] text-[#E6D5B6]">FLORAL TEA · POS</p><h1 className="text-4xl sm:text-5xl font-medium mt-4 leading-relaxed">รินหลิวชา</h1><div className="w-10 h-px bg-accent my-5" /><p className="text-sm text-white/80 leading-relaxed">ระบบจัดการร้านชา<br/>สำหรับการขายในทุกวัน</p></div>
          <p className="hidden md:block text-xs text-white/70 relative mt-16">POINT OF SALE / STAFF ACCESS</p>
        </section>
        <section className="p-6 sm:p-12">
          <p className="brand-kicker">STAFF ACCESS</p><h2 className="brand-title mt-2">เข้าสู่ระบบ</h2><p className="text-sm text-stone-500 mt-2 mb-7">กรอกข้อมูลเพื่อเริ่มจัดการร้านของคุณ</p>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2"><label htmlFor="login-user" className="text-sm font-medium">ชื่อผู้ใช้</label><div className="relative"><Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" /><input id="login-user" type="text" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="ชื่อผู้ใช้" className="w-full min-h-12 bg-background border border-stone-200 rounded-xl pl-12 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" /></div></div>
            <div className="space-y-2"><label htmlFor="login-password" className="text-sm font-medium">รหัสผ่าน</label><div className="relative"><Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-stone-400" /><input id="login-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required placeholder="••••••••" className="w-full min-h-12 bg-background border border-stone-200 rounded-xl pl-12 pr-4 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15" /></div></div>
            {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 p-3 rounded-xl">{error}</p>}
            <button type="submit" disabled={isLoading} className="w-full min-h-12 rounded-xl bg-primary text-white font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors">{isLoading ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}</button>
          </form><p className="text-xs text-stone-400 mt-8">สำหรับเจ้าของร้านและพนักงาน</p>
        </section>
      </div>
    </main>
  );
}
