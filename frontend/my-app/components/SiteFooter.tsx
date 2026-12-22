import Link from "next/link";
import { Logo } from "./Logo";
import { IconMessage } from "./icons";

export function SiteFooter() {
  return (
    <footer className="site-footer relative border-t border-line px-6 py-10">
      <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-[1fr_auto_auto] sm:gap-12 sm:px-6">
        <div>
          <Logo />
          <p className="mt-2 text-sm text-muted">© {new Date().getFullYear()} Antarवार्ता</p>
        </div>
        <nav aria-label="Company" className="grid justify-items-start text-muted">
          <h2 className="mb-1 font-semibold text-ink">Company</h2>
          <Link className="py-2 hover:text-accent" href="/about">About us</Link>
          <Link className="py-2 hover:text-accent" href="/terms">Terms of use</Link>
          <Link className="py-2 hover:text-accent" href="/privacy">Privacy policy</Link>
        </nav>
        <nav aria-label="Support" className="flex flex-col items-start text-muted">
          <h2 className="mb-1 font-semibold text-ink">Support</h2>
          <Link className="inline-flex items-center gap-2 py-2 hover:text-accent" href="/feedback">
            <IconMessage size={16} /> Send feedback
          </Link>
          <Link className="py-2 hover:text-accent" href="/report">Report a problem</Link>
        </nav>
      </div>
    </footer>
  );
}
