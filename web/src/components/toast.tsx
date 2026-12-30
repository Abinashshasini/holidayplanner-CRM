"use client";

import { CircleCheck } from "lucide-react";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

type Toast = { message: string; onUndo?: () => void };
type ShowToast = (message: string, onUndo?: () => void) => void;

const ToastContext = createContext<ShowToast>(() => undefined);

// Tells the user that something worked: const toast = useToast(); toast("Saved");
export const useToast = () => useContext(ToastContext);

const SECONDS = 7; // long enough to read it and to press Undo

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast>();
  const show = useCallback<ShowToast>((message, onUndo) => setToast({ message, onUndo }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(undefined), SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-40 grid justify-items-center px-4 sm:justify-items-end">
        {toast && (
          <div className="pointer-events-auto flex min-h-13 items-center gap-3 rounded-box bg-ink py-2 pr-2 pl-5 text-white shadow-menu">
            <CircleCheck aria-hidden className="size-5 text-[#8fd3b2]" />
            <span className="pr-3">{toast.message}</span>
            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  toast.onUndo?.();
                  setToast(undefined);
                }}
                className="h-10 rounded-box px-4 font-medium text-primary-light hover:bg-white/10"
              >
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}
