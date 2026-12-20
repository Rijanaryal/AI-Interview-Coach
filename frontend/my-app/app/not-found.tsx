import { Logo } from "@/components/Logo";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <div className="bg-glow flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <p className="font-display text-8xl tracking-tight text-accent/30">404</p>
      <div>
        <h1 className="font-display text-3xl tracking-tight">This page took a different career path</h1>
        <p className="mt-2 text-muted">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      </div>
      <ButtonLink href="/">Go home</ButtonLink>
    </div>
  );
}
