"use client";

import Link from "next/link";
import { IconMore, IconTrash } from "@/components/icons";
import { Badge, ProgressBar, StatusBadge } from "@/components/ui/Card";
import { Menu } from "@/components/ui/Menu";
import { ScoreChip } from "@/components/ui/Score";
import type { InterviewSummary } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

const DIFFICULTY = { easy: "Entry", medium: "Mid", hard: "Senior" } as const;

export function InterviewCard({ interview, onDelete }: { interview: InterviewSummary; onDelete: () => void }) {
  const { question_count: total, answered_count: answered } = interview;
  return (
    <Link
      href={`/interviews/${interview.id}`}
      className="group flex flex-col rounded-2xl border border-white bg-linear-to-br from-white via-white to-indigo-50 p-5 shadow-card transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-pop focus-visible:-translate-y-0.5"
    >
      <div className="flex items-start justify-between gap-3">
        <StatusBadge status={interview.status} />
        <div className="-mt-1 -mr-2 opacity-60 transition-opacity group-hover:opacity-100">
          <Menu
            label={`Actions for ${interview.title}`}
            trigger={
              <span className="grid size-8 place-items-center rounded-lg text-subtle hover:bg-surface-2 hover:text-ink">
                <IconMore />
              </span>
            }
            items={[{ label: "Delete interview", icon: <IconTrash size={16} />, onSelect: onDelete, destructive: true }]}
          />
        </div>
      </div>
      <h3 className="mt-3 line-clamp-2 font-display text-2xl leading-snug tracking-tight text-indigo-950 group-hover:text-accent">{interview.title}</h3>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {interview.role && interview.role !== interview.title ? <Badge tone="accent" className="max-w-full truncate">{interview.role}</Badge> : null}
        <Badge>{DIFFICULTY[interview.difficulty] ?? interview.difficulty}</Badge>
        {interview.topic ? <Badge className="max-w-full truncate">{interview.topic}</Badge> : null}
      </div>
      <div className="mt-auto pt-6">
        <div className="mb-2 flex items-center justify-between text-xs font-semibold text-muted">
          <span>
            {answered}/{total} answered
          </span>
          {interview.average_score != null ? (
            <span className="flex items-center gap-1.5">
              Avg <ScoreChip score={Math.round(interview.average_score)} />
            </span>
          ) : null}
        </div>
        <ProgressBar value={answered} max={total} />
        <p className="mt-3 text-xs text-subtle">Created {timeAgo(interview.created_at)}</p>
      </div>
    </Link>
  );
}
