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
      "relative overflow-hidden rounded-xl p-3 bg-white border border-stone-200 transition-all hover:shadow-md group",
      className
    )}>
      <div className="flex justify-between items-start mb-2">
        <div className={cn(
          "p-1.5 rounded-md transition-colors",
          title === "ยอดขายรวม" ? "bg-primary text-white" : "bg-surface text-foreground"
        )}>
          <Icon size={16} strokeWidth={1.7} className="sm:hidden" />
          <Icon size={16} strokeWidth={1.7} className="hidden sm:block" />
        </div>
        {trend && !isLoading && (
          <div className={cn(
            "text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-widest",
            trend.isPositive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
          )}>
            {trend.isPositive ? "+" : "-"}{Math.abs(trend.value)}%
          </div>
        )}
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-stone-500">{title}</p>
        {isLoading ? (
          <div className="h-6 w-20 bg-stone-100 animate-pulse rounded-2xl" />
        ) : (
          <h3 className="text-xl sm:text-2xl font-semibold tabular-nums tracking-tight text-foreground">
            {typeof value === 'number' ? value.toLocaleString() : value}
          </h3>
        )}
        {subtitle && !isLoading && (
          <p className="text-[11px] text-stone-500 mt-1">{subtitle}</p>
        )}
      </div>
      
      {/* Subtle hover effect */}
      <div className="absolute inset-0 bg-black/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </div>
  );
}
