"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { type MotionStyle, motion, useInView, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ScoreRing } from "@/components/ui/Score";
import { Skeleton, SkeletonText } from "@/components/ui/Spinner";

const glide = { stiffness: 155, damping: 26 };

export function StudioBackdrop() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, glide);
  const y = useTransform(progress, [0, 1], ["-14%", "12%"]);
  const x = useTransform(progress, [0, .45, 1], ["0%", "-8%", "4%"]);
  const drift = useTransform(progress, [0, 1], ["-20%", "18%"]);
  const cursor = useRef<HTMLDivElement>(null);
  const pointerX = useSpring(-100, { stiffness: 520, damping: 36 });
  const pointerY = useSpring(-100, { stiffness: 520, damping: 36 });

  useEffect(() => {
    const ring = cursor.current;
    if (!ring || reduced) return;
    const hide = () => { ring.style.opacity = "0"; };
    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return hide();
      if (ring.style.opacity !== "1") {
        pointerX.jump(event.clientX);
        pointerY.jump(event.clientY);
      }
      pointerX.set(event.clientX);
      pointerY.set(event.clientY);
      ring.style.opacity = "1";
      ring.classList.toggle("over-control", Boolean(
        event.target instanceof Element && event.target.closest("a, button")
      ));
    };
    window.addEventListener("pointermove", move);
    document.documentElement.addEventListener("pointerleave", hide);
    window.addEventListener("blur", hide);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", hide);
      window.removeEventListener("blur", hide);
    };
  }, [pointerX, pointerY, reduced]);

  return (
    <>
      <div className="studio-sky" aria-hidden="true">
        <motion.div className="sky-wash" style={reduced ? {} : { y: drift }} />
        <motion.svg className="sky-wave" viewBox="0 0 1000 1000" preserveAspectRatio="none"
          style={reduced ? {} : { x, y }}>
          <defs>
            <linearGradient id="sky-tint" x1="0" y1="0" x2=".8" y2="1">
              <stop stopColor="#c4d8ff" />
              <stop offset=".54" stopColor="#d1d6ff" />
              <stop offset="1" stopColor="#eadcff" />
            </linearGradient>
          </defs>
          <path d="M302 -5 C270 220 515 167 508 483 S690 614 778 779 S951 755 1010 995 V-5Z"
            fill="url(#sky-tint)" stroke="#ffffff99" strokeWidth="1.5" />
        </motion.svg>
        {Array.from({ length: 34 }, (_, index) => (
          <i key={index} style={{
            left: ((index * 37 + 3) % 100) + "%",
            top: ((index * 53 + 9) % 100) + "%",
            animationDelay: -(index % 11) + "s",
            animationDuration: (8 + index % 7) + "s",
          }} />
        ))}
      </div>
      <motion.div ref={cursor} aria-hidden="true" className="studio-pointer"
        style={{ x: pointerX, y: pointerY }} />
    </>
  );
}

export function Fold({ id, className, children }: {
  id?: string;
  className: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 48%"] });
  const open = useSpring(scrollYProgress, glide);
  const rotateX = useTransform(open, [0, 1], [-24, 0]);
  const y = useTransform(open, [0, 1], [58, 0]);

  return (
    <section id={id} ref={ref} className="fold-slot">
      <motion.div className={className}
        style={reduced ? {} : { rotateX, y, transformOrigin: "50% 0%" }}>
        {children}
      </motion.div>
    </section>
  );
}

export function StudioScore(props: { score: number; size: number; stroke: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { once: true, amount: .35 });
  const circumference = Math.PI * (props.size - props.stroke);
  return (
    <motion.div ref={ref} className="studio-score" data-visible={visible}
      style={{ "--circumference": circumference } as MotionStyle}
      initial={{ opacity: .5, scale: .9 }}
      animate={visible ? { opacity: 1, scale: 1 } : undefined}
      transition={{ duration: .45 }}>
      <ScoreRing {...props} />
    </motion.div>
  );
}

export function OpeningSkeleton() {
  const [finished, setFinished] = useState(false);
  useEffect(() => {
    // Also clean up when the entrance animation finished before hydration.
    const timer = window.setTimeout(() => setFinished(true), 950);
    return () => window.clearTimeout(timer);
  }, []);
  if (finished) return null;
  return (
    <div aria-hidden="true" className="studio-opening"
      onAnimationEnd={event => {
        if (event.animationName === "studio-open") setFinished(true);
      }}>
      <div className="mx-auto max-w-6xl px-5 pt-5">
        <Skeleton className="h-16 rounded-full" />
        <div className="grid items-center gap-10 py-16 md:grid-cols-2">
          <div className="space-y-6">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-2/3" />
            <Skeleton className="h-16 w-4/5" />
            <SkeletonText lines={3} />
            <Skeleton className="h-12 w-48 rounded-full" />
          </div>
          <Skeleton className="mx-auto aspect-square w-4/5 rounded-full" />
        </div>
      </div>
    </div>
  );
}
