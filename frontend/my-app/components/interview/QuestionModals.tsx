"use client";

import { FormEvent, useState } from "react";
import { IconSparkles } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Card";
import { Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { api, errorMessage, type InterviewDetail, type Question } from "@/lib/api";

export function GenerateModal({
  open,
  onClose,
  interview,
  onGenerated,
}: {
  open: boolean;
  onClose: () => void;
  interview: InterviewDetail;
  onGenerated: (questions: Question[]) => void;
}) {
  const [count, setCount] = useState(3);
  const [topic, setTopic] = useState(interview.topic ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const questions = await api.generateQuestions(interview.id, { count, topic: topic.trim() || undefined });
      onGenerated(questions);
      onClose();
    } catch (err) {
      setError(errorMessage(err, "Could not generate questions."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={loading ? () => {} : onClose}
      dismissible={!loading}
      title="Generate questions"
      description={`For ${interview.role || interview.title}.`}
      size="sm"
    >
      <form className="grid gap-5" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <Input
          label="Focus area"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Optional"
          maxLength={300}
          data-autofocus
        />
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <label htmlFor="gen-count" className="text-sm font-semibold">
              How many?
            </label>
            <span className="rounded-md bg-accent-soft px-2 py-0.5 text-sm font-bold tabular-nums text-accent">{count}</span>
          </div>
          <input
            id="gen-count"
            type="range"
            min={1}
            max={10}
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <Button type="submit" loading={loading} className="w-full">
          {!loading ? <IconSparkles size={16} /> : null}
          {loading ? "Generating…" : `Generate ${count} question${count === 1 ? "" : "s"}`}
        </Button>
      </form>
    </Modal>
  );
}

export function AddQuestionModal({
  open,
  onClose,
  interviewId,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  interviewId: number;
  onAdded: (question: Question) => void;
}) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (content.trim().length < 5) {
      setError("Questions need at least 5 characters.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      onAdded(await api.addQuestion(interviewId, content.trim()));
      setContent("");
      onClose();
    } catch (err) {
      setError(errorMessage(err, "Could not add the question."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Add your own question" description="Practice a question you expect to be asked." size="sm">
      <form className="grid gap-4" onSubmit={onSubmit}>
        {error ? <Alert>{error}</Alert> : null}
        <Textarea
          label="Question"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
          placeholder="e.g. Why do you want to work here?"
          data-autofocus
          required
        />
        <Button type="submit" loading={loading} className="w-full">
          Add question
        </Button>
      </form>
    </Modal>
  );
}
