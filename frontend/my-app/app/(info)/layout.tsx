"use client";

import { Logo } from "@/components/Logo";
import { StudioBackdrop } from "@/components/landing/StudioMotion";
import { ButtonLink } from "@/components/ui/Button";
import { useAuth } from "@/lib/auth";

export default function InfoLayout({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();
  const signedIn = status === "authenticated";
  return (
    <div className="workspace min-h-[78svh] px-3 pt-3 pb-14 sm:px-6 sm:pt-5">
      <StudioBackdrop />
      <header className="workspace-bar mx-auto flex h-16 max-w-6xl items-center justify-between rounded-full pr-2 pl-3 sm:h-18 sm:px-6">
        <Logo />
        <ButtonLink variant="secondary" size="sm" href={signedIn ? "/dashboard" : "/"} className="rounded-full">
          {signedIn ? "Dashboard" : "Home"}
        </ButtonLink>
      </header>
      <main className="mx-auto mt-8 max-w-3xl animate-rise rounded-3xl border border-white bg-white/95 p-6 shadow-card sm:mt-14 sm:p-12">
        {children}
      </main>
    </div>
  );
}
