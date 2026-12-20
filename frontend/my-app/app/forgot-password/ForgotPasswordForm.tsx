"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { api, errorMessage } from "@/lib/api";

export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.forgotPassword(email.trim());
      setMessage(res.message);
      setResetToken(res.reset_token ?? null);
    } catch (err) {
      setError(errorMessage(err, "Could not start a password reset."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter the email for your account and we will send a reset link."
      footer={
        <>
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Back to log in
          </Link>
        </>
      }
    >
      {message ? (
        <div className="grid gap-4">
          <p className="rounded-xl border border-accent/20 bg-accent-soft px-4 py-3 text-sm text-ink">{message}</p>
          {resetToken ? (
            <div className="grid gap-3">
              <p className="text-sm text-muted">
                Email delivery is not configured here, so you can continue straight to choosing a new password.
              </p>
              <ButtonLink href={`/reset-password?token=${encodeURIComponent(resetToken)}`} size="lg" className="w-full">
                Choose a new password
              </ButtonLink>
            </div>
          ) : (
            <p className="text-sm text-muted">Check your inbox for the reset link. It expires in 30 minutes.</p>
          )}
          <ButtonLink href="/login" variant="secondary" className="w-full">
            Back to log in
          </ButtonLink>
        </div>
      ) : (
        <form className="grid gap-4" onSubmit={onSubmit}>
          {error ? <Alert>{error}</Alert> : null}
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
            autoFocus
          />
          <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
