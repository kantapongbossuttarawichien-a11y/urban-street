"use client";

import React from "react";
import { LogOut, Settings, BarChart3 } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import Image from "next/image";
import type { AppTab } from "@/components/AppNavigation";

interface HeaderProps {
  dailyRevenue: number;
  isLoading?: boolean;
  onNavigate: (tab: AppTab) => void;
}

export function Header({ dailyRevenue, isLoading, onNavigate }: HeaderProps) {
  const { data: session } = useSession();

  return (
    <header className="brand-header px-3 py-2.5 sm:px-5 flex justify-between items-center sticky top-0 z-30">
      <div className="flex items-center gap-2.5"><Image src="/brand/logo.svg" alt="" width={34} height={26} unoptimized /><div>
        <h1 className="brand-title">รินหลิวชา</h1>
        <div className="text-xs text-stone-500 flex items-center gap-1.5 mt-0.5 font-medium">
          <span>ยอดขายวันนี้:</span>
          {isLoading ? (
            <div className="h-4 w-16 bg-stone-100 rounded-md animate-pulse" />
          ) : (
            <span className="text-foreground">฿ {dailyRevenue.toLocaleString()}</span>
          )}
        </div>
      </div></div>
      <div className="flex gap-1.5 items-center">
        {session?.user?.image && (
          <div className="relative w-8 h-8 rounded-full overflow-hidden border border-stone-100 shadow-sm">
            <Image 
              src={session.user.image} 
              alt={session.user.name || "User profile"} 
              fill
              className="object-cover"
            />
          </div>
        )}
        <nav className="flex items-center gap-1" aria-label="Main Navigation">
          <button
            type="button"
            onClick={() => onNavigate("dashboard")}
            className="hidden md:block p-2.5 rounded-lg hover:bg-stone-50 transition-colors text-stone-600 hover:text-foreground"
            aria-label="View Analytics Dashboard"
            title="Dashboard"
          >
            <BarChart3 size={18} strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("menu")}
            className="hidden md:block p-2.5 rounded-lg hover:bg-stone-50 transition-colors text-stone-600 hover:text-foreground"
            aria-label="Manage Menu Items"
            title="Manage Menu"
          >
            <Settings size={18} strokeWidth={1.5} />
          </button>
          <button 
            onClick={() => {
              try { sessionStorage.removeItem('urban-cart'); } catch { /* Storage may be disabled. */ }
              void signOut();
            }}
            className="min-w-11 min-h-11 grid place-items-center rounded-lg hover:bg-red-50 text-stone-400 hover:text-red-600 transition-colors ml-1"
            aria-label="Sign out of the application"
            title="ออกจากระบบ"
          >
            <LogOut size={18} strokeWidth={1.5} className="sm:hidden" />
            <LogOut size={20} strokeWidth={1.5} className="hidden sm:block" />
          </button>
        </nav>
      </div>
    </header>
  );
}
