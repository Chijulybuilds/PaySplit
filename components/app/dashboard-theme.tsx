"use client";

import { createContext, useContext, useEffect, useState } from "react";

type Theme = "white" | "blue";
const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({
  theme: "white",
  setTheme: () => {},
});

export function DashboardTheme({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("white");

  useEffect(() => {
    const saved = window.localStorage.getItem("paysplit-dashboard-theme");
    if (saved === "blue" || saved === "white") setThemeState(saved);
  }, []);

  function setTheme(next: Theme) {
    setThemeState(next);
    window.localStorage.setItem("paysplit-dashboard-theme", next);
  }

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <div className="dashboard-theme min-h-dvh" data-theme={theme}>{children}</div>
    </ThemeContext.Provider>
  );
}

export function useDashboardTheme() {
  return useContext(ThemeContext);
}
