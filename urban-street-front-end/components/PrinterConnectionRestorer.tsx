"use client";
import { useEffect } from "react";
import { reconnectPrinter } from "@/lib/niimbot";

export function PrinterConnectionRestorer() {
  useEffect(() => {
    const restore = () => { if (document.visibilityState === "visible") void reconnectPrinter(); };
    restore();
    document.addEventListener("visibilitychange", restore);
    window.addEventListener("online", restore);
    return () => {
      document.removeEventListener("visibilitychange", restore);
      window.removeEventListener("online", restore);
    };
  }, []);
  return null;
}
