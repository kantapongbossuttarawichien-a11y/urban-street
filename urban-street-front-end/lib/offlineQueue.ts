import type { OfflineOrder, PendingSaleLine } from "@/types";

/**
 * Outbox for sales. Every order is stored here before it is sent, and each cup
 * leaves the queue only after the backend confirmed it, so:
 * - a cup keeps the time it was sold, however late it is sent;
 * - a failure part-way through an order re-sends only the cups not yet saved;
 * - each cup carries a saleId that GAS uses to ignore a cup it already has.
 */

export const OFFLINE_QUEUE_KEY = "offline_orders";

export interface QueueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export type SendSaleBatch = (lines: PendingSaleLine[], timestamp: string) => Promise<void>;
export type SendSaleLine = (line: PendingSaleLine, timestamp: string) => Promise<void>;

export interface DrainResult {
  /** Cups confirmed by the backend during this run. */
  sent: number;
  /** Orders that still have cups waiting. */
  pendingOrders: number;
}

export function newSaleId(): string {
  const bytes = new Uint8Array(16);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function createOfflineOrder(
  items: { name: string; price: number }[],
  now: Date = new Date(),
  makeId: () => string = newSaleId,
): OfflineOrder {
  return {
    timestamp: now.toISOString(),
    lines: items.map((item) => ({ saleId: makeId(), name: item.name, price: item.price })),
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isLine(value: unknown): value is PendingSaleLine {
  return isRecord(value)
    && typeof value.saleId === "string"
    && typeof value.name === "string"
    && typeof value.price === "number";
}

function writeQueue(storage: QueueStorage, queue: OfflineOrder[]) {
  storage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
}

/**
 * Reads the queue. Entries saved by earlier versions ({ items, total }, with no
 * sale time or saleId) are upgraded once and written back, so their new saleIds
 * stay the same on later reads. Their sale time was never recorded, so the time
 * of the upgrade stands in for it.
 */
export function loadQueue(storage: QueueStorage, now: Date = new Date()): OfflineOrder[] {
  const stored = storage.getItem(OFFLINE_QUEUE_KEY);
  let raw: unknown;
  try {
    raw = JSON.parse(stored || "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];

  let upgraded = false;
  const queue: OfflineOrder[] = [];

  for (const entry of raw) {
    if (!isRecord(entry)) continue;

    if (Array.isArray(entry.lines) && typeof entry.timestamp === "string") {
      const lines = entry.lines.filter(isLine);
      if (lines.length > 0) queue.push({ timestamp: entry.timestamp, lines });
      continue;
    }

    if (Array.isArray(entry.items)) {
      const items = entry.items.filter(
        (item): item is { name: string; price: number } =>
          isRecord(item) && typeof item.name === "string" && typeof item.price === "number",
      );
      if (items.length > 0) queue.push(createOfflineOrder(items, now));
      upgraded = true;
    }
  }

  if (upgraded) writeQueue(storage, queue);
  return queue;
}

export function enqueueOrder(storage: QueueStorage, order: OfflineOrder) {
  writeQueue(storage, [...loadQueue(storage), order]);
}

function removeLine(storage: QueueStorage, saleId: string) {
  const queue = loadQueue(storage)
    .map((order) => ({ ...order, lines: order.lines.filter((line) => line.saleId !== saleId) }))
    .filter((order) => order.lines.length > 0);
  writeQueue(storage, queue);
}

/** True when none of the order's cups are still waiting in the queue. */
export function isOrderSent(storage: QueueStorage, order: OfflineOrder): boolean {
  const ids = new Set(order.lines.map((line) => line.saleId));
  return !loadQueue(storage).some((queued) => queued.lines.some((line) => ids.has(line.saleId)));
}

async function drainOnce(storage: QueueStorage, send: SendSaleLine, batch?: SendSaleBatch): Promise<DrainResult> {
  let sent = 0;

  // Oldest first. Stop at the first failure: the network is most likely down,
  // and the cups left in the queue are retried on the next run.
  outer: for (const order of loadQueue(storage)) {
    if (batch) {
      for (let i = 0; i < order.lines.length; i += 50) {
        const lines = order.lines.slice(i, i + 50);
        try { await batch(lines, order.timestamp); } catch (error) { console.error("Batch sync failed", error); break outer; }
        const ids = new Set(lines.map(line => line.saleId));
        writeQueue(storage, loadQueue(storage).map(o => ({ ...o, lines: o.lines.filter(line => !ids.has(line.saleId)) })).filter(o => o.lines.length));
        sent += lines.length;
      }
      continue;
    }
    for (const line of order.lines) {
      try {
        await send(line, order.timestamp);
      } catch (error) {
        console.error("Sending queued sale failed", error);
        break outer;
      }
      removeLine(storage, line.saleId);
      sent++;
    }
  }

  return { sent, pendingOrders: loadQueue(storage).length };
}

let drainTail: Promise<unknown> = Promise.resolve();

/**
 * Sends every queued cup. Calls run one after another, never at the same time,
 * so this tab never sends the same cup twice.
 */
export function drainQueue(storage: QueueStorage, send: SendSaleLine, batch?: SendSaleBatch): Promise<DrainResult> {
  const run = drainTail.then(() => drainOnce(storage, send, batch));
  drainTail = run.catch(() => undefined);
  return run;
}

const memoryQueue = new Map<string, string>();
let useMemoryQueue = false;

/**
 * localStorage, or an in-memory stand-in when the browser refuses storage
 * (the queue then lasts until the page is closed, like the cart).
 */
export function getQueueStorage(requirePersistent = false): QueueStorage {
  return {
    getItem(key) {
      if (useMemoryQueue) {
        if (requirePersistent) throw new Error("Persistent storage unavailable");
        return memoryQueue.get(key) ?? null;
      }
      try {
        return window.localStorage.getItem(key);
      } catch {
        if (requirePersistent) throw new Error("Persistent storage unavailable");
        useMemoryQueue = true;
        return memoryQueue.get(key) ?? null;
      }
    },
    setItem(key, value) {
      if (requirePersistent && useMemoryQueue) throw new Error("Persistent storage unavailable");
      if (!useMemoryQueue) {
        try {
          window.localStorage.setItem(key, value);
          return;
        } catch (error) {
          if (requirePersistent) throw error;
          console.error("localStorage unavailable, keeping offline orders in memory", error);
          useMemoryQueue = true;
        }
      }
      memoryQueue.set(key, value);
    },
  };
}
