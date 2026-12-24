"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { AppNavigation, type AppTab } from "@/components/AppNavigation";
import { NativeNavigationContext } from "@/components/NativeNavigationContext";
import { STORAGE_KEYS } from "@/lib/constants";

const OrdersScreen = dynamic(() => import("@/app/orders/page"));
const SettingsScreen = dynamic(() => import("@/app/settings/page"));
const POSScreen = dynamic(() => import("@/app/page"));
const DashboardScreen = dynamic(() => import("@/app/dashboard/page"));
const MenuManagementScreen = dynamic(() => import("@/app/menu/page"));

export function NativeAppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const routeTab = tabFromPathname(pathname);
  const initialTab = routeTab ?? "pos";
  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [visitedTabs, setVisitedTabs] = useState<Set<AppTab>>(
    () => new Set([initialTab])
  );

  useEffect(() => {
    if (!routeTab) return;

    setActiveTab(routeTab);
    setVisitedTabs((currentTabs) => new Set([...currentTabs, routeTab]));
  }, [routeTab]);

  useEffect(() => {
    if (initialTab !== "pos") return;

    const savedTab = window.sessionStorage.getItem(STORAGE_KEYS.activeTab);
    if (savedTab !== "orders" && savedTab !== "pos" && savedTab !== "dashboard" && savedTab !== "menu" && savedTab !== "settings") {
      return;
    }

    setActiveTab(savedTab);
    setVisitedTabs((currentTabs) => new Set([...currentTabs, savedTab]));
  }, [initialTab]);

  useEffect(() => {
    window.sessionStorage.setItem(STORAGE_KEYS.activeTab, activeTab);
  }, [activeTab]);

  const selectTab = useCallback((tab: AppTab) => {
    setActiveTab(tab);
    setVisitedTabs((currentTabs) => {
      if (currentTabs.has(tab)) return currentTabs;
      return new Set([...currentTabs, tab]);
    });
  }, []);

  const navigation = useMemo(
    () => ({ activeTab, selectTab }),
    [activeTab, selectTab],
  );

  if (!routeTab) return <>{children}</>;

  return (
    <NativeNavigationContext.Provider value={navigation}>
      <div className="native-app-shell">
        {visitedTabs.has("pos") && (
          <ScreenPanel tab="pos" activeTab={activeTab}>
            {routeTab === "pos" ? children : <POSScreen />}
          </ScreenPanel>
        )}
        {visitedTabs.has("orders") && <ScreenPanel tab="orders" activeTab={activeTab}>{routeTab === "orders" ? children : <OrdersScreen />}</ScreenPanel>}
        {visitedTabs.has("dashboard") && (
          <ScreenPanel tab="dashboard" activeTab={activeTab}>
            {routeTab === "dashboard" ? children : <DashboardScreen />}
          </ScreenPanel>
        )}
        {visitedTabs.has("menu") && (
          <ScreenPanel tab="menu" activeTab={activeTab}>
            {routeTab === "menu" ? children : <MenuManagementScreen />}
          </ScreenPanel>
        )}

        {visitedTabs.has("settings") && (
          <ScreenPanel tab="settings" activeTab={activeTab}>
            {routeTab === "settings" ? children : <SettingsScreen />}
          </ScreenPanel>
        )}
        <AppNavigation activeTab={activeTab} onTabChange={selectTab} />
      </div>
    </NativeNavigationContext.Provider>
  );
}

function tabFromPathname(pathname: string): AppTab | null {
  if (pathname === "/") return "pos";
  if (pathname === "/orders") return "orders";
  if (pathname === "/dashboard") return "dashboard";
  if (pathname === "/menu") return "menu";
  if (pathname === "/settings") return "settings";
  return null;
}

function ScreenPanel({
  tab,
  activeTab,
  children,
}: {
  tab: AppTab;
  activeTab: AppTab;
  children: ReactNode;
}) {
  const isActive = activeTab === tab;

  return (
    <div
      aria-hidden={!isActive}
      hidden={!isActive}
    >
      {children}
    </div>
  );
}
