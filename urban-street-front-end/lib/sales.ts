import type { SaleRowMatch, SalesRecord } from "@/types";

/**
 * Turns rows from the sales sheet into SalesRecords, newest first.
 *
 * The sheet has no id column. Each sale is keyed by its saleId; rows saved
 * before saleIds existed are keyed by their sheet row ("row-<n>").
 */
export function normalizeSales(rows: Record<string, unknown>[]): SalesRecord[] {
  return rows
    .map((row) => {
      const saleId = row.saleId ? String(row.saleId) : undefined;
      const rowNumber = Number(row._rowNumber) || undefined;
      return {
        id: saleId ?? `row-${rowNumber}`,
        timestamp: String(row.timestamp ?? ""),
        items: String(row.items ?? ""),
        total: Number(row.total) || 0,
        status: row.status === "voided" ? "voided" : "completed",
        saleId,
        rowNumber,
      } satisfies SalesRecord;
    })
    .sort((a, b) => saleTime(b) - saleTime(a) || (b.rowNumber ?? 0) - (a.rowNumber ?? 0));
}

function saleTime(sale: SalesRecord): number {
  const time = Date.parse(sale.timestamp);
  return Number.isNaN(time) ? 0 : time;
}

/**
 * Checks a `where` the proxy received: the match when well formed, undefined
 * when absent, null when malformed.
 */
export function readSaleRowMatch(value: unknown): SaleRowMatch | undefined | null {
  if (value === undefined) return undefined;
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const where = value as Record<string, unknown>;
  const keys = Object.keys(where).sort().join(",");
  if (keys === "saleId" && typeof where.saleId === "string" && where.saleId.length > 0 && where.saleId.length <= 100) {
    return { saleId: where.saleId };
  }
  if (
    keys === "items,row,timestamp"
    && typeof where.row === "number" && Number.isInteger(where.row) && where.row >= 2
    && typeof where.timestamp === "string" && typeof where.items === "string"
  ) {
    return { row: where.row, timestamp: where.timestamp, items: where.items };
  }
  return null;
}

/** What GAS needs to find this sale's row, or null when the sale cannot be located. */
export function saleRowMatch(sale: SalesRecord): SaleRowMatch | null {
  if (sale.saleId) return { saleId: sale.saleId };
  if (sale.rowNumber) return { row: sale.rowNumber, timestamp: sale.timestamp, items: sale.items };
  return null;
}
