"use client";
import { useEffect } from "react";
import { connected, reconnectPrinter } from "@/lib/niimbot";

export function PrinterConnectionRestorer() {
  useEffect(() => {
    const restore = () => { if (document.visibilityState === "visible") void reconnectPrinter(); };
    restore();
    // Bluetooth may not be ready at startup or may drop while the app is open.
    const retry = window.setInterval(() => { if (document.visibilityState === "visible" && !connected()) restore(); }, 15000);
    document.addEventListener("visibilitychange", restore);
    window.addEventListener("online", restore);
    return () => {
      window.clearInterval(retry);
      document.removeEventListener("visibilitychange", restore);
      window.removeEventListener("online", restore);
    };
  }, []);
  return null;
}
