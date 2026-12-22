export const STORAGE_KEYS = {
  cart: "urban-cart",
  activeTab: "urban-active-tab",
  language: "urban-language",
  installDismissed: "urban-install-dismissed",
  offlineOrders: "offline_orders",
} as const;

export const SWEETNESS_LEVELS = ["ไม่หวาน", "หวานน้อย", "หวานปกติ"] as const;

export const MENU_TAGS = ["เมนูแนะนำ", "ขายดี", "เมนูใหม่", "เมนูพิเศษ"] as const;

export const MENU_COLOR_OPTIONS = [
  { name: "Cream", value: "bg-[#F8F5F2]" },
  { name: "Matcha", value: "bg-[#E7F0DC]" },
  { name: "Thai Tea", value: "bg-[#FFEDD5]" },
  { name: "Latte", value: "bg-[#F5E6D3]" },
  { name: "Cocoa", value: "bg-[#A68A7D] text-white" },
  { name: "Espresso", value: "bg-[#2D2424] text-white" },
  { name: "Berry", value: "bg-[#FDE2E4]" },
  { name: "Lemon", value: "bg-[#FEF9C3]" },
  { name: "Mint", value: "bg-[#D1FAE5]" },
  { name: "Sky", value: "bg-[#E0F2FE]" },
  { name: "Lavender", value: "bg-[#EDE9FE]" },
  { name: "Honey", value: "bg-[#FEF3C7]" },
  { name: "Rose", value: "bg-[#FFE4E6]" },
  { name: "Charcoal", value: "bg-[#4B5563] text-white" },
  { name: "Midnight", value: "bg-[#111827] text-white" },
] as const;
