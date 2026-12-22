import { IconCheck, IconLightbulb } from "@/components/icons";
import { ScoreLabel, ScoreRing } from "@/components/ui/Score";
import type { Feedback } from "@/lib/api";
import { toBullets } from "@/lib/utils";

export function FeedbackPanel({ feedback }: { feedback: Feedback }) {
  const strengths = toBullets(feedback.strengths);
  const improvements = toBullets(feedback.improvements);
  if (/^(Your answer was \d+ words long\.|Practice mode counted )/.test(feedback.content)) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-5">
        <h4 className="font-semibold">Practice feedback only</h4>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          This score was based on word count. Choose Re-evaluate to request a
          detailed review of your saved answer once Groq is connected.
        </p>
      </section>
    );
  }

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
      <div className="grid gap-px bg-line">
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
        <ol className="mt-3 list-decimal space-y-3 pl-6 marker:font-semibold">
          {items.map((item, i) => (
            <li key={i} className="pl-1 text-sm leading-relaxed text-muted wrap-anywhere">
              {item}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-subtle">{empty}</p>
      )}
    </div>
  );
}
