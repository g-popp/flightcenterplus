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

export type ThemePref = "system" | "light" | "dark";

export function applyTheme(pref: ThemePref) {
  const dark = pref === "dark" || (pref === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

export function useTheme() {
  const [pref, setPref] = useState<ThemePref>("system");
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Einstellung liegt nur im Browser
      setPref((localStorage.getItem("fcp-theme") as ThemePref) || "system");
    } catch {}
  }, []);
  const set = (p: ThemePref) => {
    setPref(p);
    try {
      localStorage.setItem("fcp-theme", p);
    } catch {}
    applyTheme(p);
  };
  return [pref, set] as const;
}
