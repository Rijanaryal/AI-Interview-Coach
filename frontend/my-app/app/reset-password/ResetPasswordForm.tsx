"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FormEvent, useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { api, errorMessage, tokenStore } from "@/lib/api";
import { cn } from "@/lib/utils";

function passwordIssues(pw: string) {
  return {
    length: pw.length >= 8,
    letter: /[a-z]/i.test(pw),
    number: /\d/.test(pw),
  };
}

export default function ResetPasswordForm() {
  const tokenFromLink = useSearchParams().get("token")?.trim() ?? "";
  const [token, setToken] = useState(tokenFromLink);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const checks = passwordIssues(password);
  const valid = checks.length && checks.letter && checks.number;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token.trim()) {
      setError("Enter the reset code from your email.");
      return;
    }
    if (!valid) {
      setError("Please choose a stronger password.");
      return;
    }
    if (password !== confirm) {
      setError("The passwords do not match.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await api.resetPassword({ token: token.trim(), new_password: password });
      tokenStore.clear();
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, "Could not reset the password."));
      setLoading(false);
    }
  }

  const rule = (ok: boolean, label: string) => (
    <li className={cn("flex items-center gap-1.5 transition-colors", ok ? "text-great" : "text-subtle")}>
      <span className={cn("size-1.5 rounded-full", ok ? "bg-great" : "bg-line-strong")} />
      {label}
    </li>
  );

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Choose a new password for your account."
      footer={
        <>
          Need a new link?{" "}
          <Link href="/forgot-password" className="font-semibold text-accent hover:underline">
            Request another reset
          </Link>
        </>
      }
    >
      {done ? (
        <div className="grid gap-4">
          <p className="rounded-xl border border-accent/20 bg-accent-soft px-4 py-3 text-sm text-ink">
            Your password has been updated. You can log in with the new password.
          </p>
          <ButtonLink href="/login" size="lg" className="w-full">
            Log in
          </ButtonLink>
        </div>
      ) : (
        <form className="grid gap-4" onSubmit={onSubmit}>
          {error ? <Alert>{error}</Alert> : null}
          {tokenFromLink ? null : (
            <Input
              label="Reset code"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              autoComplete="one-time-code"
              required
              autoFocus
            />
          )}
          <div className="grid gap-2">
            <Input
              label="New password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              maxLength={128}
              required
              autoFocus={Boolean(tokenFromLink)}
            />
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
              {rule(checks.length, "8+ characters")}
              {rule(checks.letter, "A letter")}
              {rule(checks.number, "A number")}
            </ul>
          </div>
          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            maxLength={128}
            required
          />
          <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
