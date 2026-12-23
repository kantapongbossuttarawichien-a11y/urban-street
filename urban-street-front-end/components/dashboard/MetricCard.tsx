"use client";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
interface MetricCardProps {
  title: string; value: string | number; subtitle?: string; icon: LucideIcon;
  trend?: { value: number; isPositive: boolean }; className?: string; isLoading?: boolean;
}
export function MetricCard({title,value,subtitle,icon:Icon,trend,className,isLoading}:MetricCardProps) {
  return <div className={cn("metric-tile rounded-2xl p-3 bg-white border ui-surface",className)}>
    <div className="flex justify-between items-center gap-1 mb-1"><p className="metric-label text-xs text-stone-500 font-medium">{title}</p><Icon size={15} strokeWidth={1.6} className="metric-icon text-accent shrink-0" aria-hidden="true" /></div>
    {isLoading ? <div className="h-8 w-20 max-w-full bg-stone-100 animate-pulse rounded-lg" /> : <h3 className="metric-value text-2xl font-semibold tabular-nums tracking-tight">{typeof value === "number" ? value.toLocaleString() : value}</h3>}
    {trend && !isLoading ? <p className={cn("text-[11px]",trend.isPositive?"text-emerald-700":"text-red-700")}>{trend.isPositive?"+":"-"}{Math.abs(trend.value)}%</p> : isLoading && (subtitle || trend) ? <div className="h-[16.5px] mt-0.5 flex items-center"><div className="h-2.5 w-24 max-w-full rounded bg-stone-100 animate-pulse"/></div> : subtitle && !isLoading ? <p className="metric-subtitle text-[11px] text-stone-500 mt-0.5">{subtitle}</p> : null}
  </div>;
}
