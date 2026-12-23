import { useCallback, useEffect, useMemo, useState } from "react";
import { sheetyApi } from "@/lib/api";
import { formatBangkokDate, getBangkokHour } from "@/lib/date";
import { useSalesCache } from "@/components/DataCacheProvider";
import { useNativeNavigation } from "@/components/NativeNavigationContext";

export type TimePeriod = "today" | "yesterday" | "7d" | "month";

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

  const filteredSales = useMemo(() => {
    const now = new Date();
    const todayStr = formatBangkokDate(now);

    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = formatBangkokDate(yesterday);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    const sevenDaysAgoStr = formatBangkokDate(sevenDaysAgo);

    const [currentYear, currentMonthStr] = todayStr.split("-");
    const currentMonth = Number(currentMonthStr);

    return sales.filter((sale) => {
      if (!sale.timestamp) return false;
      const saleDateObj = new Date(sale.timestamp);
      if (isNaN(saleDateObj.getTime())) return false;

      const saleDateBangkokStr = formatBangkokDate(saleDateObj);

      switch (period) {
        case "today":
          return saleDateBangkokStr === todayStr;
        case "yesterday":
          return saleDateBangkokStr === yesterdayStr;
        case "7d":
          return saleDateBangkokStr >= sevenDaysAgoStr && saleDateBangkokStr <= todayStr;
        case "month": {
          const [saleYear, saleMonthStr] = saleDateBangkokStr.split("-");
          return Number(saleMonthStr) === currentMonth && saleYear === currentYear;
        }
      }
    });
  }, [period, sales]);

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
    isLoading: isSalesInitialLoading,
    metrics,
    rushHourData,
    topItemsData,
    fastestItem: topItemsData[0],
    voidSale,
    fetchSales,
  };
}
