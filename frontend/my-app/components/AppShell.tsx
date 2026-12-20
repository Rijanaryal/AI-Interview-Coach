"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { IconChevronDown, IconLogOut, IconSettings } from "@/components/icons";
import { Menu } from "@/components/ui/Menu";
import { PageLoader } from "@/components/ui/Spinner";
import { useRequireAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, status, logout } = useRequireAuth();
  const pathname = usePathname();
  const router = useRouter();

  const initials = (user?.name ?? "?")
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-8">
            <Logo href="/dashboard" />
            <nav className="hidden items-center gap-1 sm:flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
                    pathname.startsWith(item.href) ? "bg-surface-2 text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          {user ? (
            <Menu
              label="Account menu"
              trigger={
                <span className="flex items-center gap-2 rounded-xl py-1 pr-2 pl-1 transition-colors hover:bg-surface-2">
                  <span className="grid size-8 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                    {initials}
                  </span>
                  <span className="hidden max-w-36 truncate text-sm font-semibold sm:block">{user.name}</span>
                  <IconChevronDown size={16} className="text-subtle" />
                </span>
              }
              items={[
                { label: "Settings", icon: <IconSettings size={16} />, onSelect: () => router.push("/settings") },
                { label: "Log out", icon: <IconLogOut size={16} />, onSelect: logout, destructive: true },
              ]}
            />
          ) : null}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        {status === "authenticated" ? children : <PageLoader />}
      </main>
    </div>
  );
}
