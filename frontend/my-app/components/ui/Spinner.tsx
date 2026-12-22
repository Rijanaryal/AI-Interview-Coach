import { cn } from "@/lib/utils";

export function Spinner({ size = 18, className }: { size?: number; className?: string }) {
  return (
    <svg
      className={cn("animate-spin", className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label="Loading"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function PageLoader({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted">
      <Spinner size={28} className="text-accent" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-xl", className)} aria-hidden="true" />;
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2.5", className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3.5 rounded-full", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </div>
  );
}

export function SkeletonPreviewCard({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-4", className)} aria-label="Loading preview" role="status">
      <div className="flex items-center justify-between">
        <Skeleton className="h-3.5 w-28 rounded-full" />
        <Skeleton className="h-6 w-36 rounded-full" />
      </div>
      <div className="space-y-2">
        <Skeleton className="h-6 w-11/12 rounded-lg" />
        <Skeleton className="h-6 w-3/4 rounded-lg" />
      </div>
      <div className="rounded-2xl border border-line bg-surface-2/40 p-4">
        <SkeletonText lines={3} />
      </div>
      <div className="flex items-center gap-5 rounded-2xl border border-line p-4">
        <Skeleton className="size-[76px] shrink-0 rounded-full" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-4 w-44 rounded-full" />
          <Skeleton className="h-3.5 w-full rounded-full" />
          <Skeleton className="h-3.5 w-4/5 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonFeedbackCard({ className }: { className?: string }) {
  return (
    <div className={cn("space-y-4", className)} aria-label="Evaluating answer" role="status">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Skeleton className="size-20 shrink-0 rounded-full" />
        <div className="flex-1 space-y-2.5">
          <Skeleton className="h-3 w-24 rounded-full" />
          <Skeleton className="h-5 w-48 rounded-lg" />
          <Skeleton className="h-3.5 w-full rounded-full" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-24 rounded-2xl" />
      </div>
    </div>
  );
}
