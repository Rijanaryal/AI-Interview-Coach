import { LampHeader } from "./LampHeader";
import { Skeleton } from "./ui/Spinner";
import styles from "./LampAuthLayout.module.css";

export function AuthPlaceholder({ entering = false }: { entering?: boolean }) {
  return (
    <div className={entering ? styles.arrival : styles.content} aria-hidden="true">
      <div className={styles.scene}>
        <Skeleton className={styles.shadePlaceholder} />
        <Skeleton className={styles.botPlaceholder} />
      </div>
      <div className={styles.panel}>
        <Skeleton className="h-8 w-4/5" />
        <Skeleton className="mt-5 h-[110px] rounded-2xl" />
        <Skeleton className="mx-auto mt-6 h-5 w-2/3" />
      </div>
    </div>
  );
}

export default function AuthSkeleton() {
  return (
    <div className={styles.page} data-lit="false" aria-busy="true" aria-label="Loading account page">
      <LampHeader />
      <AuthPlaceholder />
    </div>
  );
}
