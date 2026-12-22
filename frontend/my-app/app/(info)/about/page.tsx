import { ButtonLink } from "@/components/ui/Button";

export const metadata = { title: "About us" };

export default function AboutPage() {
  return (
    <>
      <p className="studio-label">About us</p>
      <h1 className="mt-4 font-display text-4xl tracking-tight sm:text-5xl">A place to practice before the real interview.</h1>
      <p className="mt-5 text-lg leading-relaxed text-muted">
        Antarवार्ता helps you rehearse for a specific role. Try a question, write your answer, and use AI feedback to decide what to clarify, cut, or explain with an example.
      </p>
      <h2 className="mt-10 font-display text-2xl">Our founders</h2>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {["UJWOL ARYAL", "RIJAN ARYAL"].map((name) => (
          <li key={name} className="flex items-center gap-3 rounded-2xl bg-surface-2 p-4 font-semibold">
            <span aria-hidden="true" className="grid size-11 place-items-center rounded-full bg-accent text-white">{name[0]}A</span>
            {name}
          </li>
        ))}
      </ul>
      <p className="mt-8 mb-4 text-muted">Have an idea for a better practice session?</p>
      <ButtonLink href="/feedback">Send feedback</ButtonLink>
    </>
  );
}
