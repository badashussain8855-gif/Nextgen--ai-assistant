"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  Compass,
  Folder,
  Image as ImageIcon,
  Library,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  User,
  Video,
} from "lucide-react";
import { Button, Logo } from "@/components/ui";
import { ModelSelect } from "@/features/chat/chat-screen";
import { useChatStore } from "@/features/chat/store";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";

const NAV = [
  { href: "/projects", label: "Projects", icon: Folder },
  { href: "/library", label: "Library", icon: Library },
  { href: "/explore", label: "Explore", icon: Compass },
  { href: "/studio/image", label: "Image Studio", icon: ImageIcon },
  { href: "/studio/video", label: "Video Studio", icon: Video },
  { href: "/settings", label: "Settings", icon: Settings },
];

const iconLink =
  "inline-flex size-10 items-center justify-center rounded-xl text-foreground hover:bg-muted";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const collapsed = useUiStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Close the mobile drawer whenever the route changes.
  useEffect(() => setDrawerOpen(false), [pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  return (
    <div className="flex h-dvh overflow-hidden bg-background text-foreground">
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-surface transition-[width] duration-200 md:flex",
          collapsed ? "w-[72px]" : "w-72",
        )}
      >
        <SidebarBody collapsed={collapsed} onToggle={toggleSidebar} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Navigation">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 animate-fade-in bg-black/50"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] animate-slide-in flex-col border-r border-border bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] shadow-2xl">
            <SidebarBody collapsed={false} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex min-h-14 items-center gap-1 border-b border-border px-2 pt-[env(safe-area-inset-top)] md:px-4">
          <Button onClick={() => setDrawerOpen(true)} aria-label="Open navigation" className="size-10 px-0 md:hidden">
            <Menu className="size-5" />
          </Button>
          <Link href="/" aria-label="Home" className="md:hidden">
            <Logo className="size-7" />
          </Link>
          <ModelSelect className="ml-1" />
          <div className="ml-auto flex items-center gap-1">
            <Link href="/" aria-label="New chat" className={iconLink}>
              <Plus className="size-5" />
            </Link>
            <Link href="/settings" aria-label="Settings" className={iconLink}>
              <Settings className="size-5" />
            </Link>
          </div>
        </header>
        <main className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}

function SidebarBody({ collapsed, onToggle }: { collapsed: boolean; onToggle?: () => void }) {
  const pathname = usePathname();
  const conversations = useChatStore((s) => s.conversations);
  const [query, setQuery] = useState("");

  const items = useMemo(
    () =>
      Object.values(conversations)
        .filter((c) => c.title.toLowerCase().includes(query.toLowerCase()))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [conversations, query],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2 p-3">
      <div className={cn("flex items-center", collapsed ? "flex-col gap-2" : "justify-between")}>
        <Link href="/" aria-label="ZENO AI home" className="flex min-w-0 items-center gap-2.5 rounded-lg p-1">
          <Logo className="size-8" />
          {!collapsed && <span className="font-semibold tracking-tight">ZENO AI</span>}
        </Link>
        {onToggle && (
          <Button
            onClick={onToggle}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="size-9 px-0"
          >
            {collapsed ? <PanelLeftOpen className="size-5" /> : <PanelLeftClose className="size-5" />}
          </Button>
        )}
      </div>

      <Link
        href="/"
        title="New chat"
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-sm font-medium hover:bg-muted",
          collapsed && "justify-center px-0",
        )}
      >
        <Plus className="size-5 shrink-0" />
        {!collapsed && "New chat"}
      </Link>

      {!collapsed && (
        <label className="flex min-h-11 items-center gap-2 rounded-xl bg-muted px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            aria-label="Search conversations"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground md:text-sm"
          />
        </label>
      )}

      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              title={label}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm hover:bg-muted",
                active && "bg-muted font-medium",
                collapsed && "justify-center px-0",
              )}
            >
              <Icon className="size-4 shrink-0" />
              {!collapsed && label}
            </Link>
          );
        })}
      </nav>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {!collapsed && (
          <>
            <p className="px-3 pb-1 pt-3 text-xs font-medium text-muted-foreground">Recent</p>
            {items.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                {query ? "No matches." : "Your chats appear here."}
              </p>
            ) : (
              items.map((c) => (
                <Link
                  key={c.id}
                  href={`/chat/${c.id}`}
                  className={cn(
                    "block truncate rounded-lg px-3 py-2 text-sm hover:bg-muted",
                    pathname === `/chat/${c.id}` && "bg-muted font-medium",
                  )}
                >
                  {c.title}
                </Link>
              ))
            )}
          </>
        )}
      </div>

      <div className={cn("flex items-center gap-3 border-t border-border pt-3", collapsed && "justify-center")}>
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-gradient">
          <User className="size-4 text-white" />
        </div>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Guest</p>
            <p className="truncate text-xs text-muted-foreground">Sign-in arrives in Module 4</p>
          </div>
        )}
      </div>
    </div>
  );
}
