"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { LampAuthLayout } from "@/components/LampAuthLayout";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { errorMessage } from "@/lib/api";
import { useRedirectIfAuthenticated } from "@/lib/auth";
import { cn } from "@/lib/utils";

function passwordIssues(pw: string) {
  return {
    length: pw.length >= 8,
    letter: /[a-z]/i.test(pw),
    number: /\d/.test(pw),
  };
}

export default function RegisterForm() {
  const router = useRouter();
  const { register } = useRedirectIfAuthenticated();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const checks = passwordIssues(password);
  const valid = checks.length && checks.letter && checks.number;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!valid) {
      setError("Please choose a stronger password.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password);
      router.replace("/login?registered=1");
    } catch (err) {
      setError(errorMessage(err, "Registration failed."));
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
    <LampAuthLayout
      tapLabel="Tap to sign up"
      title="Create your account"
      subtitle="Start practicing in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form className="grid gap-4" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <Input
          label="Full name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={100}
          required
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
        <div className="grid gap-2">
          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            maxLength={128}
            required
          />
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
            {rule(checks.length, "8+ characters")}
            {rule(checks.letter, "A letter")}
            {rule(checks.number, "A number")}
          </ul>
        </div>
        <Button type="submit" size="lg" loading={loading} className="mt-2 w-full">
          Create account
        </Button>
      </form>
    </LampAuthLayout>
  );
}
