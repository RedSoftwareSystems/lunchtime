import { useCallback, useEffect, useState } from "react";
import { ls } from "./utils";

export type Theme = "light" | "dark";
const KEY = "lunchtime-theme";
const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

/** Tema scelto dall'utente, oppure null = segue la preferenza del browser. */
function readOverride(): Theme | null {
  const v = ls.get(KEY, "");
  return v === "light" || v === "dark" ? v : null;
}

function systemTheme(): Theme {
  return media()?.matches ? "dark" : "light";
}

/**
 * Di default segue la preferenza del browser (nessun data-theme sul root: il CSS usa prefers-color-scheme).
 * Quando l'utente sceglie, la scelta si salva e si applica con data-theme sul root.
 */
export function useTheme() {
  const [override, setOverride] = useState<Theme | null>(readOverride);
  const [system, setSystem] = useState<Theme>(systemTheme);

  useEffect(() => {
    const m = media();
    if (!m) return;
    const onChange = () => setSystem(systemTheme());
    m.addEventListener("change", onChange);
    return () => m.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (override) root.setAttribute("data-theme", override);
    else root.removeAttribute("data-theme");
  }, [override]);

  const theme: Theme = override ?? system;

  const toggle = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    // Se la scelta coincide con il browser, si torna a seguire il browser.
    if (next === systemTheme()) { setOverride(null); ls.set(KEY, ""); }
    else { setOverride(next); ls.set(KEY, next); }
  }, [theme]);

  return { theme, toggle, followsSystem: override == null };
}
