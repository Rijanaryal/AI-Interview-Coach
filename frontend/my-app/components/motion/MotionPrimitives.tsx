"use client";

import { useRef } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type Transition,
} from "framer-motion";
import { cn } from "@/lib/utils";

/** Punchy, tactile "bang" spring — crisp pop with minimal controlled overshoot. */
export const BANG_SPRING: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 22,
  mass: 0.85,
};

/** Softer settle spring for gliding companions and layout transitions. */
export const GLIDE_SPRING: Transition = {
  type: "spring",
  stiffness: 185,
  damping: 28,
  mass: 1,
};

/** Editorial cubic-bezier curve for smooth typography and scroll reveals. */
export const SILK_EASE = [0.22, 1, 0.36, 1] as const;

/** Thin top-edge scroll progress ribbon. */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-50 h-[3px] bg-transparent"
      aria-hidden="true"
    >
      <motion.div
        className="h-full origin-left bg-gradient-to-r from-accent via-accent-hover to-gold"
        style={{ scaleX }}
      />
    </div>
  );
}

type Direction = "up" | "down" | "left" | "right" | "pop";

/** Snappy scroll-triggered reveal with "bang" spring settle. */
export function BangReveal({
  children,
  className,
  delay = 0,
  direction = "up",
  distance = 28,
  bang = false,
  ...rest
}: HTMLMotionProps<"div"> & {
  delay?: number;
  direction?: Direction;
  distance?: number;
  bang?: boolean;
}) {
  const offsets: Record<Direction, { x: number; y: number; scale: number; rotate: number }> = {
    up: { x: 0, y: distance, scale: bang ? 0.94 : 0.98, rotate: 0 },
    down: { x: 0, y: -distance, scale: bang ? 0.94 : 0.98, rotate: 0 },
    left: { x: distance, y: 0, scale: bang ? 0.95 : 0.98, rotate: bang ? 1.5 : 0 },
    right: { x: -distance, y: 0, scale: bang ? 0.95 : 0.98, rotate: bang ? -1.5 : 0 },
    pop: { x: 0, y: 12, scale: 0.88, rotate: -1 },
  };

  const from = offsets[direction];

  return (
    <motion.div
      initial={{ opacity: 0, x: from.x, y: from.y, scale: from.scale, rotate: from.rotate }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={
        bang
          ? { ...BANG_SPRING, delay }
          : { duration: 0.62, delay, ease: SILK_EASE }
      }
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/** Word-by-word kinetic headline with crisp editorial baseline pop. */
export function KineticHeadline({
  text,
  accentWord,
  className,
}: {
  text: string;
  accentWord?: string;
  className?: string;
}) {
  const words = text.split(" ");

  return (
    <h1 className={className}>
      {words.map((word, idx) => {
        const clean = word.replace(/[.,!?]/g, "");
        const isAccent = accentWord ? clean.toLowerCase() === accentWord.toLowerCase() : false;
        return (
          <span key={`${word}-${idx}`} className="inline-block overflow-hidden pb-[0.06em] align-bottom">
            <motion.span
              className={cn("inline-block", isAccent && "text-accent not-italic")}
              initial={{ y: "110%", opacity: 0, rotate: isAccent ? -3 : 0 }}
              animate={{ y: "0%", opacity: 1, rotate: 0 }}
              transition={{
                type: "spring",
                stiffness: isAccent ? 380 : 280,
                damping: isAccent ? 20 : 24,
                delay: 0.05 + idx * 0.055,
              }}
            >
              {isAccent ? <em className="not-italic">{word}</em> : word}
            </motion.span>
            {idx < words.length - 1 ? <span>&nbsp;</span> : null}
          </span>
        );
      })}
    </h1>
  );
}

/** Scroll-linked parallax drift wrapper. */
export function ScrollParallax({
  children,
  className,
  offset = 36,
  tilt = 0,
}: {
  children: React.ReactNode;
  className?: string;
  offset?: number;
  tilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const rotate = useTransform(scrollYProgress, [0, 1], [-tilt, tilt]);

  return (
    <div ref={ref} className={className}>
      <motion.div style={{ y, rotate }}>{children}</motion.div>
    </div>
  );
}

/** Tactile interactive card with spring lift & press feedback. */
export function TactileCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      whileHover={{ y: -6, scale: 1.012 }}
      whileTap={{ scale: 0.99 }}
      transition={BANG_SPRING}
      className={cn(
        "rounded-2xl border border-line bg-surface shadow-card transition-colors duration-200 hover:border-line-strong hover:shadow-pop",
        className,
      )}
    >
      {children}
    </motion.div>
  );
}

/** Scroll-drawn progress track connecting the step cards. */
export function ScrollTrackLine({ className }: { className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 80%", "end 45%"],
  });
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 28 });

  return (
    <div
      ref={ref}
      className={cn("relative h-[2px] w-full overflow-hidden rounded-full bg-line", className)}
      aria-hidden="true"
    >
      <motion.div
        className="h-full origin-left bg-gradient-to-r from-accent via-accent-hover to-gold"
        style={{ scaleX }}
      />
    </div>
  );
}
