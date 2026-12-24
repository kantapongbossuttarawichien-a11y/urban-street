import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MenuItem, CartCup } from "@/types";
import { STORAGE_KEYS } from "@/lib/constants";
import {
  createOfflineOrder,
  enqueueOrder,
  getQueueStorage,
} from "@/lib/offlineQueue";
import { useDataCache } from "@/components/DataCacheProvider";
import { useNativeNavigation } from "@/components/NativeNavigationContext";
import { useMenuOrderSync } from "./useMenuOrderSync";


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
    pendingSyncCount,
    syncSales,
  } = useDataCache();
  const [cart, setCart] = useState<CartCup[]>([]);
  const [cartReady, setCartReady] = useState(false);
  const submitting = useRef(false);
  useEffect(() => { submitting.current = false; }, [cart]);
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

  useEffect(() => {
    if (activeTab !== "pos") return;
    void refreshMenus();
    void refreshDailyStats();
  }, [activeTab, refreshMenus, refreshDailyStats]);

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
      setCart([]);
      void syncSales();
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
    isRevenueLoading: isDailyStatsInitialLoading && dailyStats.count === 0,
    pendingSyncCount,
    addToCart,
    removeFromCart,
    updateCup,
    handleDragEnd,
    saveOrder,
    clearCart: () => setCart([]),
    fetchMenus,
  };
}
