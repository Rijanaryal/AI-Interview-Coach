import { Logo } from "@/components/Logo";
import { IconCheck } from "@/components/icons";

const POINTS = [
  "Role-specific questions in seconds",
  "Scored feedback on every answer",
  "Revise and re-evaluate as often as you like",
];

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-accent p-12 text-accent-ink lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -top-32 -right-32 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 size-96 rounded-full bg-gold/30 blur-3xl" />
        <div className="relative [&_a]:text-accent-ink">
          <Logo />
        </div>
        <div className="relative max-w-md">
          <p className="font-display text-4xl leading-tight tracking-tight">
            &ldquo;Preparation is the quiet confidence you carry into the room.&rdquo;
          </p>
          <ul className="mt-10 space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-white/90">
                <span className="grid size-6 place-items-center rounded-full bg-white/15">
                  <IconCheck size={14} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/60">Practice makes prepared.</p>
      </aside>

      <main className="bg-glow flex flex-col px-4 py-8 sm:px-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm animate-rise">
            <h1 className="font-display text-4xl tracking-tight">{title}</h1>
            <p className="mt-2 text-muted">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <p className="mt-8 text-center text-sm text-muted">{footer}</p>
          </div>
        </div>
      </main>
    </div>
  );
}
