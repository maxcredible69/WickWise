"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import "../styles/toast.css";

type Kind = "success" | "error";
const Ctx = createContext<(message: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** One toast at a time, bottom centre, gone after a few seconds. Announced politely to screen readers. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string; kind: Kind } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const show = useCallback((message: string, kind: Kind = "success") => {
    window.clearTimeout(timer.current);
    setToast({ id: Date.now(), message, kind });
    timer.current = window.setTimeout(() => setToast(null), 3500);
  }, []);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div className="wt-region" role="status" aria-live="polite">
        {toast && (
          <div key={toast.id} className={`wt-toast wt-toast--${toast.kind}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={toast.kind === "success" ? "M5 12.5l4.5 4.5L19 7.5" : "M12 8v5M12 16.5h.01"} />
            </svg>
            {toast.message}
          </div>
        )}
      </div>
    </Ctx.Provider>
  );
}
