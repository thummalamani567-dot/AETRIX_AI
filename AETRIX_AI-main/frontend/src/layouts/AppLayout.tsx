import React from "react";
import Toast, { ToastMessage } from "../components/Toast";

interface AppLayoutProps {
  toasts: ToastMessage[];
  removeToast: (id: string) => void;
  children: React.ReactNode;
}

/**
 * Shared top-level layout shell for rendering pages alongside global toast notifications.
 */
export default function AppLayout({
  toasts,
  removeToast,
  children,
}: AppLayoutProps) {
  return (
    <>
      <Toast toasts={toasts} removeToast={removeToast} />
      {children}
    </>
  );
}
