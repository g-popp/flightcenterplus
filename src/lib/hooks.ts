"use client";

import { useEffect, useState } from "react";

/** Aktuelle Uhrzeit, erst nach dem Mounten gesetzt (vermeidet Hydration-Abweichungen). */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Uhrzeit ist nur im Browser bekannt
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export type ThemePref = "light" | "dark";

export function useTheme() {
  const [pref, setPref] = useState<ThemePref>("light");
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Einstellung liegt nur im Browser
      setPref(localStorage.getItem("fcp-theme") === "dark" ? "dark" : "light");
    } catch {}
  }, []);
  const set = (p: ThemePref) => {
    setPref(p);
    try {
      localStorage.setItem("fcp-theme", p);
    } catch {}
    document.documentElement.classList.toggle("dark", p === "dark");
  };
  return [pref, set] as const;
}
