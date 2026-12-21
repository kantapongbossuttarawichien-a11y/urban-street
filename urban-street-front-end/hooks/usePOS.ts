import { useCallback, useEffect, useMemo, useState } from "react";
import { MenuItem } from "@/types";
import { sheetyApi } from "@/lib/api";
import {
  createOfflineOrder,
  drainQueue,
  enqueueOrder,
  getQueueStorage,
  isOrderSent,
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
    replaceDailyStats,
    invalidateSales,
  } = useDataCache();
  const [cart, setCart] = useState<MenuItem[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const { reorderMenus } = useMenuOrderSync();

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("urban-cart") || "[]");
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
      sessionStorage.setItem("urban-cart", JSON.stringify(cart));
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
    const result = await drainQueue(getQueueStorage(), sendSaleLine);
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
      await Promise.all([refreshMenus(), refreshDailyStats()]);
      if (!isCurrent) return;

      const pendingOrders = loadQueue(getQueueStorage()).length;
      setPendingSyncCount(pendingOrders);

      if (pendingOrders > 0) {
        void syncQueue();
      }
    };

    void loadActiveScreen();

    return () => {
      isCurrent = false;
    };
  }, [activeTab, syncQueue, refreshDailyStats, refreshMenus]);

  const addToCart = (item: MenuItem) => {
    setCart((currentCart) => [...currentCart, item]);
  };

  const removeFromCart = (index: number) => {
    setCart((currentCart) => currentCart.filter((_, itemIndex) => itemIndex !== index));
  };

  const handleDragEnd = (activeId: string | number, overId: string | number) => {
    if (activeId === overId) return;

    const reorderedMenus = reorderMenus(menus, activeId, overId);
    if (reorderedMenus !== menus) {
      replaceMenus(reorderedMenus);
    }
  };

  const saveOrder = async () => {
    if (cart.length === 0) return;

    setIsSaving(true);
    const orderTotal = total;
    const cupCount = cart.length;
    const storage = getQueueStorage();

    // Queue the order before sending it, stamped with the time of sale: if the
    // network drops or the page closes part-way, only the unsent cups are retried.
    const order = createOfflineOrder(cart);
    enqueueOrder(storage, order);
    setCart([]);

    try {
      await syncQueue();
    } finally {
      setIsSaving(false);
    }

    if (isOrderSent(storage, order)) {
      replaceDailyStats({
        total: dailyStats.total + orderTotal,
        count: dailyStats.count + cupCount,
      });
      return { success: true, total: orderTotal };
    }

    return { success: false, offline: true };
  };

  return {
    menus,
    cart,
    total,
    dailyRevenue: dailyStats.total,
    isLoading: isMenusInitialLoading || isDailyStatsInitialLoading,
    isSaving,
    pendingSyncCount,
    addToCart,
    removeFromCart,
    handleDragEnd,
    saveOrder,
    fetchMenus,
  };
}
