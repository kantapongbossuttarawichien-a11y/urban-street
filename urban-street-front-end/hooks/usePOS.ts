import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MenuItem, CartCup } from "@/types";
import { sheetyApi } from "@/lib/api";
import { STORAGE_KEYS } from "@/lib/constants";
import {
  createOfflineOrder,
  drainQueue,
  enqueueOrder,
  getQueueStorage,
  loadQueue,
  type SendSaleLine,
} from "@/lib/offlineQueue";
import { useDataCache } from "@/components/DataCacheProvider";
import { useNativeNavigation } from "@/components/NativeNavigationContext";
import { useMenuOrderSync } from "./useMenuOrderSync";

const sendSaleLine: SendSaleLine = (line, timestamp) => sheetyApi.addSale(line, timestamp);

export function usePOS() {
  const { activeTab } = useNativeNavigation();
  const {
    menus,
    dailyStats,
    isMenusInitialLoading,
    isDailyStatsInitialLoading,
    refreshMenus,
    refreshDailyStats,
    replaceMenus,
    invalidateSales,
  } = useDataCache();
  const [cart, setCart] = useState<CartCup[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const submitting = useRef(false);
  useEffect(() => { submitting.current = false; }, [cart]);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const { reorderMenus } = useMenuOrderSync();

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEYS.cart) || "[]");
      if (Array.isArray(saved) && saved.every(item => item && typeof item.name === "string" && typeof item.price === "number")) {
        setCart(saved);
      }
    } catch {
      // Keep the POS usable when storage is unavailable or corrupt.
    }
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (!cartReady) return;
    try {
      sessionStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
    } catch {
      // The in-memory cart remains usable when storage is unavailable.
    }
  }, [cart, cartReady]);

  const total = useMemo(
    () => cart.reduce((accumulator, item) => accumulator + item.price, 0),
    [cart],
  );

  const fetchMenus = useCallback(
    () => refreshMenus({ force: true }),
    [refreshMenus],
  );

  /** Sends every queued cup, then refreshes the totals if any reached the sheet. */
  const syncQueue = useCallback(async () => {
    const result = await drainQueue(getQueueStorage(true), sendSaleLine, (lines, timestamp) => sheetyApi.addSalesBatch(lines, timestamp));
    setPendingSyncCount(result.pendingOrders);

    if (result.sent > 0) {
      invalidateSales();
      void refreshDailyStats({ force: true });
    }
    return result;
  }, [invalidateSales, refreshDailyStats]);

  useEffect(() => {
    if (activeTab !== "pos") return;

    let isCurrent = true;

    const loadActiveScreen = async () => {
      void refreshMenus();
      void refreshDailyStats();
      if (!isCurrent) return;

      const pendingOrders = loadQueue(getQueueStorage()).length;
      setPendingSyncCount(pendingOrders);

      if (pendingOrders > 0) {
        void syncQueue();
      }
    };

    void loadActiveScreen().catch(console.error);
    const onOnline = () => { void syncQueue().catch(console.error); };
    window.addEventListener("online", onOnline);
    const retry = window.setInterval(() => {
      if (navigator.onLine && loadQueue(getQueueStorage()).length > 0) onOnline();
    }, 30_000);

    return () => {
      isCurrent = false;
      window.removeEventListener("online", onOnline);
      window.clearInterval(retry);
    };
  }, [activeTab, syncQueue, refreshDailyStats, refreshMenus]);

  const addToCart = useCallback((item: MenuItem) => {
    const size = item.details?.sizesEnabled ? item.details.sizes[0] : undefined;
    const cup: CartCup = {...item, basePrice:item.price, selectedSize:size?.label, selectedSweetness:item.details?.sweetnessEnabled ? item.details.sweetness : undefined, price:Math.round((item.price+(size?.extra ?? 0))*100)/100};
    setCart(currentCart => [...currentCart, cup]);
  }, []);

  const updateCup = useCallback((index: number, sizeLabel: string | undefined, sweetness: string | undefined) => {
    setCart(current => current.map((cup,i) => {
      if(i!==index) return cup;
      const size = cup.details?.sizesEnabled ? cup.details.sizes.find(s=>s.label===sizeLabel) : undefined;
      const basePrice = cup.basePrice ?? cup.price;
      return {...cup, basePrice, selectedSize:size?.label, selectedSweetness:cup.details?.sweetnessEnabled ? sweetness : undefined, price:Math.round((basePrice+(size?.extra ?? 0))*100)/100};
    }));
  }, []);

  const removeFromCart = useCallback((index: number) => {
    setCart((currentCart) => currentCart.filter((_, itemIndex) => itemIndex !== index));
  }, []);

  const handleDragEnd = (activeId: string | number, overId: string | number) => {
    if (activeId === overId) return;

    const reorderedMenus = reorderMenus(menus, activeId, overId);
    if (reorderedMenus !== menus) {
      replaceMenus(reorderedMenus);
    }
  };

  const saveOrder = () => {
    if (cart.length === 0 || submitting.current) return;
    submitting.current = true;
    try {
      const storage = getQueueStorage(true);
      enqueueOrder(storage, createOfflineOrder(cart));
      setPendingSyncCount(loadQueue(storage).length);
      setCart([]);
      void syncQueue().catch(console.error);
      return { queued: true };
    } catch (error) {
      submitting.current = false;
      console.error("Unable to queue sale", error);
      return { queued: false };
    }
  };

  return {
    menus,
    cart,
    total,
    dailyRevenue: dailyStats.total,
    isLoading: isMenusInitialLoading,
    isRevenueLoading: isDailyStatsInitialLoading,
    pendingSyncCount,
    addToCart,
    removeFromCart,
    updateCup,
    handleDragEnd,
    saveOrder,
    fetchMenus,
  };
}
