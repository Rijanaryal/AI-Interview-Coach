"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { api, errorMessage } from "@/lib/api";
import { Button, ButtonLink } from "./ui/Button";
import { Alert } from "./ui/Card";
import { Input, Textarea } from "./ui/Field";

export function SupportForm({ kind }: { kind: "feedback" | "report" }) {
  const report = kind === "report";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const message = String(data.get("message")).trim();
    const email = String(data.get("email")).trim();
    if (message.length < 5) {
      setError("Please add a little more detail (at least 5 characters).");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await api.submitSupport({ kind, message, email: email || undefined });
      setReference(result.reference);
    } catch (err) {
      setError(errorMessage(err, "We couldn’t save your message. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <p className="studio-label">Support</p>
      <h1 className="mt-4 font-display text-4xl">{report ? "Report a problem" : "Send feedback"}</h1>
      {reference ? (
        <div role="status" className="mt-6 grid justify-items-start gap-4">
          <p>Thank you. We received your {report ? "report" : "feedback"}. Keep this reference for follow-up.</p>
          <code className="max-w-full rounded-lg bg-accent-soft p-3 text-sm break-all text-accent">{reference}</code>
          <ButtonLink href="/">Back to homepage</ButtonLink>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 grid gap-5">
          <Textarea
            name="message"
            label={report ? "What went wrong?" : "What would you like us to know?"}
            placeholder={report ? "Which page were you on? What did you try, and what happened?" : "Tell us what helped or what could be better."}
            hint="Leave out passwords, private interview answers, and sensitive personal details."
            rows={6} minLength={5} maxLength={3000} required
          />
          <Input name="email" type="email" label="Email for follow-up (optional)" autoComplete="email" maxLength={254} />
          <p className="text-sm text-muted">Messages are saved separately from your account. Read our <Link href="/privacy" className="text-accent underline">privacy policy</Link>.</p>
          {error && <Alert>{error}</Alert>}
          <Button type="submit" loading={busy} className="justify-self-start rounded-full">
            {report ? "Submit report" : "Send feedback"}
          </Button>
        </form>
      )}
    </>
  );
}
