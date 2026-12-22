import Link from "next/link";

export function Policy({ title, sections }: { title: string; sections: [string, string][] }) {
  return (
    <article>
      <h1 className="font-display text-4xl tracking-tight sm:text-5xl">{title}</h1>
      {sections.map(([heading, text]) => (
        <section key={heading} className="mt-7">
          <h2 className="text-xl font-semibold">{heading}</h2>
          <p className="mt-2 leading-relaxed text-muted">{text}</p>
        </section>
      ))}
      <p className="mt-8 border-t border-line pt-5">
        Questions or concerns? <Link href="/report" className="font-semibold text-accent underline">Contact us through the report form</Link>.
      </p>
    </article>
  );
}
