'use client';
import { useLanguage } from "@/components/LanguageProvider";

import { Coffee, ClipboardList, BarChart3, List, Settings } from 'lucide-react';

export type AppTab = 'pos' | 'orders' | 'dashboard' | 'menu' | 'settings';

const tabs = [
  { id: 'pos', label: 'ขาย', icon: Coffee },
  { id: 'orders', label: 'ออเดอร์', icon: ClipboardList },
  { id: 'dashboard', label: 'รายงาน', icon: BarChart3 },
  { id: 'menu', label: 'เมนู', icon: List },
  { id: 'settings', label: 'ตั้งค่า', icon: Settings },
] satisfies { id: AppTab; label: string; icon: typeof Coffee }[];

interface AppNavigationProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

export function AppNavigation({ activeTab, onTabChange }: AppNavigationProps) {
  const { t } = useLanguage();
  return (
    <nav className="app-navigation" aria-label={t("เมนูหลัก")}>
      <div className="app-navigation-brand" aria-hidden="true"><span className="app-navigation-mark">ร</span><span className="app-navigation-name">รินหลิวชา <small>POS SYSTEM</small></span></div>
      {tabs.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          id={`${id}-tab`}
          type="button"
          aria-pressed={activeTab === id}
          className="app-tab"
          onClick={() => onTabChange(id)}
        >
          <span className="app-tab-icon"><Icon size={19} strokeWidth={activeTab === id ? 2 : 1.7} /></span>
          <span>{t(label)}</span>
        </button>
      ))}
    </nav>
  );
}
