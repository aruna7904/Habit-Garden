"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, CheckCircle2, Trophy, Zap } from "lucide-react";

export type ToastType = "xp" | "achievement" | "success" | "error";

export interface ToastMessage {
  id:      string;
  type:    ToastType;
  title:   string;
  body?:   string;
}

interface ToastProps {
  toast:    ToastMessage;
  onDismiss: (id: string) => void;
}

const toastStyles: Record<ToastType, { bg: string; border: string; icon: React.ReactNode }> = {
  xp: {
    bg:     "bg-garden-50",
    border: "border-garden-200",
    icon:   <Zap size={16} className="text-garden-500" />,
  },
  achievement: {
    bg:     "bg-yellow-50",
    border: "border-yellow-200",
    icon:   <Trophy size={16} className="text-yellow-500" />,
  },
  success: {
    bg:     "bg-garden-50",
    border: "border-garden-200",
    icon:   <CheckCircle2 size={16} className="text-garden-500" />,
  },
  error: {
    bg:     "bg-red-50",
    border: "border-red-200",
    icon:   <X size={16} className="text-red-500" />,
  },
};

function Toast({ toast, onDismiss }: ToastProps) {
  const style = toastStyles[toast.type];

  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 60, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 60, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 300, damping: 25 }}
      className={`${style.bg} ${style.border} border rounded-2xl px-4 py-3 shadow-lg flex items-start gap-3 max-w-xs w-full pointer-events-auto`}
      role="alert"
      aria-live="polite"
    >
      <div className="flex-shrink-0 mt-0.5">{style.icon}</div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-800">{toast.title}</p>
        {toast.body && (
          <p className="text-xs text-gray-500 mt-0.5">{toast.body}</p>
        )}
      </div>
      <button
        onClick={() => onDismiss(toast.id)}
        className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors mt-0.5"
        aria-label="Dismiss notification"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

// ─── Global toast container ───────────────────────────────────────────────────

let _addToast: ((t: Omit<ToastMessage, "id">) => void) | null = null;

export function addToast(t: Omit<ToastMessage, "id">) {
  _addToast?.(t);
}

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const add = useCallback((t: Omit<ToastMessage, "id">) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev.slice(-4), { ...t, id }]);
  }, []);

  useEffect(() => {
    _addToast = add;
    return () => { _addToast = null; };
  }, [add]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <div
      className="fixed bottom-6 right-6 z-[100] flex flex-col gap-2 items-end pointer-events-none"
      aria-label="Notifications"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <Toast key={t.id} toast={t} onDismiss={dismiss} />
        ))}
      </AnimatePresence>
    </div>
  );
}
