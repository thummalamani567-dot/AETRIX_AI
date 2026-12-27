import React, { useEffect } from "react";
import { Info, CheckCircle, AlertTriangle, X } from "lucide-react";
import { sanitizeUserError } from "../utils/safeFetchJson";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  message: string;
}

interface ToastProps {
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
}

export default function Toast({ toasts, removeToast }: ToastProps) {
  return (
    <div
      className="fixed top-5 right-5 z-[60] flex flex-col gap-2.5 w-[calc(100%-2.5rem)] max-w-sm pointer-events-none select-none"
      id="aetrix-toast-container"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} removeToast={removeToast} />
      ))}
    </div>
  );
}

const ToastItem: React.FC<{
  toast: ToastMessage;
  removeToast: (id: string) => void;
}> = ({ toast, removeToast }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      removeToast(toast.id);
    }, 3600);
    return () => clearTimeout(timer);
  }, [toast.id, removeToast]);

  const getIcon = () => {
    switch (toast.type) {
      case "success":
        return <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0" />;
      case "error":
        return <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-[#0A84FF] shrink-0" />;
    }
  };

  const getBorderColor = () => {
    switch (toast.type) {
      case "success":
        return "border-emerald-200 dark:border-emerald-800/70";
      case "error":
        return "border-rose-200 dark:border-rose-800/70";
      default:
        return "border-[#E0E2ED] dark:border-[#31353D]";
    }
  };

  return (
    <div
      className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/95 dark:bg-[#1C2027]/95 backdrop-blur-xl border ${getBorderColor()} text-[#181C23] dark:text-[#E0E2ED] shadow-[0_12px_30px_rgba(15,23,42,0.14)] dark:shadow-[0_12px_30px_rgba(0,0,0,0.45)] animate-slide-in`}
      id={`toast-${toast.id}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {getIcon()}
        <p className="text-xs font-medium text-[#181C23] dark:text-[#E0E2ED] leading-snug">
          {toast.type === "error" ? sanitizeUserError(toast.message) : toast.message}
        </p>
      </div>
      <button
        type="button"
        onClick={() => removeToast(toast.id)}
        className="text-[#5B5E67] hover:text-[#181C23] dark:text-[#C0C6D6] dark:hover:text-white transition-colors cursor-pointer shrink-0 p-0.5"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
