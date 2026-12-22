import { MenuItem, DailyStats, SalesRecord, GASResponse, PendingSaleLine, SaleRowMatch } from "@/types";
import { normalizeSales, saleRowMatch } from "@/lib/sales";

function parseMenuDetails(raw: unknown): MenuItem["details"] {
  try {
    const d = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (!d || typeof d.description !== "string" || !Array.isArray(d.sizes) || !Array.isArray(d.tags) || !d.sizes.every((s: {label?:unknown;extra?:unknown}) => s && typeof s.label === "string" && typeof s.extra === "number") || !d.tags.every((t:unknown)=>typeof t==="string")) return undefined;
    return d;
  } catch { return undefined; }
}
type SheetName = "menu" | "sales";

interface ProxyMutation {
  action: "add" | "update" | "delete" | "addBatch";
  sheet: SheetName;
  id?: number | string;
  /** Finds a sales row by saleId, or by row number checked against time and item. */
  where?: SaleRowMatch;
  payload?: Record<string, unknown>;
}

/**
 * Service for interacting with the Google Apps Script backend.
 * All calls go through /api/proxy, which holds the GAS URL and token server-side.
 */
export const sheetyApi = {
  async _readProxyResponse<T>(response: Response): Promise<T> {
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.details || errorData.error || response.statusText);
    }
    return (await response.json()) as T;
  },

  /** Reads a whole sheet. */
  async _get<T>(sheet: SheetName, todayOnly = false): Promise<GASResponse<T>> {
    const response = await fetch(`/api/proxy?sheet=${sheet}${todayOnly ? "&scope=today" : ""}`, { cache: "no-store" });
    return this._readProxyResponse<GASResponse<T>>(response);
  },

  /** Runs add / update / delete on a sheet. Throws when the proxy or GAS reports an error. */
  async _post(body: ProxyMutation): Promise<unknown> {
    const response = await fetch("/api/proxy", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return this._readProxyResponse<unknown>(response);
  },

  /**
   * Fetches all menu items and sorts them by orderIndex.
   */
  async getMenus(): Promise<MenuItem[]> {
    try {
      const data = await this._get<MenuItem>("menu");

      const menuList = data?.menu;
      if (!Array.isArray(menuList)) throw new Error("Invalid menu response");

      return (menuList as unknown as Record<string, unknown>[]).map((item, index) => {
        const rawId = item.id !== undefined && item.id !== "" ? item.id : (item.row || item.rowIndex || index + 1);
        const safeId = String(rawId);

        const parsedOrderIdx = Number(item.orderIndex);
        const orderIdx = item.orderIndex !== undefined && item.orderIndex !== "" && !isNaN(parsedOrderIdx)
          ? parsedOrderIdx
          : (index + 1);

        return {
          id: safeId,
          details: parseMenuDetails(item.details),
          name: String(item.name || "Untitled"),
          price: Math.max(0, Number(item.price) || 0),
          color: String(item.color || "bg-stone-100"),
          isActive: item.isActive === undefined ? true : (
            typeof item.isActive === 'boolean' ? item.isActive : String(item.isActive).toUpperCase() === "TRUE"
          ),
          orderIndex: orderIdx,
        } as MenuItem;
      }).sort((a: MenuItem, b: MenuItem) => {
        if (a.orderIndex !== b.orderIndex) {
          return (a.orderIndex || 0) - (b.orderIndex || 0);
        }
        return String(a.id).localeCompare(String(b.id));
      });
    } catch (error) {
      console.error("sheetyApi.getMenus error:", error);
      throw error;
    }
  },

  /**
   * Writes one cup to the sales sheet (one row per cup) with the time it was sold.
   * saleId lets GAS skip a cup it already saved when this call is retried.
   */
  async addSale(line: PendingSaleLine, timestamp: string): Promise<void> {
    await this._post({
      action: "add",
      sheet: "sales",
      payload: {
        timestamp,
        items: line.name,
        total: line.price,
        status: "completed",
        saleId: line.saleId,
      },
    });
  },

  async addSalesBatch(lines: PendingSaleLine[], timestamp: string): Promise<void> {
    if (lines.length === 1) return this.addSale(lines[0], timestamp);
    try {
      const result = await this._post({ action: "addBatch", sheet: "sales", payload: { rows: lines.map(line => ({ timestamp, items: line.name, total: line.price, status: "completed", saleId: line.saleId })) } });
      if (!result || typeof result !== "object" || !("success" in result) || result.success !== true) throw new Error("Invalid batch acknowledgement");
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes("Unknown action")) throw error;
      for (const line of lines) await this.addSale(line, timestamp);
    }
  },

  /**
   * Fetches daily sales statistics.
   */
  async getDailyStats(): Promise<DailyStats> {
    try {
      const data = await this._get<SalesRecord>("sales", true);
      if (!Array.isArray(data?.sales)) throw new Error("Invalid sales response");

      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
      const todaySales = data.sales.filter((s: SalesRecord) => {
        if (!s.timestamp) return false;
        const saleDate = new Date(s.timestamp).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
        return saleDate === today && s.status !== "voided";
      });

      return {
        total: todaySales.reduce((acc: number, s: SalesRecord) => acc + (Number(s.total) || 0), 0),
        count: todaySales.length
      };
    } catch (error) {
      console.error("sheetyApi.getDailyStats error:", error);
      throw error;
    }
  },

  /**
   * Fetches today's sales transactions.
   */
  async getTodaySales(): Promise<SalesRecord[]> {
    try {
      const data = await this._get<SalesRecord>("sales");
      if (!data?.sales) return [];

      const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
      return normalizeSales(data.sales as unknown as Record<string, unknown>[])
        .filter((s: SalesRecord) => {
          if (!s.timestamp) return false;
          const saleDate = new Date(s.timestamp).toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
          return saleDate === today;
        });
    } catch (error) {
      console.error("sheetyApi.getTodaySales error:", error);
      return [];
    }
  },

  /**
   * Fetches all sales records.
   */
  async getAllSales(): Promise<SalesRecord[]> {
    try {
      const data = await this._get<SalesRecord>("sales");
      if (!Array.isArray(data?.sales)) throw new Error("Invalid sales response");

      return normalizeSales(data.sales as unknown as Record<string, unknown>[]);
    } catch (error) {
      console.error("sheetyApi.getAllSales error:", error);
      throw error;
    }
  },

  /**
   * Marks a sale as voided.
   */
  async voidOrder(sale: SalesRecord): Promise<unknown> {
    try {
      const where = saleRowMatch(sale);
      if (!where) throw new Error("This sale cannot be located in the sheet");

      const payload: ProxyMutation = {
        action: "update",
        sheet: "sales",
        where,
        payload: { status: "voided" }
      };

      return await this._post(payload);
    } catch (error) {
      console.error("sheetyApi.voidOrder error:", error);
      throw error;
    }
  },

  /**
   * Adds a new menu item.
   */
  async addMenuItem(item: Partial<MenuItem>): Promise<unknown> {
    try {
      const newItem = {
        ...item,
        ...(item.details ? {details: JSON.stringify(item.details)} : {}),
        id: item.id || Math.floor(Date.now() / 1000)
      };

      const payload: ProxyMutation = {
        action: "add",
        sheet: "menu",
        payload: newItem
      };

      return await this._post(payload);
    } catch (error) {
      console.error("sheetyApi.addMenuItem error:", error);
      throw error;
    }
  },

  /**
   * Sanitizes an updates payload for GAS compatibility.
   * Google Sheets stores booleans as "TRUE"/"FALSE" strings.
   */
  _sanitizeForGAS(updates: Record<string, unknown>): Record<string, unknown> {
    const sanitized: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(updates)) {
      if (typeof value === "boolean") {
        sanitized[key] = value ? "TRUE" : "FALSE";
      } else {
        sanitized[key] = value;
      }
    }
    return sanitized;
  },

  /**
   * Updates an existing menu item.
   */
  async updateMenuItem(id: number | string, updates: Partial<MenuItem>): Promise<unknown> {
    try {
      const sanitizedUpdates = this._sanitizeForGAS({...updates, ...(updates.details ? {details: JSON.stringify(updates.details)} : {})});
      const payload: ProxyMutation = {
        action: "update",
        sheet: "menu",
        id: id,
        payload: sanitizedUpdates
      };

      return await this._post(payload);
    } catch (error) {
      console.error("sheetyApi.updateMenuItem error:", error);
      throw error;
    }
  },

  /**
   * Hard deletes a menu item by removing the row from Google Sheets.
   */
  async deleteMenuItem(id: number | string): Promise<unknown> {
    try {
      const payload: ProxyMutation = {
        action: "delete",
        sheet: "menu",
        id: id,
      };

      return await this._post(payload);
    } catch (error) {
      console.error("sheetyApi.deleteMenuItem error:", error);
      throw error;
    }
  }
};
