"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

type ToastItem = { id: number; message: string; tone: ToastTone };

type ToastContextValue = {
  show: (message: string, tone?: ToastTone) => void;
};

const ToastContext = createContext<ToastContextValue>({ show: () => {} });

const icons = { success: CircleCheck, error: CircleAlert, info: Info } as const;

const toneClasses: Record<ToastTone, string> = {
  success: "border-success/40 text-success",
  error: "border-danger-text/40 text-danger-text",
  info: "border-teal/40 text-teal-strong",
};

export function ToastProvider({
  children,
  dismissLabel,
}: {
  children: ReactNode;
  dismissLabel: string;
}) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = "info") => {
      counter.current += 1;
      const id = counter.current;
      setItems((current) => [...current.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 6000);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed right-4 bottom-24 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:max-w-sm lg:bottom-6"
      >
        {items.map((item) => {
          const Icon = icons[item.tone];
          return (
            <div
              key={item.id}
              role="status"
              className={cn(
                "toast-in pointer-events-auto flex w-full items-start gap-3 rounded-2xl border bg-surface p-4 text-sm font-semibold shadow-pop",
                toneClasses[item.tone],
              )}
            >
              <Icon aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <p className="flex-1 text-ink">{item.message}</p>
              <button
                type="button"
                onClick={() => dismiss(item.id)}
                aria-label={dismissLabel}
                className="press -m-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-mint"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  return useContext(ToastContext);
}
