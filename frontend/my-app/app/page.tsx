import { Logo } from "@/components/Logo";
import { IconArrowRight, IconChart, IconMessage, IconSparkles } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Card";
import { ScoreRing } from "@/components/ui/Score";

const FEATURES = [
  {
    icon: <IconSparkles />,
    title: "Questions tailored to you",
    body: "Pick a role, a focus area and a difficulty. Get realistic questions a hiring manager would actually ask.",
  },
  {
    icon: <IconMessage />,
    title: "Answer at your own pace",
    body: "Draft, refine and save your answers. Rewrite as often as you like. Each version can be re-evaluated.",
  },
  {
    icon: <IconChart />,
    title: "Feedback you can act on",
    body: "Every answer gets a score, concrete strengths and specific improvements. Track your progress over time.",
  },
];

const STEPS = [
  ["Set up a session", "Tell us the role you're interviewing for and what you want to focus on."],
  ["Answer the questions", "Work through them one by one, just like the real thing."],
  ["Review and improve", "Read the feedback, revise your answer, and watch your score climb."],
];

export default function Home() {
  return (
    <div className="bg-glow min-h-screen">
      <header className="mx-auto flex h-20 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <ButtonLink href="/login" variant="ghost">
            Log in
          </ButtonLink>
          <ButtonLink href="/register">Get started</ButtonLink>
        </nav>
      </header>

      <main>
        <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-10 pb-20 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pt-20">
          <div className="animate-rise">
            <Badge tone="gold" className="mb-5">
              <IconSparkles size={13} /> AI-powered interview practice
            </Badge>
            <h1 className="font-display text-5xl leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              Walk into your next interview <em className="text-accent not-italic">ready.</em>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Practice with realistic questions for your role, get honest, structured feedback on every answer, and
              build the confidence that comes from preparation.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/register" size="lg">
                Start practicing free <IconArrowRight size={18} />
              </ButtonLink>
              <ButtonLink href="/login" size="lg" variant="secondary">
                I have an account
              </ButtonLink>
            </div>
          </div>

          <div className="relative animate-rise [animation-delay:120ms]" aria-hidden>
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-accent/10 blur-2xl" />
            <div className="rounded-3xl border border-line bg-surface p-6 shadow-pop">
              <div className="flex items-center justify-between text-xs font-semibold text-subtle">
                <span>QUESTION 2 OF 5</span>
                <Badge tone="accent">Senior Backend Engineer</Badge>
              </div>
              <p className="mt-3 font-display text-xl leading-snug">
                Tell me about a time you had to scale a service under a tight deadline.
              </p>
              <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4 text-sm leading-relaxed text-muted">
                At my last company, our checkout API went from 200 to 3,000 requests per second ahead of a launch. I
                profiled the hot paths, added a read-through cache…
              </div>
              <div className="mt-5 flex gap-5 rounded-2xl border border-line p-4">
                <ScoreRing score={8} size={76} stroke={7} />
                <div className="space-y-2 text-sm">
                  <p className="font-semibold">Strong, well-structured answer</p>
                  <p className="text-muted">
                    <span className="font-semibold text-great">+</span> Clear metrics and a concrete technical approach.
                  </p>
                  <p className="text-muted">
                    <span className="font-semibold text-fair">→</span> Close with what you&apos;d do differently.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-y border-line bg-surface/60">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="rounded-2xl p-2">
                <div className="mb-4 grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">{f.icon}</div>
                <h3 className="font-display text-xl tracking-tight">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="text-center font-display text-4xl tracking-tight">How it works</h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map(([title, body], i) => (
              <li key={title} className="rounded-2xl border border-line bg-surface p-6 shadow-card">
                <span className="font-display text-4xl text-accent/40">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                <p className="mt-1.5 text-muted">{body}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 flex justify-center">
            <ButtonLink href="/register" size="lg">
              Create your free account <IconArrowRight size={18} />
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-line py-8 text-center text-sm text-subtle">
        © {new Date().getFullYear()} Interview Coach
      </footer>
    </div>
  );
}
