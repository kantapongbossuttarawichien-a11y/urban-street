"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
  isLoading?: boolean;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  className,
  isLoading
}: MetricCardProps) {
  return (
    <div className={cn(
      "relative overflow-hidden rounded-2xl sm:rounded-2xl p-4 sm:p-5 bg-white border border-stone-100 shadow-sm transition-all hover:shadow-md group",
      className
    )}>
      <div className="flex justify-between items-start mb-3 sm:mb-4">
        <div className={cn(
          "p-2.5 sm:p-4 rounded-xl sm:rounded-[1.5rem] transition-colors",
          title === "ยอดขายรวม" ? "bg-primary text-white" : "bg-surface text-foreground"
        )}>
          <Icon size={20} strokeWidth={2.5} className="sm:hidden" />
          <Icon size={24} strokeWidth={2.5} className="hidden sm:block" />
        </div>
        {trend && !isLoading && (
          <div className={cn(
            "text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest",
            trend.isPositive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
          )}>
            {trend.isPositive ? "+" : "-"}{Math.abs(trend.value)}%
          </div>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-[9px] sm:text-[10px] font-bold text-stone-400 uppercase tracking-wide sm:tracking-[0.15em]">{title}</p>
        {isLoading ? (
          <div className="h-10 w-24 bg-stone-100 animate-pulse rounded-2xl" />
        ) : (
          <h3 className="text-2xl sm:text-3xl font-bold tracking-tighter text-foreground">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </h3>
        )}
        {subtitle && !isLoading && (
          <p className="text-[9px] sm:text-[10px] font-bold text-stone-300 uppercase tracking-tighter mt-1">{subtitle}</p>
        )}
      </div>
      
      {/* Subtle hover effect */}
      <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </div>
  );
}
