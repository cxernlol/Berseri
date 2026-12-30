"use client";

import React, { createContext, useContext, useState, useCallback, useMemo } from "react";
import { CheckCircle2, AlertCircle, Info, LoaderCircle, X } from "lucide-react";

interface ToastMessage {
  id: string;
  type: "success" | "error" | "info" | "pending";
  message: string;
}

interface ToastContextType {
  showToast: (message: string, type?: "success" | "error" | "info" | "pending") => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (message: string, type: "success" | "error" | "info" | "pending" = "success") => {
      const id = Math.random().toString(36).substring(2, 9);
      const pending = type === "pending" || (type === "info" && /…|Memeriksa|Memproses|Menyimpan|Menghapus|Memperbarui|Menambahkan|Menonaktifkan|Mengaktifkan/.test(message));
      const effectiveType = pending ? "pending" : type;
      setToasts((prev) => [
        ...(type === "success" || type === "error" ? prev.filter((toast) => toast.type !== "pending") : prev),
        { id, type: effectiveType, message },
      ]);

      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, effectiveType === "pending" ? 0 : type === "info" ? 2200 : 3500);
    },
    []
  );

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };
  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full px-4 sm:px-0 pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="alert"
            className="pointer-events-auto flex items-center justify-between gap-3 bg-plum-900 text-white px-4 py-3 rounded-xl shadow-lg border border-plum-700/50 backdrop-blur-md animate-scale-in"
          >
            <div className="flex items-center gap-2.5 text-sm font-medium">
              {toast.type === "success" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : toast.type === "pending" ? (
                <LoaderCircle className="w-5 h-5 animate-spin text-sky-300 shrink-0" />
              ) : toast.type === "info" ? (
                <Info className="w-5 h-5 text-sky-300 shrink-0" />
              ) : (
                <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
              )}
              <span>{toast.message}</span>
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              className="text-white/70 hover:text-white p-1 rounded-md transition-colors"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
