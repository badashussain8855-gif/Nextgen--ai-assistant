import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type Theme = "light" | "dark" | "system";

type UiState = {
  theme: Theme;
  sidebarCollapsed: boolean;
  sendOnEnter: boolean;
  model: string;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
  setSendOnEnter: (value: boolean) => void;
  setModel: (model: string) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: "system",
      sidebarCollapsed: false,
      sendOnEnter: true,
      model: "none",
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSendOnEnter: (sendOnEnter) => set({ sendOnEnter }),
      setModel: (model) => set({ model }),
    }),
    {
      name: "zeno-ui",
      storage: createJSONStorage(() => localStorage),
      // Rehydrated in Providers after mount, so server and client HTML match.
      skipHydration: true,
    },
  ),
);

export function applyTheme(theme: Theme) {
  const dark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}
