"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { sheetyApi } from "@/lib/api";
import type { DailyStats, MenuItem, SalesRecord } from "@/types";

const CACHE_TTL_MS = 60_000;

type RefreshOptions = {
  force?: boolean;
};

interface CachedResource<T> {
  data: T;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  refresh: (options?: RefreshOptions) => Promise<T>;
  replace: (data: T) => void;
  invalidate: () => void;
}

interface DataCacheContextValue {
  menus: MenuItem[];
  sales: SalesRecord[];
  dailyStats: DailyStats;
  isMenusInitialLoading: boolean;
  isSalesInitialLoading: boolean;
  isDailyStatsInitialLoading: boolean;
  isMenusRefreshing: boolean;
  isSalesRefreshing: boolean;
  isDailyStatsRefreshing: boolean;
  refreshMenus: (options?: RefreshOptions) => Promise<MenuItem[]>;
  refreshSales: (options?: RefreshOptions) => Promise<SalesRecord[]>;
  refreshDailyStats: (options?: RefreshOptions) => Promise<DailyStats>;
  replaceMenus: (menus: MenuItem[]) => void;
  invalidateSales: () => void;
  invalidateDailyStats: () => void;
}

const DataCacheContext = createContext<DataCacheContextValue | null>(null);

function useCachedResource<T>(loader: () => Promise<T>, initialData: T): CachedResource<T> {
  const [data, setData] = useState<T>(initialData);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const dataRef = useRef(data);
  const updatedAtRef = useRef<number | null>(null);
  const hasLoadedRef = useRef(false);
  const requestRef = useRef<Promise<T> | null>(null);
  const loaderRef = useRef(loader);
  const revisionRef = useRef(0);

  loaderRef.current = loader;

  const refresh = useCallback(async (options: RefreshOptions = {}): Promise<T> => {
    const isFresh = updatedAtRef.current !== null
      && Date.now() - updatedAtRef.current < CACHE_TTL_MS;

    if (!options.force && isFresh) {
      return dataRef.current;
    }

    if (requestRef.current) {
      const pending = requestRef.current;
      if (!options.force) return pending;
      await pending.catch(() => undefined);
      return refresh({ force: true });
    }

    const isFirstLoad = !hasLoadedRef.current;
    if (isFirstLoad) {
      setIsInitialLoading(true);
    } else {
      setIsRefreshing(true);
    }

    const revision = revisionRef.current;
    const request = loaderRef.current();
    requestRef.current = request;

    try {
      const nextData = await request;
      if (revision !== revisionRef.current) return dataRef.current;
      const updatedAt = Date.now();
      dataRef.current = nextData;
      updatedAtRef.current = updatedAt;
      hasLoadedRef.current = true;
      setData(nextData);
      return nextData;
    } catch (error) {
      console.error("Data refresh failed", error);
      return dataRef.current;
    } finally {
      if (requestRef.current === request) {
        requestRef.current = null;
      }
      setIsInitialLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  const replace = useCallback((nextData: T) => {
    revisionRef.current++;
    dataRef.current = nextData;
    updatedAtRef.current = Date.now();
    hasLoadedRef.current = true;
    setData(nextData);
    setIsInitialLoading(false);
    setIsRefreshing(false);
  }, []);

  const invalidate = useCallback(() => {
    revisionRef.current++;
    updatedAtRef.current = null;
  }, []);

  return { data, isInitialLoading, isRefreshing, refresh, replace, invalidate };
}

export function DataCacheProvider({ children }: { children: ReactNode }) {
  const menusCache = useCachedResource(() => sheetyApi.getMenus(), [] as MenuItem[]);
  const salesCache = useCachedResource(() => sheetyApi.getAllSales(), [] as SalesRecord[]);
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const summarize = useCallback((sales: SalesRecord[]): DailyStats => {
    const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Bangkok", year: "numeric", month: "2-digit", day: "2-digit" });
    const day = formatter.format(new Date());
    return sales.reduce((stats, sale) => {
      const date = new Date(sale.timestamp);
      if (sale.status !== "voided" && !isNaN(date.getTime()) && formatter.format(date) === day) {
        stats.total += Number(sale.total) || 0;
        stats.count++;
      }
      return stats;
    }, { total: 0, count: 0 });
  }, []);
  const dailyStats = useMemo(() => summarize(salesCache.data), [salesCache.data, summarize, today]);
  const refreshDailyStats = useCallback(async (options?: RefreshOptions) =>
    summarize(await salesCache.refresh(options)), [salesCache.refresh, summarize]);

  const value = useMemo<DataCacheContextValue>(() => ({
    menus: menusCache.data,
    sales: salesCache.data,
    dailyStats: dailyStats,
    isMenusInitialLoading: menusCache.isInitialLoading,
    isSalesInitialLoading: salesCache.isInitialLoading,
    isDailyStatsInitialLoading: salesCache.isInitialLoading,
    isMenusRefreshing: menusCache.isRefreshing,
    isSalesRefreshing: salesCache.isRefreshing,
    isDailyStatsRefreshing: salesCache.isRefreshing,
    refreshMenus: menusCache.refresh,
    refreshSales: salesCache.refresh,
    refreshDailyStats: refreshDailyStats,
    replaceMenus: menusCache.replace,
    invalidateSales: salesCache.invalidate,
    invalidateDailyStats: salesCache.invalidate,
  }), [
    dailyStats,
    salesCache.isInitialLoading,
    salesCache.isRefreshing,
    refreshDailyStats,
    salesCache.invalidate,
    menusCache.data,
    menusCache.isInitialLoading,
    menusCache.isRefreshing,
    menusCache.refresh,
    menusCache.replace,
    salesCache.data,
    salesCache.isInitialLoading,
    salesCache.isRefreshing,
    salesCache.refresh,
    salesCache.invalidate,
  ]);

  return <DataCacheContext.Provider value={value}>{children}</DataCacheContext.Provider>;
}

export function useDataCache() {
  const dataCache = useContext(DataCacheContext);

  if (!dataCache) {
    throw new Error("useDataCache must be used inside DataCacheProvider");
  }

  return dataCache;
}
