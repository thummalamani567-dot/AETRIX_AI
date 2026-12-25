import React, { useEffect } from "react";
import { Info, CheckCircle, AlertTriangle, X } from "lucide-react";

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
      className="fixed top-5 right-5 z-50 flex flex-col gap-2.5 w-[calc(100%-2.5rem)] max-w-sm pointer-events-none select-none"
      id="aetrix-toast-container"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} removeToast={removeToast} />
      ))}
    </div>
  );
}

function ToastItem({
  toast,
  removeToast,
}: {
  toast: ToastMessage;
  removeToast: (id: string) => void;
  key?: string;
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      removeToast(toast.id);
    }, 4000);
    return () => clearTimeout(timer);
  }, [toast.id, removeToast]);

  const getIcon = () => {
    switch (toast.type) {
      case "success":
        return <CheckCircle className="w-4.5 h-4.5 text-emerald-500 shrink-0" />;
      case "error":
        return <AlertTriangle className="w-4.5 h-4.5 text-rose-500 shrink-0" />;
      default:
        return <Info className="w-4.5 h-4.5 text-[#007FFF] shrink-0" />;
    }
  };

  const getBorderColor = () => {
    switch (toast.type) {
      case "success":
        return "border-emerald-200/80";
      case "error":
        return "border-rose-200/80";
      default:
        return "border-sky-200/80";
    }
  };

  return (
    <div
      className={`pointer-events-auto flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white/95 backdrop-blur-xl border ${getBorderColor()} text-[#0F172A] shadow-[0_14px_34px_rgba(15,23,42,0.12)] animate-[slideIn_0.25s_ease-out]`}
      id={`toast-${toast.id}`}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {getIcon()}
        <p className="text-xs font-medium text-[#1E293B] leading-snug">
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => removeToast(toast.id)}
        className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
        aria-label="Close notification"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
