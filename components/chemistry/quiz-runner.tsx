"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemAnswerValue, PublicQuestion } from "@/lib/chemistry/types";

type CheckResult = {
  marked: { status: string };
  correctOptionId: string | null;
  acceptedAnswers: string[];
  matchPairs: Array<{ left: string; right: string }>;
  correctOrder: string[];
  explanationEn: string;
  explanationMn: string;
};

export function ChemistryQuizRunner({ assignmentId }: { assignmentId: string }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const router = useRouter();
  const [error, setError] = useState("");
  const [submissionId, setSubmissionId] = useState("");
  const [mode, setMode] = useState<"practice" | "test">("test");
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<PublicQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, ChemAnswerValue>>({});
  const [checked, setChecked] = useState<CheckResult | null>(null);
  const [seconds, setSeconds] = useState<number | null>(null);
  const [closed, setClosed] = useState(false);

  useEffect(() => {
    fetch("/api/chemistry/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "start", assignmentId }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          setError(data.error === "sign-in" ? t.signInNeeded : "Could not start.");
          return;
        }
        setSubmissionId(data.submissionId);
        setMode(data.mode);
        setTitle(data.title);
        setQuestions(data.questions);
        setSeconds(data.timeLimitSec);
      })
      .catch(() => setError("Could not start."));
  }, [assignmentId, t.signInNeeded]);

  useEffect(() => {
    if (seconds === null || mode !== "test") return;
    if (seconds <= 0) {
      if (!closed) {
        setClosed(true);
        void submit();
      }
      return;
    }
    const timer = window.setTimeout(() => setSeconds((value) => (value === null ? value : value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [seconds, mode]);

  const current = questions[index];
  const answer = current ? answers[current.id] ?? {} : {};

  function setAnswer(value: ChemAnswerValue) {
    if (!current) return;
    setAnswers((existing) => ({ ...existing, [current.id]: value }));
    setChecked(null);
  }

  async function check() {
    if (!current) return;
    const response = await fetch("/api/chemistry/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "check", submissionId, questionId: current.id, value: answers[current.id] ?? {} }),
    });
    const data = await response.json();
    if (data.ok) setChecked(data);
  }

  async function submit() {
    const response = await fetch("/api/chemistry/attempt", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "submit", submissionId, answers }),
    });
    const data = await response.json();
    if (data.ok) router.push(chemPaths.result(data.submissionId));
  }

  const timeLabel = useMemo(() => {
    if (seconds === null) return "";
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    return `${minutes}:${String(rest).padStart(2, "0")}`;
  }, [seconds]);

  if (error) {
    return (
      <div className="space-y-3">
        <p>{error}</p>
        <Link href={chemPaths.account} className="text-sm font-semibold text-primary">{t.account}</Link>
      </div>
    );
  }
  if (!current) return <p className="text-sm text-muted-foreground">…</p>;

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-2xl font-semibold">{title}</h2>
        {mode === "test" && seconds !== null ? <p className="text-sm">{t.timeLeft}: {timeLabel}</p> : null}
      </div>
      <p className="text-sm text-muted-foreground">{mode === "practice" ? t.practiceNote : t.testNote}</p>
      <p className="text-sm">{index + 1} / {questions.length} · {current.marks} {t.marks}</p>
      <article className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <p className="text-lg leading-7">{current.prompt}</p>
        {current.imagePath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.imagePath} alt="" className="mt-4 w-full rounded-xl bg-muted" />
        ) : null}
        <QuestionInput question={current} value={answer} onChange={setAnswer} locked={Boolean(checked) && mode === "practice"} />
      </article>
      {checked ? (
        <div className="rounded-2xl bg-secondary p-4 text-sm leading-6">
          <p className="font-semibold">
            {checked.marked.status === "pending" ? t.pending : checked.marked.status === "correct" ? t.right : checked.marked.status === "blank" ? t.blank : t.wrong}
          </p>
          {checked.correctOptionId ? <p>{t.right}: {current.options.find((item) => item.id === checked.correctOptionId)?.label}</p> : null}
          {checked.acceptedAnswers.length ? <p>{t.right}: {checked.acceptedAnswers.join(", ")}</p> : null}
          {checked.matchPairs.length ? <p>{checked.matchPairs.map((pair) => `${pair.left} → ${pair.right}`).join("; ")}</p> : null}
          <p className="mt-2">{locale === "mn" && checked.explanationMn ? checked.explanationMn : checked.explanationEn}</p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {mode === "practice" ? <Button type="button" onClick={check}>{t.check}</Button> : null}
        {index < questions.length - 1 ? (
          <Button type="button" variant="outline" onClick={() => { setIndex(index + 1); setChecked(null); }}>{t.next}</Button>
        ) : (
          <Button type="button" onClick={submit}>{t.submit}</Button>
        )}
        {mode === "practice" && (checked || index === questions.length - 1) ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (index === questions.length - 1 && !checked) {
                setIndex(0);
                setAnswers({});
                setChecked(null);
                return;
              }
              if (!current) return;
              setAnswers((existing) => {
                const next = { ...existing };
                delete next[current.id];
                return next;
              });
              setChecked(null);
            }}
          >
            {t.retry}
          </Button>
        ) : null}
      </div>
    </div>
  );
}

function QuestionInput({
  question,
  value,
  onChange,
  locked,
}: {
  question: PublicQuestion;
  value: ChemAnswerValue;
  onChange: (value: ChemAnswerValue) => void;
  locked: boolean;
}) {
  if (question.type === "matching") {
    return (
      <div className="mt-4 space-y-3">
        {question.matchLeft.map((left) => (
          <label key={left} className="block text-sm">
            {left}
            <select
              className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3"
              disabled={locked}
              value={value.matches?.[left] ?? ""}
              onChange={(event) => onChange({ matches: { ...(value.matches ?? {}), [left]: event.target.value } })}
            >
              <option value="">—</option>
              {question.matchRight.map((right) => (
                <option key={right} value={right}>{right}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    );
  }

  if (question.type === "ordering") {
    const order = value.order ?? [];
    return (
      <ol className="mt-4 space-y-2">
        {question.orderItems.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              disabled={locked}
              className="w-full rounded-xl bg-background px-3 py-2 text-left text-sm ring-1 ring-foreground/10"
              onClick={() => {
                const next = order.includes(item.id) ? order.filter((id) => id !== item.id) : [...order, item.id];
                onChange({ order: next });
              }}
            >
              {order.includes(item.id) ? `${order.indexOf(item.id) + 1}. ` : ""}{item.label}
            </button>
          </li>
        ))}
      </ol>
    );
  }

  if (question.options.length > 0) {
    return (
      <div className="mt-4 grid gap-2">
        {question.options.map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={locked}
            onClick={() => onChange({ optionId: option.id })}
            className={`rounded-xl px-3 py-3 text-left text-sm ring-1 ${value.optionId === option.id ? "bg-primary text-primary-foreground ring-primary" : "bg-background ring-foreground/10"}`}
          >
            {option.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <textarea
      className="mt-4 min-h-28 w-full rounded-xl border border-input bg-background px-3 py-2"
      disabled={locked}
      value={value.text ?? ""}
      onChange={(event) => onChange({ text: event.target.value })}
    />
  );
}
