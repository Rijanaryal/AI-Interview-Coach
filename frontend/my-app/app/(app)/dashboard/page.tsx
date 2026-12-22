"use client";

import { useCallback, useEffect, useState } from "react";
import { IconChart, IconCheck, IconClipboard, IconMessage, IconPlus, IconSearch, IconTarget } from "@/components/icons";
import { InterviewCard } from "@/components/interview/InterviewCard";
import { CoachBotSvg } from "@/components/CoachBotSvg";
import { NewInterviewModal } from "@/components/interview/NewInterviewModal";
import { Button } from "@/components/ui/Button";
import { Alert, EmptyState } from "@/components/ui/Card";
import styles from "./dashboard.module.css";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Sparkline } from "@/components/ui/Score";
import { Skeleton } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { api, errorMessage, type DashboardStats, type InterviewStatus, type InterviewSummary } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 12;
const FILTERS: { value: InterviewStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in_progress", label: "In progress" },
  { value: "pending", label: "Not started" },
  { value: "completed", label: "Completed" },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [items, setItems] = useState<InterviewSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<InterviewStatus | "all">("all");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [toDelete, setToDelete] = useState<InterviewSummary | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (offset = 0) => {
      const res = await api.listInterviews({
        limit: PAGE_SIZE,
        offset,
        status: filter === "all" ? undefined : filter,
        q: debouncedQuery || undefined,
      });
      setItems((prev) => (offset === 0 ? res.items : [...prev, ...res.items]));
      setTotal(res.total);
    },
    [filter, debouncedQuery],
  );

  useEffect(() => {
    let cancelled = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show loading state while refetching
    setLoading(true);
    Promise.all([load(0), api.stats().then((s) => !cancelled && setStats(s))])
      .catch((err) => !cancelled && setError(errorMessage(err, "Could not load your interviews.")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [load]);

  async function loadMore() {
    setLoadingMore(true);
    try {
      await load(items.length);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    try {
      await api.deleteInterview(toDelete.id);
      setItems((prev) => prev.filter((i) => i.id !== toDelete.id));
      setTotal((t) => t - 1);
      api.stats().then(setStats).catch(() => {});
      toast.success("Interview deleted.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the interview."));
    }
  }

  const firstName = user?.name.split(" ")[0] ?? "";
  const isFiltered = filter !== "all" || debouncedQuery !== "";

  return (
    <div className="animate-rise">
      <div className={cn(styles.welcome, "flex flex-col justify-between gap-3 rounded-3xl p-5 text-white sm:flex-row sm:items-center sm:px-8 sm:py-6")}>
        <div className="min-w-0 wrap-anywhere">
          <p className="font-semibold text-blue-100">{greeting()},</p>
          <h1 className="mt-1 font-display text-4xl tracking-tight sm:text-5xl">{firstName || "there"}</h1>
        </div>
        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
          <Button size="lg" variant="secondary" className={cn(styles.create, "flex-1 sm:flex-none")} onClick={() => setCreating(true)}>
            <IconPlus size={18} /> New interview
          </Button>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label="Open interview guide"
            onClick={() => setGuideOpen(true)}
            className="group flex shrink-0 flex-col items-center rounded-2xl px-1 text-xs font-semibold text-white hover:bg-white/15"
          >
            <span className="w-14 motion-safe:transition-transform motion-safe:group-hover:-translate-y-1 sm:w-16">
              <CoachBotSvg stage="idle" eyeOffsetY={0} gauge={40} hovered={false} blink={false} waving={false} />
            </span>
            Guide
          </button>
        </div>
      </div>

      <Modal
        open={guideOpen}
        onClose={() => setGuideOpen(false)}
        title="How to practice"
        size="sm"
        footer={
          <Button onClick={() => {
            setGuideOpen(false);
            setCreating(true);
          }}>
            <IconPlus size={16} /> New interview
          </Button>
        }
      >
        <ol className="list-decimal space-y-3 pl-5 text-sm leading-relaxed text-muted marker:font-bold marker:text-accent">
          <li>Choose a role, focus area, and difficulty for your interview.</li>
          <li>Generate practice questions or add your own.</li>
          <li>Write an answer and request feedback. Revise your answer and try again.</li>
        </ol>
        <p className="mt-5 rounded-xl bg-surface-2 p-3 text-sm">
          To resume a session, open its card under <strong>Your interviews</strong>.
        </p>
      </Modal>

      <section className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Your stats">
        <StatCard tone="blue" icon={<IconClipboard />} label="Interviews" value={stats?.total_interviews} />
        <StatCard tone="teal" icon={<IconCheck />} label="Completed" value={stats?.completed_interviews} />
        <StatCard tone="violet" icon={<IconMessage />} label="Answers given" value={stats?.questions_answered} />
        <StatCard tone="orange" icon={<IconTarget />} label="Avg. score" value={stats?.average_score} scores={stats?.recent_scores} />
      </section>

      <section className="mt-12">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="font-display text-3xl tracking-tight">Your interviews</h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="grid grid-cols-2 gap-1 rounded-xl border border-white bg-white/80 p-1 shadow-card min-[400px]:flex" role="tablist">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  role="tab"
                  aria-selected={filter === f.value}
                  onClick={() => setFilter(f.value)}
                  className={cn(
                    "h-10 rounded-lg px-3 text-sm font-semibold whitespace-nowrap transition-colors sm:h-8",
                    filter === f.value ? "bg-linear-to-r from-blue-700 to-indigo-700 text-white shadow-sm" : "text-muted hover:bg-accent-soft hover:text-ink",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <label className="relative">
              <span className="sr-only">Search interviews</span>
              <IconSearch size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-subtle" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                className="h-10 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-9 text-sm focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none sm:w-52"
              />
            </label>
          </div>
        </div>

        {error ? <Alert className="mt-6">{error}</Alert> : null}

        <div className="mt-6">
          {loading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-56" />
              ))}
            </div>
          ) : items.length === 0 ? (
            isFiltered ? (
              <EmptyState icon={<IconSearch />} title="No matches" description="Try a different search or filter." />
            ) : (
              <EmptyState
                icon={<IconChart />}
                title="Start your first practice interview"
                description="Choose a role and we'll generate realistic questions. Answer them and get instant feedback."
                action={
                  <Button onClick={() => setCreating(true)}>
                    <IconPlus size={16} /> New interview
                  </Button>
                }
              />
            )
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((interview) => (
                  <InterviewCard key={interview.id} interview={interview} onDelete={() => setToDelete(interview)} />
                ))}
              </div>
              {items.length < total ? (
                <div className="mt-8 flex justify-center">
                  <Button variant="secondary" onClick={loadMore} loading={loadingMore}>
                    Load more
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </div>
      </section>

      <NewInterviewModal open={creating} onClose={() => setCreating(false)} />
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete this interview?"
        description={`“${toDelete?.title ?? ""}” and all of its answers and feedback will be permanently deleted.`}
        confirmLabel="Delete"
        destructive
      />
    </div>
  );
}

function StatCard({ tone, icon, label, value, scores }: {
  tone: "blue" | "teal" | "violet" | "orange";
  icon: React.ReactNode;
  label: string;
  value?: number | null;
  scores?: number[];
}) {
  return (
    <div className={cn(styles.stat, styles[tone], "rounded-2xl border border-white p-4 shadow-card sm:p-5")}>
      <div className="flex flex-col-reverse justify-between gap-2 text-sm font-semibold text-slate-700 sm:flex-row sm:items-center sm:text-base">
        {label}
        <span className={cn(styles.icon, "grid size-9 place-items-center rounded-xl text-white [&_svg]:size-5")}>{icon}</span>
      </div>
      {value === undefined ? (
        <Skeleton className="mt-3 h-9 w-12" />
      ) : (
        <div className="mt-2 flex items-end justify-between gap-1">
          <p className="font-display text-4xl tracking-tight tabular-nums">
            {value ?? "–"}
            {scores && <span className="ml-1 text-base text-slate-600">/10</span>}
          </p>
          {scores && <div className="hidden xl:block"><Sparkline values={scores} width={95} height={34} /></div>}
        </div>
      )}
    </div>
  );
}
