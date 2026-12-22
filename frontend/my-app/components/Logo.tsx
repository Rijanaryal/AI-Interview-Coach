import Image from "next/image";
import Link from "next/link";
import { Yatra_One } from "next/font/google";

const wordmark = Yatra_One({
  weight: "400",
  subsets: ["latin", "devanagari"],
  display: "swap",
});

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex shrink-0 items-center gap-1.5 sm:gap-2" aria-label="Antarवार्ता home">
      <Image
        src="/antarwarta.svg"
        width={38}
        height={38}
        alt=""
        unoptimized
        className="size-8 transition-transform group-hover:-rotate-6 sm:size-[38px]"
      />
      <span className={`${wordmark.className} whitespace-nowrap text-[24px] leading-none tracking-normal sm:text-[27px]`}>
        Antar<span lang="ne">वार्ता</span>
      </span>
    </Link>
  );
}
