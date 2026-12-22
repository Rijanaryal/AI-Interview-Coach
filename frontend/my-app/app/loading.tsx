import { Skeleton, SkeletonText } from "@/components/ui/Spinner";

export default function Loading() {
  return (
    <div className="bg-glow min-h-screen" aria-busy="true" aria-label="Loading page">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Skeleton className="size-8 rounded-xl" />
          <Skeleton className="h-5 w-36 rounded-lg" />
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-20 rounded-xl" />
          <Skeleton className="h-10 w-28 rounded-xl" />
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pt-12 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
        <div className="space-y-6">
          <Skeleton className="h-7 w-52 rounded-full" />
          <div className="space-y-3">
            <Skeleton className="h-14 w-full rounded-2xl" />
            <Skeleton className="h-14 w-4/5 rounded-2xl" />
          </div>
          <SkeletonText lines={3} className="max-w-lg" />
          <div className="flex gap-3 pt-2">
            <Skeleton className="h-12 w-48 rounded-xl" />
            <Skeleton className="h-12 w-40 rounded-xl" />
          </div>
        </div>
        <div className="rounded-3xl border border-line bg-surface p-6 shadow-card">
          <div className="space-y-4">
            <div className="flex justify-between">
              <Skeleton className="h-3.5 w-28 rounded-full" />
              <Skeleton className="h-6 w-36 rounded-full" />
            </div>
            <Skeleton className="h-6 w-11/12 rounded-lg" />
            <Skeleton className="h-24 w-full rounded-2xl" />
            <div className="flex items-center gap-4 pt-1">
              <Skeleton className="size-16 shrink-0 rounded-full" />
              <SkeletonText lines={2} className="flex-1" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
