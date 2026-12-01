"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun, SunDim } from "lucide-react";
import { isTheme, THEME_COOKIE, type Theme } from "@/lib/theme";

const options = [
  { value: "day", label: "Day", icon: Sun },
  { value: "dim", label: "Dim", icon: SunDim },
  { value: "dark", label: "Dark", icon: Moon },
] as const;
const EVENT = "dream-theme-change";

// The server renders <html data-theme> from the cookie, so the page never flashes.
const read = (): Theme => { const value = document.documentElement.dataset.theme; return isTheme(value) ? value : "day"; };
const subscribe = (notify: () => void) => { window.addEventListener(EVENT, notify); return () => window.removeEventListener(EVENT, notify); };

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${THEME_COOKIE}=${theme}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
  window.dispatchEvent(new Event(EVENT));
}

export function ThemeSwitch({ className = "" }: { className?: string }) {
  const current = useSyncExternalStore(subscribe, read, () => "day" as Theme);
  return <div className={`theme-switch no-print ${className}`} role="group" aria-label="Colour theme">
    {options.map(({ value, label, icon: Icon }) => <button key={value} type="button" title={`${label} theme`} aria-label={`${label} theme`}
      aria-pressed={current === value} onClick={() => apply(value)}><Icon aria-hidden="true"/></button>)}
  </div>;
}
