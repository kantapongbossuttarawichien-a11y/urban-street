export interface MenuDetails {
  description: string;
  image?: string;
  sizesEnabled: boolean;
  sizes: {label:string; extra:number}[];
  sweetnessEnabled: boolean;
  sweetness: string;
  tags: string[];
}
export interface MenuItem {
  details?: MenuDetails;
  id: number | string;
  name: string;
  price: number;
  category?: string;
  color?: string;
  isActive: boolean;
  orderIndex: number;
}

export interface SalesRecord {
  /** Unique key in the app: the saleId, or "row-<n>" for rows saved before saleIds existed. */
  id: number | string;
  timestamp: string;
  items: string;
  total: number;
  status: "completed" | "voided";
  /** Set on cups the app saved; GAS finds the row to void by it. */
  saleId?: string;
  /** Sheet row the sale was read from (GAS _rowNumber). */
  rowNumber?: number;
}

/** How GAS finds the sales row to void: by saleId, or by row number checked against time and item. */
export type SaleRowMatch =
  | { saleId: string }
  | { row: number; timestamp: string; items: string };

export type Transaction = SalesRecord;
export type Order = SalesRecord;

export interface OrderItem {
  id: string;
  orderId: string;
  menuId: string | number;
  qty: number;
  price: number;
}

export interface DailyStats {
  total: number;
  count: number;
}

export interface GASResponse<T> {
  menu?: T[];
  sales?: T[];
  data?: T[];
  error?: string;
  details?: string;
}

/** One cup waiting to be written to the sales sheet. */
export interface PendingSaleLine {
  /** Random id GAS uses to ignore a cup it already saved. */
  saleId: string;
  name: string;
  price: number;
}

/** An order in the offline queue: the cups not yet confirmed, with the time they were sold. */
export interface OfflineOrder {
  timestamp: string;
  lines: PendingSaleLine[];
}


export interface CartCup extends MenuItem {
  basePrice?: number;
  selectedSize?: string;
  selectedSweetness?: string;
}
