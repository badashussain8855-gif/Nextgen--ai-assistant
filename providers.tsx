"use client";

import { useEffect, useState, type ReactNode } from "react";
import { applyTheme, useUiStore } from "@/stores/ui-store";

export function Providers({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    Promise.resolve(useUiStore.persist.rehydrate()).then(() => setReady(true));
  }, []);

  useEffect(() => {
    if (!ready) return;
    applyTheme(theme);
    if (theme !== "system") return;

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [ready, theme]);

  return <>{children}</>;
}
