"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { messages } from "@/lib/i18n";
import { STORAGE_KEYS } from "@/lib/constants";

export type Language = "th" | "en";

interface LanguageContextValue {
  language: Language;
  setLanguage: (value: string) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  language: "th",
  setLanguage: () => {},
  t: (key) => key,
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setCurrent] = useState<Language>("th");

  useEffect(() => {
    try {
      setCurrent(localStorage.getItem(STORAGE_KEYS.language) === "en" ? "en" : "th");
    } catch {
      // Storage unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((value: string) => {
    const next: Language = value === "en" ? "en" : "th";
    setCurrent(next);
    try {
      localStorage.setItem(STORAGE_KEYS.language, next);
    } catch {
      // Session only.
    }
  }, []);

  const t = useCallback(
    (key: string) => (language === "en" ? (messages[key] ?? key) : key),
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
