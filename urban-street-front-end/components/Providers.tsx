"use client";

import { SessionProvider } from "next-auth/react";
import { LanguageProvider } from "@/components/LanguageProvider";
import React from "react";
import { DataCacheProvider } from "@/components/DataCacheProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return <LanguageProvider><SessionProvider><DataCacheProvider>{children}</DataCacheProvider></SessionProvider></LanguageProvider>;
}
