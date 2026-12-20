"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  IconArrowLeft,
  IconChevronLeft,
  IconChevronRight,
  IconFlag,
  IconMore,
  IconRotate,
  IconSparkles,
  IconTrash,
} from "@/components/icons";
import { FeedbackPanel } from "@/components/interview/FeedbackPanel";
import { AddQuestionModal, GenerateModal } from "@/components/interview/QuestionModals";
import { QuestionNav } from "@/components/interview/QuestionNav";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Alert, Badge, Card, EmptyState, ProgressBar, StatusBadge } from "@/components/ui/Card";
import { Menu } from "@/components/ui/Menu";
import { ConfirmDialog } from "@/components/ui/Modal";
import { ScoreChip, ScoreRing } from "@/components/ui/Score";
import { PageLoader, Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/Toast";
import { ApiError, api, errorMessage, type InterviewDetail, type Question } from "@/lib/api";
import { cn, timeAgo, wordCount } from "@/lib/utils";

const DIFFICULTY = { easy: "Entry level", medium: "Mid level", hard: "Senior level" } as const;
const draftKey = (id: number) => `ic:draft:${id}`;

export default function InterviewPage() {
  const params = useParams<{ id: string }>();
  const interviewId = Number(params.id);
  const router = useRouter();
  const toast = useToast();

  const [interview, setInterview] = useState<InterviewDetail | null>(null);
  const [loadError, setLoadError] = useState<{ status: number; message: string } | null>(null);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState<{ id: number; action: "save" | "evaluate" } | null>(null);
  const [modal, setModal] = useState<null | "generate" | "add" | "delete" | "deleteQuestion">(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // --- load -------------------------------------------------------------------
  useEffect(() => {
    if (!Number.isInteger(interviewId) || interviewId <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- invalid route param
      setLoadError({ status: 404, message: "Interview not found." });
      return;
    }
    let cancelled = false;
    api
      .getInterview(interviewId)
      .then((data) => {
        if (cancelled) return;
        setInterview(data);
        const restored: Record<number, string> = {};
        for (const q of data.questions) {
          restored[q.id] = window.localStorage.getItem(draftKey(q.id)) ?? q.answer?.content ?? "";
        }
        setDrafts(restored);
        const firstOpen = data.questions.find((q) => !q.feedback) ?? data.questions[0];
        setActiveId(firstOpen?.id ?? null);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError({
          status: err instanceof ApiError ? err.status : 0,
          message: errorMessage(err, "Could not load this interview."),
        });
      });
    return () => {
      cancelled = true;
    };
  }, [interviewId]);

  // --- derived ----------------------------------------------------------------
  const questions = useMemo(() => interview?.questions ?? [], [interview]);
  const activeIndex = questions.findIndex((q) => q.id === activeId);
  const active = activeIndex >= 0 ? questions[activeIndex] : null;
  const draft = active ? (drafts[active.id] ?? "") : "";

  const dirtyIds = useMemo(() => {
    const set = new Set<number>();
    for (const q of questions) {
      const d = drafts[q.id];
      if (d !== undefined && d.trim() !== (q.answer?.content ?? "").trim() && d.trim() !== "") set.add(q.id);
    }
    return set;
  }, [questions, drafts]);

  const answered = questions.filter((q) => q.answer).length;
  const scores = questions.map((q) => q.feedback?.score).filter((s): s is number => s != null);
  const average = scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null;

  // Warn before leaving with unsaved answers (drafts are also kept in localStorage).
  useEffect(() => {
    if (!dirtyIds.size) return;
    const handler = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirtyIds]);

  // --- mutations --------------------------------------------------------------
  const replaceQuestion = useCallback((updated: Question) => {
    setInterview((prev) =>
      prev ? { ...prev, questions: prev.questions.map((q) => (q.id === updated.id ? updated : q)) } : prev,
    );
  }, []);

  function setDraft(id: number, value: string) {
    setDrafts((prev) => ({ ...prev, [id]: value }));
    try {
      window.localStorage.setItem(draftKey(id), value);
    } catch {
      /* storage full or disabled */
    }
  }

  async function save(question: Question): Promise<Question | null> {
    const content = (drafts[question.id] ?? "").trim();
    if (!content) {
      toast.error("Write an answer first.");
      return null;
    }
    if (question.answer && content === question.answer.content.trim()) return question;
    const updated = await api.saveAnswer(interviewId, question.id, content);
    replaceQuestion(updated);
    window.localStorage.removeItem(draftKey(question.id));
    if (interview?.status === "pending") setInterview((p) => (p ? { ...p, status: "in_progress" } : p));
    return updated;
  }

  async function onSave() {
    if (!active) return;
    setBusy({ id: active.id, action: "save" });
    try {
      if (await save(active)) toast.success("Answer saved.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not save your answer."));
    } finally {
      setBusy(null);
    }
  }

  async function onEvaluate() {
    if (!active) return;
    setBusy({ id: active.id, action: "evaluate" });
    try {
      const saved = await save(active);
      if (!saved) return;
      replaceQuestion(await api.evaluate(interviewId, active.id));
    } catch (err) {
      toast.error(errorMessage(err, "Could not get feedback right now."));
    } finally {
      setBusy(null);
    }
  }

  async function setStatus(status: "completed" | "in_progress") {
    if (!interview) return;
    try {
      const updated = await api.updateInterview(interview.id, { status });
      setInterview((prev) => (prev ? { ...prev, status: updated.status, completed_at: updated.completed_at } : prev));
      toast.success(status === "completed" ? "Interview marked as complete." : "Interview reopened.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function deleteInterview() {
    try {
      await api.deleteInterview(interviewId);
      questions.forEach((q) => window.localStorage.removeItem(draftKey(q.id)));
      toast.success("Interview deleted.");
      router.replace("/dashboard");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the interview."));
    }
  }

  async function deleteActiveQuestion() {
    if (!active) return;
    try {
      await api.deleteQuestion(interviewId, active.id);
      window.localStorage.removeItem(draftKey(active.id));
      const remaining = questions.filter((q) => q.id !== active.id).map((q, i) => ({ ...q, order: i + 1 }));
      setInterview((prev) => (prev ? { ...prev, questions: remaining } : prev));
      setActiveId(remaining[Math.min(activeIndex, remaining.length - 1)]?.id ?? null);
      toast.success("Question removed.");
    } catch (err) {
      toast.error(errorMessage(err, "Could not delete the question."));
    }
  }

  function addQuestions(added: Question[]) {
    if (!added.length) return;
    setInterview((prev) =>
      prev
        ? {
            ...prev,
            status: prev.status === "pending" ? "in_progress" : prev.status,
            questions: [...prev.questions, ...added],
          }
        : prev,
    );
    setDrafts((prev) => ({ ...prev, ...Object.fromEntries(added.map((q) => [q.id, ""])) }));
    setActiveId(added[0].id);
    toast.success(added.length === 1 ? "Question added." : `${added.length} questions added.`);
  }

  function go(delta: number) {
    const next = questions[activeIndex + delta];
    if (next) {
      setActiveId(next.id);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  // --- render -----------------------------------------------------------------
  if (loadError) {
    return (
      <EmptyState
        className="mt-10"
        title={loadError.status === 404 ? "Interview not found" : "Something went wrong"}
        description={loadError.status === 404 ? "It may have been deleted, or the link is wrong." : loadError.message}
        action={<ButtonLink href="/dashboard">Back to dashboard</ButtonLink>}
      />
    );
  }
  if (!interview) return <PageLoader label="Loading interview…" />;

  const isBusy = busy?.id === active?.id;
  const completed = interview.status === "completed";

  return (
    <div className="animate-rise">
      <Link href="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-ink">
        <IconArrowLeft size={16} /> All interviews
      </Link>

      {/* Header */}
      <div className="mt-4 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={interview.status} />
            <Badge>{DIFFICULTY[interview.difficulty] ?? interview.difficulty}</Badge>
            {interview.topic ? <Badge>{interview.topic}</Badge> : null}
          </div>
          <h1 className="mt-3 font-display text-3xl tracking-tight break-words sm:text-4xl">{interview.title}</h1>
          {interview.role && interview.role !== interview.title ? (
            <p className="mt-1 text-muted">{interview.role}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {questions.length > 0 && !completed ? (
            <Button variant="secondary" onClick={() => setStatus("completed")} disabled={answered === 0}>
              <IconFlag size={16} /> Finish
            </Button>
          ) : null}
          <Button variant="secondary" onClick={() => setModal("generate")}>
            <IconSparkles size={16} /> {questions.length ? "More questions" : "Generate"}
          </Button>
          <Menu
            label="Interview actions"
            trigger={
              <span className="grid size-10 place-items-center rounded-xl border border-line-strong bg-surface text-muted hover:bg-surface-2 hover:text-ink">
                <IconMore />
              </span>
            }
            items={[
              ...(completed
                ? [{ label: "Reopen interview", icon: <IconRotate size={16} />, onSelect: () => setStatus("in_progress") }]
                : []),
              { label: "Delete interview", icon: <IconTrash size={16} />, onSelect: () => setModal("delete"), destructive: true },
            ]}
          />
        </div>
      </div>

      {questions.length > 0 ? (
        <div className="mt-6 flex items-center gap-4">
          <ProgressBar value={answered} max={questions.length} className="flex-1" />
          <span className="shrink-0 text-sm font-semibold text-muted tabular-nums">
            {answered}/{questions.length} answered
          </span>
        </div>
      ) : null}

      {completed ? <Summary questions={questions} average={average} onSelect={setActiveId} completedAt={interview.completed_at} /> : null}

      {/* Body */}
      {questions.length === 0 ? (
        <EmptyState
          className="mt-8"
          icon={<IconSparkles />}
          title="No questions yet"
          description="Generate questions tailored to this role, or add your own."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => setModal("generate")}>
                <IconSparkles size={16} /> Generate questions
              </Button>
              <Button variant="secondary" onClick={() => setModal("add")}>
                Add my own
              </Button>
            </div>
          }
        />
      ) : (
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[300px_1fr]">
          <div className="lg:sticky lg:top-24">
            <QuestionNav
              questions={questions}
              activeId={activeId}
              dirtyIds={dirtyIds}
              onSelect={setActiveId}
              onAdd={() => setModal("add")}
            />
          </div>

          {active ? (
            <div key={active.id} className="grid animate-rise gap-5">
              <Card className="p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs font-semibold tracking-wider text-subtle uppercase">
                    Question {activeIndex + 1} of {questions.length}
                  </p>
                  <button
                    type="button"
                    onClick={() => setModal("deleteQuestion")}
                    className="grid size-8 place-items-center rounded-lg text-subtle transition-colors hover:bg-danger-soft hover:text-danger"
                    aria-label="Delete this question"
                    title="Delete this question"
                  >
                    <IconTrash size={16} />
                  </button>
                </div>
                <h2 className="mt-3 font-display text-2xl leading-snug tracking-tight sm:text-[1.7rem]">{active.content}</h2>

                <div className="mt-6">
                  <label htmlFor="answer" className="sr-only">
                    Your answer
                  </label>
                  <textarea
                    id="answer"
                    ref={textareaRef}
                    value={draft}
                    onChange={(e) => setDraft(active.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                        e.preventDefault();
                        onEvaluate();
                      }
                    }}
                    maxLength={8000}
                    disabled={isBusy}
                    placeholder="Type your answer as you'd say it out loud. Tip: use Situation → Task → Action → Result."
                    className="min-h-64 w-full resize-y rounded-xl border border-line-strong bg-surface px-4 py-3.5 leading-relaxed text-ink placeholder:text-subtle focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none disabled:opacity-70"
                  />
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-subtle">
                    <span className="tabular-nums">
                      {wordCount(draft)} words
                      {dirtyIds.has(active.id) ? (
                        <span className="ml-2 font-semibold text-fair">• Unsaved changes</span>
                      ) : active.answer ? (
                        <span className="ml-2">• Saved {timeAgo(active.answer.updated_at ?? active.answer.created_at)}</span>
                      ) : null}
                    </span>
                    <span className="hidden sm:inline">
                      <kbd className="rounded border border-line px-1 font-sans">Ctrl</kbd> +{" "}
                      <kbd className="rounded border border-line px-1 font-sans">Enter</kbd> to get feedback
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    variant="secondary"
                    onClick={onSave}
                    loading={isBusy && busy?.action === "save"}
                    disabled={isBusy || !draft.trim() || !dirtyIds.has(active.id)}
                  >
                    Save draft
                  </Button>
                  <Button onClick={onEvaluate} loading={isBusy && busy?.action === "evaluate"} disabled={isBusy || !draft.trim()}>
                    {!(isBusy && busy?.action === "evaluate") ? <IconSparkles size={16} /> : null}
                    {isBusy && busy?.action === "evaluate"
                      ? "Evaluating…"
                      : active.feedback && !dirtyIds.has(active.id)
                        ? "Re-evaluate"
                        : "Get feedback"}
                  </Button>
                </div>
              </Card>

              {isBusy && busy?.action === "evaluate" ? (
                <Card className="flex items-center gap-4 p-6 text-muted">
                  <Spinner className="text-accent" />
                  <p className="text-sm">Your coach is reviewing your answer. This usually takes a few seconds…</p>
                </Card>
              ) : active.feedback ? (
                <>
                  {dirtyIds.has(active.id) ? (
                    <Alert className="border-fair/30 bg-fair/10 text-fair">
                      You&apos;ve edited your answer since this feedback. Get feedback again to see an updated score.
                    </Alert>
                  ) : null}
                  <FeedbackPanel feedback={active.feedback} />
                </>
              ) : null}

              <div className="flex items-center justify-between">
                <Button variant="ghost" onClick={() => go(-1)} disabled={activeIndex <= 0}>
                  <IconChevronLeft size={18} /> Previous
                </Button>
                {activeIndex < questions.length - 1 ? (
                  <Button variant="ghost" onClick={() => go(1)}>
                    Next <IconChevronRight size={18} />
                  </Button>
                ) : !completed && answered > 0 ? (
                  <Button variant="ghost" onClick={() => setStatus("completed")}>
                    Finish interview <IconFlag size={16} />
                  </Button>
                ) : (
                  <span />
                )}
              </div>
            </div>
          ) : null}
        </div>
      )}

      <GenerateModal
        key={`gen-${modal === "generate"}`}
        open={modal === "generate"}
        onClose={() => setModal(null)}
        interview={interview}
        onGenerated={addQuestions}
      />
      <AddQuestionModal
        open={modal === "add"}
        onClose={() => setModal(null)}
        interviewId={interview.id}
        onAdded={(q) => addQuestions([q])}
      />
      <ConfirmDialog
        open={modal === "delete"}
        onClose={() => setModal(null)}
        onConfirm={deleteInterview}
        title="Delete this interview?"
        description="All questions, answers and feedback will be permanently deleted."
        confirmLabel="Delete interview"
        destructive
      />
      <ConfirmDialog
        open={modal === "deleteQuestion"}
        onClose={() => setModal(null)}
        onConfirm={deleteActiveQuestion}
        title="Delete this question?"
        description="Your answer and feedback for it will be removed too."
        confirmLabel="Delete question"
        destructive
      />
    </div>
  );
}

function Summary({
  questions,
  average,
  onSelect,
  completedAt,
}: {
  questions: Question[];
  average: number | null;
  onSelect: (id: number) => void;
  completedAt?: string | null;
}) {
  const unanswered = questions.filter((q) => !q.answer).length;
  const unscored = questions.filter((q) => q.answer && !q.feedback).length;
  return (
    <Card className="mt-6 overflow-hidden">
      <div className="flex flex-col gap-6 bg-accent-soft/60 p-6 sm:flex-row sm:items-center">
        <ScoreRing score={average == null ? null : Math.round(average)} size={104} stroke={9} />
        <div>
          <p className="text-xs font-semibold tracking-wider text-accent uppercase">Interview complete</p>
          <h2 className="mt-1 font-display text-3xl tracking-tight">
            {average == null ? "No scores yet" : `Average score ${average}/10`}
          </h2>
          <p className="mt-1 text-muted">
            {completedAt ? `Finished ${timeAgo(completedAt)}. ` : ""}
            {unanswered ? `${unanswered} unanswered. ` : ""}
            {unscored ? `${unscored} answer${unscored === 1 ? "" : "s"} without feedback. ` : ""}
            Click any question to review or improve it.
          </p>
        </div>
      </div>
      <ol className="divide-y divide-line">
        {questions.map((q, i) => (
          <li key={q.id}>
            <button
              type="button"
              onClick={() => onSelect(q.id)}
              className="flex w-full items-center gap-4 px-6 py-3 text-left transition-colors hover:bg-surface-2"
            >
              <span className="w-5 shrink-0 text-sm font-bold text-subtle tabular-nums">{i + 1}</span>
              <span className={cn("flex-1 truncate text-sm", q.answer ? "text-ink" : "text-subtle")}>{q.content}</span>
              {q.feedback ? (
                <ScoreChip score={q.feedback.score} />
              ) : (
                <span className="text-xs text-subtle">{q.answer ? "Not scored" : "Skipped"}</span>
              )}
            </button>
          </li>
        ))}
      </ol>
    </Card>
  );
}
