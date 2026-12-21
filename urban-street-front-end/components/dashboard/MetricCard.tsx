"use client";
import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
interface MetricCardProps {
  title: string; value: string | number; subtitle?: string; icon: LucideIcon;
  trend?: { value: number; isPositive: boolean }; className?: string; isLoading?: boolean;
}
export function MetricCard({title,value,subtitle,icon:Icon,trend,className,isLoading}:MetricCardProps) {
  return <div className={cn("rounded-xl p-3 bg-[#FFFDF9] border border-stone-200",className)}>
    <div className="flex justify-between items-center gap-1 mb-1"><p className="text-xs text-stone-500 font-medium">{title}</p><Icon size={15} strokeWidth={1.6} className="text-accent shrink-0" aria-hidden="true" /></div>
    {isLoading ? <div className="h-6 w-20 bg-stone-100 animate-pulse rounded-md" /> : <h3 className="text-xl font-medium tabular-nums tracking-tight">{typeof value === "number" ? value.toLocaleString() : value}</h3>}
    {trend && !isLoading ? <p className={cn("text-[11px]",trend.isPositive?"text-emerald-700":"text-red-700")}>{trend.isPositive?"+":"-"}{Math.abs(trend.value)}%</p> : subtitle && !isLoading ? <p className="text-[11px] text-stone-500 mt-0.5">{subtitle}</p> : null}
  </div>;
}
