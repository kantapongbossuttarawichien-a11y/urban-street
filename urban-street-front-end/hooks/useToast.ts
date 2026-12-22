import { useCallback, useEffect, useRef, useState } from "react";

export interface ToastState {
  show: boolean;
  type: "success" | "error";
  title: string;
  subtitle: string;
}

const INITIAL_TOAST: ToastState = {
  show: false,
  type: "success",
  title: "",
  subtitle: "",
};

export function useToast(durationMs = 3000) {
  const [toast, setToast] = useState<ToastState>(INITIAL_TOAST);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback(
    (type: "success" | "error", title: string, subtitle = "") => {
      if (timerRef.current) clearTimeout(timerRef.current);
      setToast({ show: true, type, title, subtitle });
      timerRef.current = setTimeout(() => {
        setToast((prev) => ({ ...prev, show: false }));
      }, durationMs);
    },
    [durationMs],
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  return { toast, showToast };
}
