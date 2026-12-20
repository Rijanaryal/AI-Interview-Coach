"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { IconSparkles } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Card";
import { Input, Segmented } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api, errorMessage, type Difficulty } from "@/lib/api";

const SUGGESTIONS = ["Frontend Developer", "Backend Engineer", "Data Scientist", "Product Manager", "UX Designer"];

export function NewInterviewModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const toast = useToast();
  const [role, setRole] = useState("");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>("medium");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function reset() {
    setRole("");
    setTitle("");
    setTopic("");
    setDifficulty("medium");
    setCount(5);
    setError("");
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!role.trim()) return;
    setLoading(true);
    setError("");
    try {
      const interview = await api.createInterview({
        title: title.trim() || `${role.trim()} practice`,
        role: role.trim(),
        topic: topic.trim() || undefined,
        difficulty,
        question_count: count,
      });
      toast.success(count ? `Your ${count} questions are ready.` : "Interview created.");
      reset();
      onClose();
      router.push(`/interviews/${interview.id}`);
    } catch (err) {
      setError(errorMessage(err, "Could not create the interview."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      dismissible={!loading}
      title="New practice interview"
      description="Tell us what you're preparing for. We'll generate questions to match."
    >
      <form className="grid gap-5" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <div className="grid gap-2">
          <Input
            label="Role"
            placeholder="e.g. Senior Backend Engineer"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            maxLength={200}
            required
            data-autofocus
          />
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setRole(s)}
                className="rounded-full border border-line px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-accent hover:text-accent"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <Input
          label="Focus area"
          placeholder="e.g. system design, React, leadership"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          maxLength={300}
          hint="Optional. Leave blank for a well-rounded mix."
        />
        <Segmented<Difficulty>
          label="Difficulty"
          value={difficulty}
          onChange={setDifficulty}
          options={[
            { value: "easy", label: "Entry" },
            { value: "medium", label: "Mid" },
            { value: "hard", label: "Senior" },
          ]}
        />
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <label htmlFor="count" className="text-sm font-semibold">
              Number of questions
            </label>
            <span className="rounded-md bg-accent-soft px-2 py-0.5 text-sm font-bold tabular-nums text-accent">{count}</span>
          </div>
          <input
            id="count"
            type="range"
            min={1}
            max={10}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <Input
          label="Session name"
          placeholder={role.trim() ? `${role.trim()} practice` : "Optional"}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
        />
        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} disabled={!role.trim()}>
            {!loading ? <IconSparkles size={16} /> : null}
            {loading ? "Generating questions…" : "Create & generate"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
