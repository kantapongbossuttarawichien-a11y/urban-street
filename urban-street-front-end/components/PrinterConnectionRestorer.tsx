"use client";
import { useEffect } from "react";
import { connected, reconnectPrinter } from "@/lib/niimbot";

export function PrinterConnectionRestorer() {
  useEffect(() => {
    const restore = () => { if (document.visibilityState === "visible") void reconnectPrinter(); };
    restore();
    // Only retry automatically when the browser supports restoring a permitted device.
    const canRestore = typeof navigator !== "undefined" && typeof (navigator as Navigator & {bluetooth?: {getDevices?: () => Promise<unknown[]>}}).bluetooth?.getDevices === "function";
    const retry = canRestore ? window.setInterval(() => { if (document.visibilityState === "visible" && !connected()) restore(); }, 15000) : undefined;
    document.addEventListener("visibilitychange", restore);
    window.addEventListener("online", restore);
    return () => {
      if (retry !== undefined) window.clearInterval(retry);
      document.removeEventListener("visibilitychange", restore);
      window.removeEventListener("online", restore);
    };
  }, []);
  return null;
}
