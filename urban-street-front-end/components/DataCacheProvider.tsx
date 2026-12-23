"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useSession } from "next-auth/react";
import { drainQueue, getQueueStorage, loadQueue } from "@/lib/offlineQueue";
import { formatBangkokDate } from "@/lib/date";
import type { OfflineOrder } from "@/types";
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
  pendingSyncCount: number;
  syncingSales: boolean;
  syncSales: () => Promise<void>;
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

type MenuCache = Pick<DataCacheContextValue, "menus" | "isMenusInitialLoading" | "isMenusRefreshing" | "refreshMenus" | "replaceMenus">;
type SalesCache = Omit<DataCacheContextValue, keyof MenuCache>;
const MenuContext = createContext<MenuCache | null>(null);
const SalesContext = createContext<SalesCache | null>(null);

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
  const dailyCache = useCachedResource(() => sheetyApi.getDailyStats(), { total: 0, count: 0, saleIds: [] as string[] });
  const { status } = useSession();
  const [localOrders, setLocalOrders] = useState<OfflineOrder[]>([]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [syncingSales, setSyncingSales] = useState(false);
  const running = useRef(false);
  const requested = useRef(false);
  const readQueue = useCallback(() => {
    const queue = loadQueue(getQueueStorage());
    setPendingSyncCount(queue.length);
    setLocalOrders(old => { const ids = new Set(old.flatMap(o => o.lines.map(l => l.saleId))); return [...old, ...queue.map(o => ({...o, lines:o.lines.filter(l => !ids.has(l.saleId))})).filter(o => o.lines.length)]; });
    return queue;
  }, []);
  const invalidateSales = useCallback(() => { salesCache.invalidate(); dailyCache.invalidate(); }, [salesCache.invalidate, dailyCache.invalidate]);
  const syncSales = useCallback(async () => {
    if (status !== "authenticated") return;
    readQueue();
    if (running.current) { requested.current = true; return; }
    running.current = true; setSyncingSales(true);
    try {
      do {
        requested.current = false;
        const queue = readQueue();
        if (queue.length && navigator.onLine) {
          const result = await drainQueue(getQueueStorage(true), (line, time) => sheetyApi.addSale(line,time), (lines,time) => sheetyApi.addSalesBatch(lines,time));
          readQueue();
          if (result.sent) { invalidateSales(); await Promise.all([dailyCache.refresh({force:true}), salesCache.refresh({force:true})]); }
        }
      } while (requested.current);
    } catch (error) { console.error("Sale sync failed",error); }
    finally { running.current = false; setSyncingSales(false); }
  }, [status, readQueue, invalidateSales, dailyCache.refresh, salesCache.refresh]);
  useEffect(() => {
    if (status !== "authenticated") return;
    const run = () => { void syncSales(); };
    run(); window.addEventListener("online",run); window.addEventListener("sale-queued",run); window.addEventListener("storage",run);
    const timer = window.setInterval(run,30000);
    return () => { window.removeEventListener("online",run); window.removeEventListener("sale-queued",run); window.removeEventListener("storage",run); window.clearInterval(timer); };
  }, [status,syncSales]);
  const confirmedIds = new Set(dailyCache.data.saleIds);
  const localToday = localOrders.filter(o => formatBangkokDate(new Date(o.timestamp)) === formatBangkokDate(new Date())).flatMap(o => o.lines).filter(l => !confirmedIds.has(l.saleId));
  const optimisticTotal = localToday.reduce((sum,l) => sum+l.price,0);
  const optimisticCount = localToday.length;
  const menuValue = useMemo<MenuCache>(() => ({
    menus: menusCache.data, isMenusInitialLoading: menusCache.isInitialLoading, isMenusRefreshing: menusCache.isRefreshing, refreshMenus: menusCache.refresh, replaceMenus: menusCache.replace,
  }), [menusCache.data, menusCache.isInitialLoading, menusCache.isRefreshing, menusCache.refresh, menusCache.replace]);
  const salesValue = useMemo<SalesCache>(() => ({
    sales: salesCache.data,
    dailyStats: { total: dailyCache.data.total + optimisticTotal, count: dailyCache.data.count + optimisticCount },
    pendingSyncCount, syncingSales, syncSales,
    isSalesInitialLoading: salesCache.isInitialLoading,
    isDailyStatsInitialLoading: dailyCache.isInitialLoading,
    isSalesRefreshing: salesCache.isRefreshing,
    isDailyStatsRefreshing: dailyCache.isRefreshing,
    refreshSales: salesCache.refresh,
    refreshDailyStats: dailyCache.refresh,
    invalidateSales,
    invalidateDailyStats: invalidateSales,
  }), [
    dailyCache.data,
    optimisticTotal, optimisticCount, pendingSyncCount, syncingSales, syncSales,
    dailyCache.isInitialLoading,
    dailyCache.isRefreshing,
    dailyCache.refresh,
    invalidateSales,
    salesCache.data,
    salesCache.isInitialLoading,
    salesCache.isRefreshing,
    salesCache.refresh,
  ]);

  return <MenuContext.Provider value={menuValue}><SalesContext.Provider value={salesValue}>{children}</SalesContext.Provider></MenuContext.Provider>;
}

export function useMenuCache() {
  const value = useContext(MenuContext);
  if (!value) throw new Error("Missing menu cache provider");
  return value;
}
export function useSalesCache() {
  const value = useContext(SalesContext);
  if (!value) throw new Error("Missing sales cache provider");
  return value;
}
export function useDataCache() {
  return { ...useMenuCache(), ...useSalesCache() };
}
