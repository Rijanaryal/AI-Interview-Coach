"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Logo } from "@/components/Logo";
import { StudioBackdrop } from "@/components/landing/StudioMotion";
import { IconArrowLeft, IconChevronDown, IconLogOut, IconSettings } from "@/components/icons";
import { Menu, MenuTrigger } from "@/components/ui/Menu";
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
    <div className="workspace flex min-h-[80svh] flex-col">
      <StudioBackdrop />
      <header className="relative z-30 px-3 pt-3 sm:px-6 sm:pt-5">
        <div className="workspace-bar mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 rounded-full pr-2 pl-3 sm:h-18 sm:px-6">
          <div className="flex items-center gap-6">
            <Logo href="/" />
            <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-full px-5 py-2 font-semibold transition-colors",
                    pathname.startsWith(item.href) ? "bg-accent text-white" : "text-muted hover:bg-accent-soft hover:text-accent",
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
                <>
                <span className="block md:hidden"><MenuTrigger /></span>
                <span className="hidden items-center gap-2 rounded-full bg-surface-2 py-1.5 pr-4 pl-1.5 transition-colors hover:bg-accent-soft md:flex">
                  <span className="grid size-8 place-items-center rounded-full bg-accent-soft text-xs font-bold text-accent">
                    {initials}
                  </span>
                  <span className="hidden max-w-36 truncate text-sm font-semibold sm:block">{user.name}</span>
                  <IconChevronDown size={16} className="text-subtle" />
                </span>
                </>
              }
              items={[
                { label: "Dashboard", onSelect: () => router.push("/dashboard") },
                { label: "Settings", icon: <IconSettings size={16} />, onSelect: () => router.push("/settings") },
                { label: "Log out", icon: <IconLogOut size={16} />, onSelect: logout, destructive: true },
              ]}
            />
          ) : null}
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-2 pb-10 sm:px-6">
        {status === "authenticated" ? (
          <>
            <Link href="/" className="group mb-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-accent hover:underline">
              <IconArrowLeft size={17} className="transition-transform group-hover:-translate-x-1" />
              Back to homepage
            </Link>
            {children}
          </>
        ) : <PageLoader />}
      </main>
    </div>
  );
}
