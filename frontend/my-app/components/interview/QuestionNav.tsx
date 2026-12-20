import { IconPlus } from "@/components/icons";
import { ScoreChip } from "@/components/ui/Score";
import type { Question } from "@/lib/api";
import { cn } from "@/lib/utils";

export function QuestionNav({
  questions,
  activeId,
  dirtyIds,
  onSelect,
  onAdd,
}: {
  questions: Question[];
  activeId: number | null;
  dirtyIds: Set<number>;
  onSelect: (id: number) => void;
  onAdd: () => void;
}) {
  return (
    <nav aria-label="Questions" className="rounded-2xl border border-line bg-surface p-2 shadow-card">
      <ol className="space-y-0.5">
        {questions.map((q, i) => {
          const active = q.id === activeId;
          const state = q.feedback ? "scored" : q.answer ? "answered" : "open";
          return (
            <li key={q.id}>
              <button
                type="button"
                onClick={() => onSelect(q.id)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                  active ? "bg-accent-soft" : "hover:bg-surface-2",
                )}
              >
                <span
                  className={cn(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                    active
                      ? "bg-accent text-accent-ink"
                      : state === "open"
                        ? "border border-line-strong text-subtle"
                        : "bg-surface-2 text-ink",
                  )}
                >
                  {i + 1}
                </span>
                <span className={cn("line-clamp-2 flex-1 text-sm leading-snug", active ? "font-semibold text-ink" : "text-muted")}>
                  {q.content}
                </span>
                <span className="mt-0.5 shrink-0">
                  {q.feedback ? (
                    <ScoreChip score={q.feedback.score} />
                  ) : dirtyIds.has(q.id) ? (
                    <span className="block size-2 rounded-full bg-fair" title="Unsaved changes" />
                  ) : q.answer ? (
                    <span className="block size-2 rounded-full bg-accent" title="Answered" />
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={onAdd}
        className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        <IconPlus size={16} /> Add a question
      </button>
    </nav>
  );
}
