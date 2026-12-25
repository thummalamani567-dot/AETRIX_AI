import React, { createContext, useContext, useEffect } from "react";

export type ThemeMode = "dark";

interface ThemeContextValue {
  theme: ThemeMode;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
});

function enforceDarkMode() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.add("dark");
  root.style.colorScheme = "dark";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    enforceDarkMode();
    try {
      window.localStorage.removeItem("aetrix_theme");
    } catch {
      // ignore storage errors
    }
  }, []);

  enforceDarkMode();

  return (
    <ThemeContext.Provider value={{ theme: "dark" }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
