"use client";

import { useEffect, useRef, useState } from "react";
import { type MotionStyle, motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { StudioBackdrop, Fold, StudioScore, OpeningSkeleton } from "./StudioMotion";
import { GuideRobot } from "@/components/landing/GuideRobot";
import { Logo } from "@/components/Logo";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Menu, MenuTrigger } from "@/components/ui/Menu";
import {
  IconArrowRight,
  IconChart,
  IconCheck,
  IconLightbulb,
  IconMessage,
  IconSparkles,
  IconTarget,
} from "@/components/icons";
import {
  BANG_SPRING,
  BangReveal,

  ScrollParallax,
  ScrollProgressBar,
  ScrollTrackLine,
  TactileCard,
} from "@/components/motion/MotionPrimitives";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { Sparkline } from "@/components/ui/Score";
import { SkeletonFeedbackCard, SkeletonPreviewCard } from "@/components/ui/Spinner";
import { cn } from "@/lib/utils";

type RoleSample = {
  id: string;
  tab: string;
  roleLabel: string;
  stepText: string;
  question: string;
  draft: string;
  score: number;
  verdict: string;
  strength: string;
  improvement: string;
};

const ROLE_SAMPLES: RoleSample[] = [
  {
    id: "backend",
    tab: "Backend",
    roleLabel: "Senior Backend Engineer",
    stepText: "QUESTION 2 OF 5",
    question: "Tell me about a time you had to scale a service under a tight deadline.",
    draft:
      "Our checkout API jumped from 200 to 3,000 req/s before a seasonal launch. I profiled the hot database queries, added a read-through Redis cache, and cut p95 latency by 62%…",
    score: 8,
    verdict: "Strong, well-structured answer",
    strength: "Clear metrics and a concrete technical approach.",
    improvement: "Close with what you’d monitor or change earlier next time.",
  },
  {
    id: "pm",
    tab: "Product",
    roleLabel: "Product Manager",
    stepText: "QUESTION 3 OF 5",
    question: "How do you decide what to cut when engineering capacity drops halfway through a quarter?",
    draft:
      "I pull the team back to the single metric tied to the launch goal, protect core user flows, and move edge-case automation to phase two with explicit rollback criteria…",
    score: 9,
    verdict: "Sharp prioritization and trade-offs",
    strength: "Anchored decisions to an outcome instead of stakeholder noise.",
    improvement: "Briefly note how you communicated the trade-off to leadership.",
  },
  {
    id: "frontend",
    tab: "Frontend",
    roleLabel: "Frontend Engineer",
    stepText: "QUESTION 1 OF 5",
    question: "Walk me through diagnosing a sluggish interaction in a large React application.",
    draft:
      "I start in the browser Performance panel to separate layout thrash from JS render time, inspect unnecessary context re-renders in React DevTools, and split heavy client bundles…",
    score: 8,
    verdict: "Practical, methodical debugging",
    strength: "Measures before optimizing instead of guessing.",
    improvement: "Mention a real user-facing metric like INP to finish strong.",
  },
];

type DraftComparison = {
  id: "before" | "after";
  label: string;
  answer: string;
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
};

const DRAFT_COMPARISON: Record<"before" | "after", DraftComparison> = {
  before: {
    id: "before",
    label: "First draft",
    answer:
      "In my last role the site got really slow before a big sale. I worked with the team to fix the slow database queries and add caching, and after that things were much faster for customers.",
    score: 5,
    summary: "Right direction, but too vague to stand out in a final round.",
    strengths: [
      "Identifies a real performance bottleneck",
      "Shows teamwork to ship a fix under pressure",
    ],
    improvements: [
      "Add numbers — how slow was it before and after?",
      "Clarify your exact technical role versus the team’s",
    ],
  },
  after: {
    id: "after",
    label: "Revised draft",
    answer:
      "Ahead of our holiday launch, checkout latency climbed past 1.8s at 3,000 req/s. I traced the spike to an N+1 query in order lookup, added a short-TTL read-through cache, and dropped p95 latency to 410ms with zero failed checkouts.",
    score: 8,
    summary: "Specific, measurable, and easy for a hiring manager to remember.",
    strengths: [
      "Quantified impact: 1.8s down to 410ms at 3,000 req/s",
      "Clear personal ownership from diagnosis to verification",
    ],
    improvements: [
      "Add one line on the follow-up alert you put in place afterward",
    ],
  },
};

const STEPS = [
  {
    num: "01",
    title: "Set up a session",
    body: "Tell us the role you're interviewing for, a focus topic, and your target difficulty.",
    detail: "Entry · Mid · Senior",
  },
  {
    num: "02",
    title: "Answer the questions",
    body: "Work through each prompt at your own pace. Save drafts and come back whenever you're ready.",
    detail: "Draft & rewrite freely",
  },
  {
    num: "03",
    title: "Review and improve",
    body: "Get a clear 0–10 score, strengths, and concrete next steps—then revise and re-evaluate.",
    detail: "Track score trends",
  },
];

const SCORE_TREND = [4, 5, 5, 6, 7, 8, 9];

const sections = [
  { href: "#sample", label: "Try a question" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
];

export function LandingExperience() {
  const { status } = useAuth();
  const router = useRouter();
  const guest = status === "anonymous";
  const signedIn = status === "authenticated";
  const actions = signedIn
    ? [{ href: "/dashboard", label: "Back to interview" }]
    : guest ? [{ href: "/login", label: "Log in" }, { href: "/register", label: "Sign up" }] : [];
  const robotRef = useRef<HTMLButtonElement>(null);
  const authTargetRef = useRef<HTMLDivElement>(null);
  const [highlightAuth, setHighlightAuth] = useState(false);
  const reduced = useReducedMotion();

  // Interactive role preview with real shimmer skeleton transition
  const [activeRoleIdx, setActiveRoleIdx] = useState(0);
  const [previewLoading, setPreviewLoading] = useState(false);
  const previewTimerRef = useRef<number | null>(null);

  // Interactive draft comparison with shimmer skeleton transition
  const [draftMode, setDraftMode] = useState<"before" | "after">("after");
  const [draftLoading, setDraftLoading] = useState(false);
  const draftTimerRef = useRef<number | null>(null);

  const { scrollY } = useScroll();
  const collapse = useTransform(scrollY, [0, 180], [0, 1]);
  const smoothCollapse = useSpring(collapse, { stiffness: 210, damping: 30 });

  useEffect(() => {
    return () => {
      if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
      if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    };
  }, []);

  const handleRoleSwitch = (idx: number) => {
    if (idx === activeRoleIdx) return;
    setActiveRoleIdx(idx);
    setPreviewLoading(true);
    if (previewTimerRef.current) window.clearTimeout(previewTimerRef.current);
    previewTimerRef.current = window.setTimeout(() => {
      setPreviewLoading(false);
    }, 420);
  };

  const handleDraftSwitch = (mode: "before" | "after") => {
    if (mode === draftMode) return;
    setDraftMode(mode);
    setDraftLoading(true);
    if (draftTimerRef.current) window.clearTimeout(draftTimerRef.current);
    draftTimerRef.current = window.setTimeout(() => {
      setDraftLoading(false);
    }, 380);
  };

  const sample = ROLE_SAMPLES[activeRoleIdx];
  const activeDraft = DRAFT_COMPARISON[draftMode];

  return (
    <div id="top" tabIndex={-1} className="studio relative min-h-screen overflow-x-clip">
      <StudioBackdrop />
      <OpeningSkeleton />
      <ScrollProgressBar />

      <header className="studio-header">
        <motion.div className="studio-nav" style={{ "--compact": reduced ? collapse : smoothCollapse } as MotionStyle}>
          <Logo />
          <nav aria-label="Explore" className="hidden font-semibold lg:flex">
            {sections.map(({ href, label }) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div
            ref={authTargetRef}
            className={cn(
              "studio-auth relative flex items-center gap-2 rounded-full p-1 transition-all duration-300",
              highlightAuth ? "auth-spotlight bg-surface/95" : "",
            )}
          >
            {highlightAuth ? (
              <motion.span
                initial={{ opacity: 0, y: -6, scale: 0.9 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={BANG_SPRING}
                className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 rounded-full bg-gold px-2 py-0.5 text-[9px] font-bold tracking-wider text-white uppercase shadow-sm"
              >
                Start here
              </motion.span>
            ) : null}
            <div className="lg:hidden">
              <Menu
                label="Navigation menu"
                trigger={<MenuTrigger />}
                items={[...actions, ...sections].map(({ href, label }) => ({
                  label,
                  onSelect: () => router.push(href),
                }))}
              />
            </div>
            <div className="hidden items-center gap-2 lg:flex">
            {signedIn ? (
              <ButtonLink href="/dashboard" size="sm">Back to interview</ButtonLink>
            ) : guest ? (
            <>
            <ButtonLink href="/login" variant="ghost" size="sm" className="cloud-login">
              <svg viewBox="0 0 104 52" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="login-sky" x2="0" y2="1">
                    <stop stopColor="#fff" />
                    <stop offset="1" stopColor="#cde4ff" />
                  </linearGradient>
                </defs>
                <path d="M20 47C-3 47-3 20 15 19Q19 5 33 11C41-2 63-2 70 12Q86 6 90 21C107 23 105 47 86 47Q77 52 68 47Q52 54 37 47Q27 52 20 47Z" />
                <path d="M12 31q1-7 9-7 2-10 13-8" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <span>Log in</span>
            </ButtonLink>
            <ButtonLink href="/register" size="sm" className="h-9 px-3.5 sm:h-10 sm:px-4">
              Sign up
            </ButtonLink>
            </>
            ) : null}
            </div>
          </div>
        </motion.div>
      </header>

      <main className="relative">
        {/* ---- HERO ---------------------------------------------------------- */}
        <section id="hero" className="studio-hero mx-auto max-w-6xl px-5 sm:px-6">
          <div>
            <p className="studio-label"><i /><span className="type-coach">AI interview coach</span></p>
            <h1>
              {["Practice today.", "Own the", "interview."].map((line, index) => (
                <motion.span key={line} initial={{ y: 30, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }} transition={{ duration: .65, ease: [0.22, 1, 0.36, 1], delay: reduced ? 0 : .48 + index * .08 }}>
                  {line}
                </motion.span>
              ))}
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-muted sm:text-xl">
              Rehearse questions for your target role. Get AI feedback on each answer, then try again with a clearer story.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-5">
              {status !== "loading" && (
                <ButtonLink href={signedIn ? "/dashboard" : "/register"} size="lg">
                  {signedIn ? "Back to interview" : "Start practicing"} <IconArrowRight size={18} />
                </ButtonLink>
              )}
              <a href="#sample" className="inline-flex items-center gap-2 font-semibold">
                See an example <span aria-hidden="true">&#8595;</span>
              </a>
            </div>
          </div>
          <div className="orbit">
            <div id="coach-home" />
            <span aria-hidden="true" className="star">&#10022;</span>
            <span aria-hidden="true" className="star small">&#10022;</span>
            {guest && <button className="invite" type="button" onClick={() => {
              robotRef.current?.focus({ preventScroll: true });
              robotRef.current?.click();
            }}>Hi, click me!</button>}
          </div>
        </section>

        <Fold id="sample" className="studio-sheet">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 sm:px-6 lg:grid-cols-[.85fr_1.15fr]">
            <BangReveal bang>
              <p className="studio-label">01 / Practice room</p>
              <h2 className="mt-5 font-display text-5xl tracking-tight">What makes a strong answer?</h2>
              <p className="mt-5 max-w-sm text-lg text-muted">
                Pick a role to see a sample question, a candidate&#39;s answer and the feedback that earned their score.
              </p>
            </BangReveal>
          {/* Interactive Preview Card with Parallax & Shimmer Skeleton */}
          <ScrollParallax offset={22} tilt={1.1} className="relative">
            <div id="preview-card" className="relative">
              <div className="absolute -inset-5 -z-10 rounded-[2.25rem] bg-accent/10 blur-2xl" aria-hidden="true" />

              {/* Role switcher tabs */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold tracking-wider text-subtle uppercase">
                  Try a sample role
                </span>
                <div
                  className="inline-flex rounded-xl border border-line bg-surface/90 p-1 shadow-card backdrop-blur"
                  role="tablist"
                  aria-label="Preview role selector"
                >
                  {ROLE_SAMPLES.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeRoleIdx}
                      onClick={() => handleRoleSwitch(idx)}
                      className={cn(
                        "relative rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
                        idx === activeRoleIdx ? "text-accent-ink" : "text-muted hover:text-ink",
                      )}
                    >
                      {idx === activeRoleIdx ? (
                        <motion.span
                          layoutId="role-pill"
                          transition={BANG_SPRING}
                          className="absolute inset-0 -z-10 rounded-lg bg-accent shadow-sm"
                        />
                      ) : null}
                      {item.tab}
                    </button>
                  ))}
                </div>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 24, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ ...BANG_SPRING, delay: 0.18 }}
                className="min-h-[330px] rounded-3xl border border-line bg-surface p-6 shadow-pop"
              >
                <div className="relative" aria-busy={previewLoading}>
                  {previewLoading && (
                    <div className="absolute inset-0 overflow-hidden">
                      <SkeletonPreviewCard />
                    </div>
                  )}
                  <div className={previewLoading ? "invisible" : ""}>
                    <motion.div
                      key={previewLoading ? "loading" : sample.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={BANG_SPRING}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-subtle">
                        <span>{sample.stepText}</span>
                        <Badge tone="accent">{sample.roleLabel}</Badge>
                      </div>
                      <p className="mt-3 font-display text-xl leading-snug text-ink">{sample.question}</p>
                      <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4 text-sm leading-relaxed text-muted">
                        {sample.draft}
                      </div>
                      <div className="mt-5 flex items-center gap-4 rounded-2xl border border-line p-4 sm:gap-5">
                        <StudioScore score={sample.score} size={76} stroke={7} />
                        <div className="space-y-1.5 text-sm">
                          <p className="font-semibold text-ink">{sample.verdict}</p>
                          <p className="text-muted">
                            <span className="font-semibold text-great">+</span> {sample.strength}
                          </p>
                          <p className="text-muted">
                            <span className="font-semibold text-fair">→</span> {sample.improvement}
                          </p>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </motion.div>

              {/* Subtle floating caption badge */}
              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ ...BANG_SPRING, delay: 0.55 }}
                className="mt-3 flex justify-end sm:mt-0 sm:pointer-events-none sm:absolute sm:-bottom-5 sm:-left-6"
              >
                <div className="inline-flex items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink shadow-card">
                  <span className="grid size-6 place-items-center rounded-lg bg-accent-soft text-accent">
                    <IconTarget size={13} />
                  </span>
                  <span>Actionable feedback on every rewrite</span>
                </div>
              </motion.div>
            </div>
          </ScrollParallax>
          </div>
        </Fold>

        {/* ---- FEATURES BENTO ------------------------------------------------ */}
        <Fold id="features" className="studio-sheet">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <BangReveal direction="up" className="max-w-2xl">
              <p className="text-xs font-bold tracking-wider text-accent uppercase">Inside Antarवार्ता</p>
              <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">
                Built for real prep, not gimmick scores.
              </h2>
              <p className="mt-3 text-lg text-muted">
                Every feature stays out of your way so you can focus on framing sharper stories and stronger answers.
              </p>
            </BangReveal>

            <div className="mt-12 grid gap-5 lg:grid-cols-12">
              <BangReveal bang delay={0.04} className="lg:col-span-5">
                <TactileCard className="flex h-full flex-col justify-between p-7">
                  <div>
                    <div className="mb-5 grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
                      <IconSparkles />
                    </div>
                    <h3 className="font-display text-2xl tracking-tight">Questions tailored to you</h3>
                    <p className="mt-2.5 leading-relaxed text-muted">
                      Pick your exact role, focus topic, and difficulty level. Get realistic prompts a hiring manager
                      would actually ask—never generic flashcards.
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-2">
                    <Badge tone="accent">Senior Backend</Badge>
                    <Badge tone="gold">System Design</Badge>
                    <Badge>Mid-level Product</Badge>
                    <Badge>Behavioral</Badge>
                  </div>
                </TactileCard>
              </BangReveal>

              <BangReveal bang delay={0.12} className="lg:col-span-4">
                <TactileCard className="flex h-full flex-col justify-between p-7">
                  <div>
                    <div className="mb-5 grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
                      <IconMessage />
                    </div>
                    <h3 className="font-display text-2xl tracking-tight">Answer at your own pace</h3>
                    <p className="mt-2.5 leading-relaxed text-muted">
                      Draft, pause, rewrite, and save your responses privately. Every revised version can be
                      re-evaluated so you see concrete progress.
                    </p>
                  </div>
                  <div className="mt-6 rounded-xl border border-line bg-surface-2/70 p-3.5 text-xs text-muted">
                    <span className="font-semibold text-ink">Draft v1 → v2 saved</span>
                    <span className="mt-1 block text-subtle">Re-score anytime without losing your progress.</span>
                  </div>
                </TactileCard>
              </BangReveal>

              <BangReveal bang delay={0.2} className="lg:col-span-3">
                <TactileCard className="flex h-full flex-col justify-between p-7">
                  <div>
                    <div className="mb-5 grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
                      <IconChart />
                    </div>
                    <h3 className="font-display text-2xl tracking-tight">Watch scores climb</h3>
                    <p className="mt-2.5 leading-relaxed text-muted">
                      Track your average score across completed sessions right from your dashboard.
                    </p>
                  </div>
                  <div className="mt-6 rounded-xl border border-line bg-surface-2/60 p-3">
                    <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-subtle">
                      <span>Recent trend</span>
                      <span className="text-great">4 → 9</span>
                    </div>
                    <Sparkline values={SCORE_TREND} width={180} height={46} />
                  </div>
                </TactileCard>
              </BangReveal>
            </div>
          </div>
        </Fold>

        {/* ---- INTERACTIVE BEFORE / AFTER FEEDBACK --------------------------- */}
        <Fold id="revision" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <div className="grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr]">
            <BangReveal direction="right">
              <p className="text-xs font-bold tracking-wider text-accent uppercase">How feedback helps</p>
              <h2 className="mt-2 font-display text-4xl tracking-tight">
                See the jump from a rough draft to a clear answer.
              </h2>
              <p className="mt-4 leading-relaxed text-muted">
                Instead of vague encouragement, each evaluation breaks your answer into what worked and the exact gaps
                to tighten on your next try.
              </p>

              <div className="mt-7 inline-flex rounded-2xl border border-line bg-surface p-1.5 shadow-card" role="tablist">
                {(["before", "after"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={draftMode === mode}
                    onClick={() => handleDraftSwitch(mode)}
                    className={cn(
                      "relative rounded-xl px-4 py-2 text-sm font-semibold transition-colors",
                      draftMode === mode ? "text-accent-ink" : "text-muted hover:text-ink",
                    )}
                  >
                    {draftMode === mode ? (
                      <motion.span
                        layoutId="draft-pill"
                        transition={BANG_SPRING}
                        className="absolute inset-0 -z-10 rounded-xl bg-accent"
                      />
                    ) : null}
                    {mode === "before" ? "First draft · 5/10" : "Revised draft · 8/10"}
                  </button>
                ))}
              </div>
            </BangReveal>

            <BangReveal direction="left" bang>
              <div className="min-h-[340px] rounded-3xl border border-line bg-surface p-6 shadow-pop sm:p-7">
                <div className="relative" aria-busy={draftLoading}>
                  {draftLoading && (
                    <div className="absolute inset-0 overflow-hidden">
                      <SkeletonFeedbackCard />
                    </div>
                  )}
                  <div className={draftLoading ? "invisible" : ""}>
                    <motion.div
                      key={draftLoading ? "loading" : activeDraft.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={BANG_SPRING}
                      className="space-y-5"
                    >
                      <div className="rounded-2xl border border-line bg-surface-2/60 p-4 text-sm leading-relaxed text-ink">
                        <span className="mb-1.5 block text-[11px] font-bold tracking-wider text-subtle uppercase">
                          {activeDraft.label}
                        </span>
                        &ldquo;{activeDraft.answer}&rdquo;
                      </div>

                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                        <StudioScore score={activeDraft.score} size={82} stroke={8} />
                        <div>
                          <p className="text-xs font-bold tracking-wider text-subtle uppercase">Evaluation</p>
                          <p className="mt-1 text-base font-semibold text-ink">{activeDraft.summary}</p>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="rounded-2xl border border-line bg-surface-2/35 p-4">
                          <h4 className="flex items-center gap-2 text-xs font-bold text-ink uppercase">
                            <span className="grid size-5 place-items-center rounded-full bg-great/15 text-great">
                              <IconCheck size={12} />
                            </span>
                            What worked
                          </h4>
                          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
                            {activeDraft.strengths.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                        <div className="rounded-2xl border border-line bg-surface-2/35 p-4">
                          <h4 className="flex items-center gap-2 text-xs font-bold text-ink uppercase">
                            <span className="grid size-5 place-items-center rounded-full bg-fair/15 text-fair">
                              <IconLightbulb size={12} />
                            </span>
                            How to improve
                          </h4>
                          <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
                            {activeDraft.improvements.map((s) => (
                              <li key={s}>{s}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </BangReveal>
          </div>
        </Fold>

        {/* ---- HOW IT WORKS -------------------------------------------------- */}
        <Fold id="how-it-works" className="studio-sheet">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
            <BangReveal direction="up" className="text-center">
              <p className="text-xs font-bold tracking-wider text-accent uppercase">Simple workflow</p>
              <h2 className="mt-2 font-display text-4xl tracking-tight sm:text-5xl">How it works</h2>
            </BangReveal>

            <div className="mt-10 hidden md:block">
              <ScrollTrackLine />
            </div>

            <ol className="mt-8 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, i) => (
                <li key={step.num}>
                  <BangReveal bang delay={i * 0.1} className="h-full">
                    <TactileCard className="flex h-full flex-col p-6">
                      <div className="flex items-center justify-between">
                        <span className="font-display text-4xl text-accent/45">{step.num}</span>
                        <Badge tone="neutral">{step.detail}</Badge>
                      </div>
                      <h3 className="mt-4 text-lg font-semibold text-ink">{step.title}</h3>
                      <p className="mt-2 leading-relaxed text-muted">{step.body}</p>
                    </TactileCard>
                  </BangReveal>
                </li>
              ))}
            </ol>
          </div>
        </Fold>

        {/* ---- CLOSING CTA --------------------------------------------------- */}
        <Fold className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <BangReveal bang direction="pop">
            <div className="relative overflow-hidden rounded-[2rem] border border-line-strong bg-surface p-8 text-center shadow-pop sm:p-14">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-20 -right-20 size-64 rounded-full bg-accent/12 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 size-64 rounded-full bg-gold/14 blur-3xl"
              />

              <Badge tone="accent" className="mb-4">
                {signedIn ? "Your practice" : "Free to get started"}
              </Badge>
              <h2 className="mx-auto max-w-xl font-display text-4xl leading-[1.08] tracking-tight sm:text-5xl">
                Stop rehearsing in your head. Start practicing for real.
              </h2>
              <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
                Review saved sessions, compare revisions, and walk into your next interview with calm confidence.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                {signedIn ? (
                  <ButtonLink href="/dashboard" size="lg">Back to interview <IconArrowRight size={18} /></ButtonLink>
                ) : guest ? (
                <>
                <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={BANG_SPRING}>
                  <ButtonLink href="/register" size="lg">
                    Create your free account <IconArrowRight size={18} />
                  </ButtonLink>
                </motion.div>
                <motion.div whileHover={{ y: -2, scale: 1.02 }} whileTap={{ scale: 0.97 }} transition={BANG_SPRING}>
                  <ButtonLink href="/login" size="lg" variant="secondary">
                    Log in
                  </ButtonLink>
                </motion.div>
                </>
                ) : null}
              </div>
            </div>
          </BangReveal>
        </Fold>
      </main>

      <div className="relative flex justify-center py-8">
        <a href="#top" className="inline-flex items-center gap-2 rounded-full border border-line-strong bg-white px-5 py-3 font-semibold text-accent transition-colors hover:bg-accent-soft">
          Back to top <IconArrowRight className="-rotate-90" size={16} />
        </a>
      </div>

      {/* Scroll-reactive Guide Robot Companion */}
      {status !== "loading" && (
        <GuideRobot
          key={status}
          signedIn={signedIn}
          robotRef={robotRef}
          authTargetRef={authTargetRef}
          onHighlightAuth={setHighlightAuth}
        />
      )}
    </div>
  );
}
