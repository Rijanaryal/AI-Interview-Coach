"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import { CoachBotSvg } from "@/components/CoachBotSvg";
import Link from "next/link";
import {
  AnimatePresence,
  motion,

  useScroll,
  useSpring,
  useTransform,
  useReducedMotion,
  useVelocity,
} from "framer-motion";
import {
  IconArrowRight,
  IconChevronLeft,
  IconChevronRight,
  IconX,
} from "@/components/icons";
import { BANG_SPRING, GLIDE_SPRING } from "@/components/motion/MotionPrimitives";
import { cn } from "@/lib/utils";

type BotStage = "idle" | "auth" | "guide";

export type TourStep = {
  id: string;
  targetId: string;
  eyebrow: string;
  title: string;
  body: string;
  highlightAuth?: boolean;
};

const TOUR_STEPS: TourStep[] = [
  {
    id: "welcome",
    targetId: "hero",
    eyebrow: "01 · About the site",
    title: "Meet your practice coach",
    body: "Choose your job title and difficulty. I generate interview questions and give feedback on your answers.",
  },
  {
    id: "preview",
    targetId: "preview-card",
    eyebrow: "02 · Live preview",
    title: "Pick a sample role",
    body: "Switch roles to compare questions. Each sample shows a written answer, a score out of 10 and a tip.",
  },
  {
    id: "features",
    targetId: "features",
    eyebrow: "03 · What you get",
    title: "Read your feedback",
    body: "See what worked and what to improve. Your dashboard keeps your saved sessions and tracks your scores.",
  },
  {
    id: "steps",
    targetId: "revision",
    eyebrow: "04 / Revision",
    title: "Compare two drafts",
    body: "Switch between the first and revised answers. Notice how adding numbers makes the result easier to judge.",
  },
  {
    id: "start",
    targetId: "top-auth",
    eyebrow: "05 · Start practicing",
    title: "Ready to practice?",
    body: "Sign up to start your first mock interview, or log in to continue a saved session.",
    highlightAuth: true,
  },
];

type DockPos = { top: number; left: number; ready: boolean };

export function GuideRobot({
  signedIn,
  robotRef,
  authTargetRef,
  onHighlightAuth,
}: {
  signedIn: boolean;
  robotRef: RefObject<HTMLButtonElement | null>;
  authTargetRef: RefObject<HTMLDivElement | null>;
  onHighlightAuth: (active: boolean) => void;
}) {
  const [stage, setStage] = useState<BotStage>("idle");
  const [tourIndex, setTourIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [blink, setBlink] = useState(false);
  const [waving, setWaving] = useState(false);
  const [dockPos, setDockPos] = useState<DockPos>({ top: 96, left: 0, ready: false });
  const [isMobile, setIsMobile] = useState(false);

  const { scrollY, scrollYProgress } = useScroll();
  const reduced = useReducedMotion();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { stiffness: 180, damping: 28 });

  // Measure the illustration slot once per layout change. Scroll updates only transforms.
  const x = useSpring(0, GLIDE_SPRING);
  const y = useSpring(0, GLIDE_SPRING);
  const scale = useSpring(1, GLIDE_SPRING);
  useEffect(() => {
    const home = document.getElementById("coach-home");
    if (!home) return;
    let rect = home.getBoundingClientRect();
    let start = rect.top + window.scrollY;
    const position = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const top = window.scrollY;
      const travel = w < 768 ? Math.max(300, start * .72) : Math.max(450, start + rect.height * .75);
      const t = Math.min(1, Math.max(0, top / travel));
      const progress = reduced ? Number(t >= 1) : t * t * (3 - 2 * t);
      const size = w < 768 ? 56 : 72;
      let left = w - size - 14;
      let bottom = h - size - 28;
      let width = size;
      if (stage === "idle") {
        left = rect.left + (left - rect.left) * progress;
        bottom = start + (bottom - start) * progress;
        width = rect.width + (size - rect.width) * progress;
      } else if (stage === "auth") {
        left = w < 768 ? w - size - 18 : dockPos.left;
        bottom = w < 768 ? 86 : dockPos.top;
      }
      if (reduced) {
        x.jump(left); y.jump(bottom); scale.jump(width / 80);
      } else {
        x.set(left); y.set(bottom); scale.set(width / 80);
      }
    };
    const measure = () => {
      rect = home.getBoundingClientRect();
      start = rect.top + window.scrollY;
      position();
    };
    const observer = new ResizeObserver(measure);
    observer.observe(home);
    observer.observe(document.body);
    window.addEventListener("resize", measure);
    const unsubscribe = scrollY.on("change", position);
    measure();
    return () => {
      unsubscribe();
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [stage, dockPos.left, dockPos.top, reduced, scrollY, x, y, scale]);

  const tilt = useTransform(smoothVelocity, [-1800, 0, 1800], [-5, 0, 5]);

  const gauge = useTransform(scrollYProgress, [0, 1], [12, 44]);
  const gaze = useTransform(smoothVelocity, [-1200, 1200], [-2, 2]);

  // Track viewport size for responsive docking
  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth < 768);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  // Organic blinking timer
  useEffect(() => {
    const id = window.setInterval(() => {
      setBlink(true);
      window.setTimeout(() => setBlink(false), 140);
    }, 3900);
    return () => window.clearInterval(id);
  }, []);

  // Measure the auth buttons container so the robot docks accurately right beneath it
  const measureAuthDock = useCallback(() => {
    const el = authTargetRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const botWidth = 74;
    const desiredLeft = Math.max(
      16,
      Math.min(window.innerWidth - botWidth - 18, rect.left + rect.width / 2 - botWidth / 2),
    );
    const desiredTop = Math.max(78, Math.min(window.innerHeight - 130, rect.bottom + 14));
    setDockPos({ top: desiredTop, left: desiredLeft, ready: true });
  }, [authTargetRef]);

  useEffect(() => {
    if (stage !== "auth") return;
    const raf = window.requestAnimationFrame(measureAuthDock);
    const bar = authTargetRef.current?.parentElement;
    const observer = new ResizeObserver(measureAuthDock);
    if (bar) observer.observe(bar);
    window.addEventListener("resize", measureAuthDock);

    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", measureAuthDock);

    };
  }, [stage, measureAuthDock, authTargetRef]);

  // Escape key closes back to idle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && stage !== "idle") {
        setStage("idle");
        onHighlightAuth(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, onHighlightAuth]);

  const scrollToSection = useCallback((targetId: string) => {
    if (targetId === "top-auth") {
      window.scrollTo({ top: 0, behavior: "auto" });
      return;
    }
    const el = document.getElementById(targetId);
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY - (targetId === "preview-card" ? 132 : 96);
    window.scrollTo({ top: Math.max(0, top), behavior: "auto" });
  }, []);

  const triggerWave = () => {
    setWaving(true);
    window.setTimeout(() => setWaving(false), 950);
  };

  const handleBotClick = () => {
    triggerWave();
    if (signedIn) {
      setStage(stage === "idle" ? "guide" : "idle");
      return;
    }
    if (stage === "idle") {
      measureAuthDock();
      setStage("auth");
      onHighlightAuth(true);
      window.scrollTo({ top: 0, behavior: "auto" });
      window.setTimeout(measureAuthDock, 180);
      return;
    }
    if (stage === "auth") {
      setStage("guide");
      setTourIndex(0);
      onHighlightAuth(false);
      scrollToSection(TOUR_STEPS[0].targetId);
      return;
    }
    // Clicking robot while tour is open closes back to idle
    setStage("idle");
    onHighlightAuth(false);
  };

  const openGuideFromCard = () => {
    triggerWave();
    setStage("guide");
    setTourIndex(0);
    onHighlightAuth(false);
    scrollToSection(TOUR_STEPS[0].targetId);
  };

  const jumpToAuth = () => {
    triggerWave();
    setStage("auth");
    onHighlightAuth(true);
    window.scrollTo({ top: 0, behavior: "auto" });
    window.setTimeout(measureAuthDock, 180);
  };

  const goStep = (next: number) => {
    const clamped = Math.max(0, Math.min(TOUR_STEPS.length - 1, next));
    setTourIndex(clamped);
    const step = TOUR_STEPS[clamped];
    onHighlightAuth(Boolean(step.highlightAuth));
    scrollToSection(step.targetId);
  };

  const closeAll = () => {
    setStage("idle");
    onHighlightAuth(false);
    robotRef.current?.focus({ preventScroll: true });
  };

  const activeStep = TOUR_STEPS[tourIndex];
  const eyeOffsetY = reduced ? 0 : stage === "auth" ? -2 : gaze;

  return (
    <>
      <motion.div className="pointer-events-none fixed top-0 left-0 z-40 w-20 origin-top-left"
        style={{ x, y, scale }} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
        <div className="relative">
          {/* The clickable robot button */}
          <motion.button
            type="button"
            ref={robotRef}
            onClick={handleBotClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            whileHover={{ scale: 1.08, y: -4 }}
            whileTap={{ scale: 0.93 }}
            style={{ rotate: stage === "idle" && !reduced ? tilt : 0 }}
            aria-label={
              stage === "idle"
                ? signedIn ? "Guide bot: show dashboard shortcut" : "Guide bot: click to highlight Log in and Sign up"
                : stage === "auth"
                  ? "Guide bot: click again for a guided tour of Antarवार्ता"
                  : "Close website guide"
            }
            aria-expanded={stage !== "idle"}
            className="coach-control pointer-events-auto group relative cursor-pointer block w-full rounded-full focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent"
          >
            {/* Subtle warm pulse halo when waiting on auth buttons */}
            {stage === "auth" ? (
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 -z-10 rounded-full bg-gold/25 blur-md"
                animate={{ scale: [0.9, 1.18, 0.9], opacity: [0.5, 0.9, 0.5] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
              />
            ) : null}

            <motion.div
              animate={{ y: reduced ? 0 : [0, -2, 0] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
            >
              <CoachBotSvg
                stage={stage}
                eyeOffsetY={eyeOffsetY}
                gauge={gauge}
                hovered={hovered}
                blink={blink}
                waving={waving}
              />
            </motion.div>

          </motion.button>
        </div>
      </motion.div>

      {/* STAGE 1 POPUP: Docked pointer bubble explaining Log in / Sign up */}
      <AnimatePresence>
        {stage === "auth" ? (
          <motion.div
            key="auth-bubble"
            role="dialog"
            aria-label="Start here"
            initial={{ opacity: 0, y: -10, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.94 }}
            transition={BANG_SPRING}
            style={
              !isMobile && dockPos.ready
                ? {
                    top: dockPos.top + 92,
                    left: Math.max(16, Math.min(window.innerWidth - 316, dockPos.left - 190)),
                  }
                : undefined
            }
            className={cn(
              "fixed z-40 max-h-[calc(100dvh-190px)] overflow-auto w-[min(300px,calc(100vw-32px))] rounded-2xl border border-line-strong bg-surface p-4 shadow-pop",
              isMobile ? "top-[176px] right-4" : "",
            )}
          >
            {/* Little top pointer triangle toward the buttons / bot */}
            <div className="mb-1.5 flex items-start justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-bold text-gold">
                <span className="size-1.5 rounded-full bg-gold" /> Step 1 of 2
              </span>
              <button
                type="button"
                onClick={closeAll}
                className="grid size-6 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-ink"
                aria-label="Dismiss guide"
              >
                <IconX size={14} />
              </button>
            </div>
            <h3 className="font-display text-lg leading-snug tracking-tight">Start right here</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              <span className="lg:hidden">Open the highlighted menu to log in or sign up. </span>
              <span className="hidden lg:inline">Use the highlighted buttons to log in or sign up. </span>
              Want a quick tour first?
            </p>
            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={openGuideFromCard}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-accent-ink shadow-[0_6px_14px_-6px_var(--accent)] transition-transform hover:bg-accent-hover active:scale-[0.97]"
              >
                Take the tour <IconArrowRight size={14} />
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {stage === "guide" && signedIn && (
          <motion.aside
            key="dashboard-shortcut"
            role="dialog"
            aria-label="Dashboard shortcut"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="fixed right-4 bottom-28 z-40 max-h-[calc(100dvh-8rem)] w-[min(320px,calc(100vw-32px))] overflow-y-auto rounded-3xl rounded-br-md border border-line bg-surface p-5 shadow-pop"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xl">Ready to practice?</h3>
              <button type="button" onClick={closeAll} aria-label="Dismiss guide"
                className="-mr-2 grid size-10 place-items-center rounded-full text-muted hover:bg-surface-2">
                <IconX size={18} />
              </button>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              Open your dashboard to resume an interview or start a new one.
            </p>
            <Link href="/dashboard" className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full bg-accent px-4 font-semibold text-white hover:bg-accent-hover">
              Go to dashboard <IconArrowRight size={16} />
            </Link>
          </motion.aside>
        )}
        {stage === "guide" && !signedIn ? (
          <motion.aside
            key="guide-panel"
            role="dialog"
            aria-label="Guided tour of Antarवार्ता"
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.95 }}
            transition={BANG_SPRING}
            className="tour-panel fixed max-h-[calc(100dvh-12rem)] overflow-y-auto right-4 bottom-28 z-40 w-[min(360px,calc(100vw-32px))] overflow-x-hidden rounded-3xl border border-line-strong bg-surface shadow-pop sm:right-6 sm:bottom-28"
          >
            {/* Top accent progress strip */}
            <div className="h-1 w-full bg-surface-2">
              <motion.div
                className="h-full bg-gradient-to-r from-accent to-gold"
                animate={{ width: `${((tourIndex + 1) / TOUR_STEPS.length) * 100}%` }}
                transition={{ duration: 0.35, ease: "easeOut" }}
              />
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold tracking-wider text-accent uppercase">
                  {activeStep.eyebrow}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={jumpToAuth}
                    className="rounded-lg px-2 py-1 text-[11px] font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink"
                  >
                    Log in / Sign up
                  </button>
                  <button
                    type="button"
                    onClick={closeAll}
                    className="grid size-7 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-ink"
                    aria-label="Close tour"
                  >
                    <IconX size={15} />
                  </button>
                </div>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeStep.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.22 }}
                  className="mt-2.5"
                >
                  <h3 className="font-display text-xl leading-snug tracking-tight text-ink">
                    {activeStep.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{activeStep.body}</p>

                  {activeStep.highlightAuth ? (
                    <div className="mt-4 flex gap-2">
                      <Link
                        href="/register"
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-accent-ink shadow-[0_6px_16px_-6px_var(--accent)] hover:bg-accent-hover"
                      >
                        Sign up <IconArrowRight size={15} />
                      </Link>
                      <Link
                        href="/login"
                        className="inline-flex h-10 items-center justify-center rounded-xl border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-2"
                      >
                        Log in
                      </Link>
                    </div>
                  ) : null}
                </motion.div>
              </AnimatePresence>

              {/* Controls footer */}
              <div className="mt-5 flex items-center justify-between border-t border-line pt-3.5">
                <div className="flex items-center gap-1.5" role="tablist" aria-label="Tour steps">
                  {TOUR_STEPS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === tourIndex}
                      aria-label={`Go to step ${idx + 1}: ${s.title}`}
                      onClick={() => goStep(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all",
                        idx === tourIndex ? "w-5 bg-accent" : "w-1.5 bg-line-strong hover:bg-subtle",
                      )}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={tourIndex === 0}
                    onClick={() => goStep(tourIndex - 1)}
                    className="grid size-8 place-items-center rounded-lg border border-line text-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:opacity-35"
                    aria-label="Previous step"
                  >
                    <IconChevronLeft size={16} />
                  </button>
                  {tourIndex < TOUR_STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => goStep(tourIndex + 1)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-surface-2 px-3 text-xs font-semibold text-ink transition-colors hover:bg-accent-soft hover:text-accent"
                    >
                      Next <IconChevronRight size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={closeAll}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-accent px-3 text-xs font-semibold text-accent-ink hover:bg-accent-hover"
                    >
                      Done
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>
    </>
  );
}
