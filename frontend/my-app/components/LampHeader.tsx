import Link from "next/link";
import { Logo } from "./Logo";
import styles from "./LampAuthLayout.module.css";

export function LampHeader() {
  return (
    <header>
      <Logo />
      <Link href="/" className={styles.backHome}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20 12H4m7-7-7 7 7 7" />
        </svg>
        Back to homepage
      </Link>
    </header>
  );
}
