"use client";
import { useLanguage } from "@/components/LanguageProvider";

import React from "react";
import Image from "next/image";

interface HeaderProps {
  dailyRevenue: number;
  isLoading?: boolean;
}

export function Header({ dailyRevenue, isLoading }: HeaderProps) {
  const { t } = useLanguage();

  return (
    <header className="brand-header pos-header px-3 sm:px-5 flex justify-between items-center sticky top-0 z-30">
      <div className="flex items-center gap-2"><Image src="/brand/logo.svg" alt="" width={40} height={31} unoptimized /><div>
        <h1 className="brand-title">รินหลิวชา</h1>
        <div className="text-xs text-stone-500 flex items-center gap-1.5 font-normal">
          <span>{t(t("ยอดขายวันนี้:"))}</span>
          {isLoading ? (
            <div className="h-4 w-16 bg-stone-100 rounded-md animate-pulse" />
          ) : (
            <span className="text-foreground font-semibold">฿ {dailyRevenue.toLocaleString()}</span>
          )}
        </div>
      </div></div>
    </header>
  );
}
