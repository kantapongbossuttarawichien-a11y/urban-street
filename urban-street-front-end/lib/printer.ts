export type PrintLabel = { id: string; orderId: string; name: string; options: string; timestamp: string; index: number; total: number };
export interface PrinterDriver {
  connect(): Promise<void>;
  disconnect(): Promise<void>;
  print(label: PrintLabel): Promise<void>;
  isConnected(): boolean;
}
export const LABEL_SIZE = { width: 50, height: 30, dpi: 203 } as const;
export const PRINT_QUEUE_KEY = "rinliu.print.queue.v1";
export function readPrintQueue(): PrintLabel[] {
  const raw = localStorage.getItem(PRINT_QUEUE_KEY);
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error("Invalid print queue");
  return value as PrintLabel[];
}
export function enqueuePrintLabels(labels: PrintLabel[]): void {
  const queue = new Map(readPrintQueue().map(label => [label.id, label]));
  for (const label of labels) queue.set(label.id, label);
  localStorage.setItem(PRINT_QUEUE_KEY, JSON.stringify([...queue.values()]));
}
