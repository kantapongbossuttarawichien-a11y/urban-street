import { useCallback, useEffect, useMemo, useState } from "react";
import { sheetyApi } from "@/lib/api";
import { formatBangkokDate, getBangkokHour } from "@/lib/date";
import { useSalesCache } from "@/components/DataCacheProvider";
import { useNativeNavigation } from "@/components/NativeNavigationContext";

export type TimePeriod = "today" | "yesterday" | "7d" | "month" | "all" | "custom";

export function useDashboard() {
  const { activeTab } = useNativeNavigation();
  const {
    sales,
    isSalesInitialLoading,
    refreshSales,
    invalidateDailyStats,
  } = useSalesCache();
  const [period, setPeriod] = useState<TimePeriod>("today");

  const fetchSales = useCallback(
    () => refreshSales({ force: true }),
    [refreshSales],
  );

  useEffect(() => {
    if (activeTab !== "dashboard") return;
    void refreshSales();
  }, [activeTab, refreshSales]);

  const voidSale = useCallback(async (id: number | string) => {
    const sale = sales.find((record) => String(record.id) === String(id));
    if (!sale) return;

    await sheetyApi.voidOrder(sale);
    invalidateDailyStats();
    await fetchSales();
  }, [fetchSales, invalidateDailyStats, sales]);

  const today = formatBangkokDate(new Date());
  const offset = (date: string, days: number) => new Date(Date.parse(date + "T00:00:00Z") + days * 86400000).toISOString().slice(0,10);
  const [customRange, setCustomRange] = useState({ start: today, end: today });
  const firstDate = sales.reduce((first, sale) => {
    const date = new Date(sale.timestamp);
    if (!Number.isFinite(date.getTime())) return first;
    const day = formatBangkokDate(date);
    return day < first ? day : first;
  }, today);
  const [anchor, setAnchor] = useState(today);
  const weekStart = offset(anchor,-((new Date(anchor+"T00:00:00Z").getUTCDay()+6)%7));
  const monthStart = anchor.slice(0,7)+"-01";
  const monthEnd = offset(new Date(Date.UTC(Number(anchor.slice(0,4)),Number(anchor.slice(5,7)),1)).toISOString().slice(0,10),-1);
  const cap = (d:string) => d > today ? today : d;
  const end = period === "custom" ? customRange.end : period === "yesterday" ? offset(today,-1) : period === "7d" ? cap(offset(weekStart,6)) : period === "month" ? cap(monthEnd) : period === "today" ? cap(anchor) : today;
  const start = period === "custom" ? customRange.start : period === "all" ? firstDate : period === "month" ? monthStart : period === "7d" ? weekStart : end;
  const filteredSales = useMemo(() => sales.filter(sale => {
    const date = new Date(sale.timestamp);
    if (!Number.isFinite(date.getTime())) return false;
    const day = formatBangkokDate(date);
    return day >= start && day <= end;
  }), [sales,start,end]);

  const metrics = useMemo(() => {
    const completed = filteredSales.filter((sale) => sale.status !== "voided");
    const revenue = completed.reduce((accumulator, sale) => accumulator + (Number(sale.total) || 0), 0);
    const cupCount = completed.length;
    const orderCount = new Set(completed.map((sale) => sale.timestamp)).size;
    const aov = orderCount > 0 ? revenue / orderCount : 0;

    return { revenue, cupCount, orderCount, aov, completed, allFiltered: filteredSales };
  }, [filteredSales]);

  const rushHourData = useMemo(() => {
    const buckets = Array.from({length:12}, (_, i) => ({hour: String(i*2).padStart(2,"0")+":00", orders: new Set<string>()}));
    metrics.completed.forEach(sale => {
      const hour = getBangkokHour(new Date(sale.timestamp));
      if (Number.isFinite(hour)) buckets[Math.floor(hour/2)]?.orders.add(sale.timestamp);
    });
    return buckets.map(b => ({hour:b.hour,count:b.orders.size}));
  }, [metrics.completed]);

  const topItemsData = useMemo(() => {
    const counts: Record<string, number> = {};
    metrics.completed.forEach((sale) => {
      if (!sale.items) return;
      counts[sale.items] = (counts[sale.items] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((first, second) => second.count - first.count)
      .slice(0, 5);
  }, [metrics.completed]);

  return {
    sales,
    period,
    setPeriod,
    customRange, setCustomRange, start, end, today, anchor, setAnchor, weekStart, monthEnd,
    isLoading: isSalesInitialLoading,
    metrics,
    rushHourData,
    topItemsData,
    fastestItem: topItemsData[0],
    voidSale,
    fetchSales,
  };
}
