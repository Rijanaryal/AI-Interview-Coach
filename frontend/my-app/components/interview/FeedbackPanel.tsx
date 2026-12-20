import { IconCheck, IconLightbulb } from "@/components/icons";
import { ScoreLabel, ScoreRing } from "@/components/ui/Score";
import type { Feedback } from "@/lib/api";
import { toBullets } from "@/lib/utils";

export function FeedbackPanel({ feedback }: { feedback: Feedback }) {
  const strengths = toBullets(feedback.strengths);
  const improvements = toBullets(feedback.improvements);

  return (
    <section aria-label="AI feedback" className="animate-rise overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="flex flex-col gap-5 border-b border-line bg-surface-2/50 p-5 sm:flex-row sm:items-center">
        <ScoreRing score={feedback.score} />
        <div>
          <p className="text-xs font-semibold tracking-wider text-subtle uppercase">AI feedback</p>
          <p className="mt-1 text-lg">
            <ScoreLabel score={feedback.score} />
          </p>
          <p className="mt-1.5 leading-relaxed text-muted">{feedback.content}</p>
        </div>
      </div>
      <div className="grid gap-px bg-line md:grid-cols-2">
        <FeedbackList
          title="What worked"
          icon={<IconCheck size={14} />}
          tone="text-great bg-great/12"
          items={strengths}
          empty="No specific strengths noted."
        />
        <FeedbackList
          title="How to improve"
          icon={<IconLightbulb size={14} />}
          tone="text-fair bg-fair/14"
          items={improvements}
          empty="Nothing major to improve. Nice work."
        />
      </div>
    </section>
  );
}

function FeedbackList({
  title,
  icon,
  tone,
  items,
  empty,
}: {
  title: string;
  icon: React.ReactNode;
  tone: string;
  items: string[];
  empty: string;
}) {
  return (
    <div className="bg-surface p-5">
      <h4 className="flex items-center gap-2 text-sm font-semibold">
        <span className={`grid size-6 place-items-center rounded-full ${tone}`}>{icon}</span>
        {title}
      </h4>
      {items.length ? (
        <ul className="mt-3 space-y-2.5">
          {items.map((item, i) => (
            <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-muted">
              <span className="mt-2 size-1 shrink-0 rounded-full bg-line-strong" />
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-subtle">{empty}</p>
      )}
    </div>
  );
}
