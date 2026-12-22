"use client";

import { FormEvent, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDate } from "@/lib/utils";

export default function SettingsPage() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();

  const [name, setName] = useState(user?.name ?? "");
  const [savingName, setSavingName] = useState(false);

  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [savingPw, setSavingPw] = useState(false);
  const [pwError, setPwError] = useState("");

  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleteBusy, setDeleteBusy] = useState(false);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setSavingName(true);
    try {
      setUser(await api.updateMe({ name: name.trim() }));
      toast.success("Profile updated.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSavingName(false);
    }
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault();
    setPwError("");
    if (next.length < 8 || !/[a-z]/i.test(next) || !/\d/.test(next)) {
      setPwError("Use at least 8 characters with a letter and a number.");
      return;
    }
    setSavingPw(true);
    try {
      await api.changePassword({ current_password: current, new_password: next });
      setCurrent("");
      setNext("");
      toast.success("Password changed. Please log in again.");
      logout();
    } catch (err) {
      setPwError(errorMessage(err));
    } finally {
      setSavingPw(false);
    }
  }

  async function deleteAccount() {
    setDeleteBusy(true);
    try {
      await api.deleteMe();
      toast.success("Your account has been deleted.");
      logout();
    } catch (err) {
      toast.error(errorMessage(err));
      setDeleteBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="grid animate-rise items-start gap-7 lg:grid-cols-[1fr_1.8fr] lg:gap-12">
      <div className="min-w-0 lg:sticky lg:top-32">
        <p className="studio-label">Your account</p>
        <h1 className="mt-3 font-display text-5xl tracking-tight">Settings</h1>
        <div className="mt-6 rounded-3xl border border-white bg-gradient-to-br from-white to-indigo-50 p-6 shadow-card">
          <div className="grid size-14 place-items-center rounded-full bg-accent font-display text-2xl text-white">
            {user.name.slice(0, 1).toUpperCase()}
          </div>
          <h2 className="mt-4 text-xl font-semibold wrap-anywhere">{user.name}</h2>
          <p className="text-muted wrap-anywhere">{user.email}</p>
          {user.created_at && <p className="mt-2 text-sm text-subtle">Member since {formatDate(user.created_at)}</p>}
          <ButtonLink href="/dashboard" className="mt-5 rounded-full">Back to interview</ButtonLink>
        </div>
      </div>
      <div className="grid min-w-0 gap-5">
      <Section title="Display name" description="This is the name you’ll see on your dashboard.">
        <form onSubmit={saveName} className="grid gap-4">
          <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
          <div className="flex justify-end">
            <Button type="submit" loading={savingName} disabled={!name.trim() || name.trim() === user.name}>
              Save changes
            </Button>
          </div>
        </form>
      </Section>

      <Section title="Change password" description="Use at least 8 characters with a letter and a number. You’ll need to log in again.">
        <form onSubmit={changePassword} className="grid gap-4">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            required
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => setNext(e.target.value)}
            error={pwError || undefined}
            required
          />
          <div className="flex justify-end">
            <Button type="submit" loading={savingPw} disabled={!current || !next}>
              Update password
            </Button>
          </div>
        </form>
      </Section>

      <Section title="Delete account" description="Permanently remove your profile and saved interviews. Support messages are stored separately." danger>
        <Button variant="danger" onClick={() => setDeleting(true)}>
          Delete account
        </Button>
      </Section>
      </div>

      <Modal
        open={deleting}
        onClose={() => !deleteBusy && setDeleting(false)}
        title="Delete your account?"
        description="This permanently removes your account, interviews, answers and AI feedback. It cannot be undone."
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleting(false)} disabled={deleteBusy}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleteBusy} disabled={confirmText !== "DELETE"} onClick={deleteAccount}>
              Delete forever
            </Button>
          </>
        }
      >
        <Input
          label='Type "DELETE" to confirm'
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          data-autofocus
        />
      </Modal>
    </div>
  );
}

function Section({
  title,
  description,
  danger,
  children,
}: {
  title: string;
  description: string;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Card className={`p-5 sm:p-7 ${danger ? "border-danger/30" : ""}`}>
      <h2 className={`font-display text-2xl tracking-tight ${danger ? "text-danger" : ""}`}>{title}</h2>
      <p className="mt-0.5 mb-5 text-sm text-muted">{description}</p>
      {children}
    </Card>
  );
}
