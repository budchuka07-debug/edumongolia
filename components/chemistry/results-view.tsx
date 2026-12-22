"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemAnswerValue, ChemLocaleText } from "@/lib/chemistry/types";

type ResultRow = {
  id: string;
  title: string;
  submittedAt: string;
  score: number;
  available: number;
  percent: number | null;
  pendingReview: boolean;
};

type ReviewItem = {
  questionId: string;
  prompt: string;
  value: ChemAnswerValue;
  status: string;
  marksEarned: number;
  marksAvailable: number;
  explanationEn: string;
  explanationMn: string;
  correctOptionId: string | null;
  acceptedAnswers: string[];
  matchPairs: Array<{ left: string; right: string }>;
  correctOrder: string[];
  options: Array<{ id: string; label: string }>;
  orderItems?: Array<{ id: string; label: string }>;
  yourAnswer?: string;
  correctAnswer?: string;
};

function answerText(item: ReviewItem) {
  if (item.value.optionId) return item.options.find((option) => option.id === item.value.optionId)?.label ?? item.value.optionId;
  if (item.value.text) return item.value.text;
  if (item.value.matches) return Object.entries(item.value.matches).map(([left, right]) => `${left} → ${right}`).join("; ");
  if (item.value.order) {
    return item.value.order
      .map((id) => item.orderItems?.find((entry) => String(entry.id) === String(id))?.label ?? id)
      .join(", ");
  }
  return "—";
}

export function ChemistryResultsList() {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [rows, setRows] = useState<ResultRow[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/chemistry/results")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          setError(t.signInNeeded);
          return;
        }
        setRows(data.results ?? []);
      })
      .catch(() => setError(t.signInNeeded));
  }, [t.signInNeeded]);

  if (error) return <Link href={chemPaths.account} className="text-sm font-semibold text-primary">{error}</Link>;
  if (!rows) return <p className="text-sm text-muted-foreground">…</p>;
  if (rows.length === 0) return <p className="text-sm text-muted-foreground">{t.history}</p>;

  return (
    <div className="grid gap-3">
      {rows.map((row) => (
        <Link key={row.id} href={chemPaths.result(row.id)} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-heading text-xl font-semibold">{row.title}</h2>
          <p className="mt-2 text-sm">
            {t.score}: {row.score}/{row.available}
            {row.percent !== null ? ` · ${row.percent}%` : ""}
            {row.pendingReview ? ` · ${t.pending}` : ""}
          </p>
        </Link>
      ))}
    </div>
  );
}

function TeacherReview({ submissionId, questionId }: { submissionId: string; questionId: string }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [teacher, setTeacher] = useState(false);

  useEffect(() => {
    fetch("/api/chemistry/auth")
      .then((response) => response.json())
      .then((data) => setTeacher(data.account?.role === "teacher"))
      .catch(() => setTeacher(false));
  }, []);

  if (!teacher) return null;

  async function mark(decision: "correct" | "incorrect") {
    await fetch("/api/chemistry/teacher", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "review", submissionId, questionId, decision }),
    });
    window.location.reload();
  }

  return (
    <div className="mt-3 flex gap-2">
      <button type="button" className="text-sm font-semibold text-primary" onClick={() => mark("correct")}>{t.right}</button>
      <button type="button" className="text-sm font-semibold text-destructive" onClick={() => mark("incorrect")}>{t.wrong}</button>
    </div>
  );
}

export function ChemistryResultDetail({ id }: { id: string }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [result, setResult] = useState<{
    title: string;
    score: number;
    available: number;
    percent: number | null;
    pendingReview: boolean;
    review: ReviewItem[];
    topics: Array<{ topicId: string; title: ChemLocaleText; earned: number; available: number }>;
    analysis?: {
      counts: { correct: number; incorrect: number; blank: number; pending: number };
      mistakes: Array<{
        questionId: string;
        prompt: string;
        status: string;
        yourAnswer: string;
        correctAnswer: string;
        explanationEn: string;
        explanationMn: string;
      }>;
    };
  } | null>(null);

  useEffect(() => {
    fetch(`/api/chemistry/results?id=${encodeURIComponent(id)}`)
      .then((response) => response.json())
      .then((data) => setResult(data.result ?? null))
      .catch(() => setResult(null));
  }, [id]);

  if (!result) return <p className="text-sm text-muted-foreground">…</p>;

  const weak = result.topics.filter((topic) => topic.available > 0 && topic.earned / topic.available < 0.7);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-3xl font-semibold">{result.title}</h2>
        <p className="mt-2 text-lg">
          {t.score}: {result.score}/{result.available}
          {result.percent !== null ? ` · ${t.percent}: ${result.percent}%` : ""}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{t.blankNote}</p>
        {result.pendingReview ? <p className="mt-2 text-sm">{t.pending}</p> : null}
      </div>
      {result.analysis ? (
        <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
          <h3 className="font-heading text-xl font-semibold">{t.errorAnalysis}</h3>
          <p className="mt-2 text-sm">
            {t.right}: {result.analysis.counts.correct} · {t.wrong}: {result.analysis.counts.incorrect} · {t.blank}: {result.analysis.counts.blank}
            {result.analysis.counts.pending ? ` · ${t.pending}` : ""}
          </p>
          {result.analysis.mistakes.length ? (
            <div className="mt-4 space-y-3">
              <h4 className="font-medium">{t.missed}</h4>
              {result.analysis.mistakes.map((item) => (
                <article key={item.questionId} className="rounded-xl bg-background p-3 text-sm ring-1 ring-foreground/10">
                  <p className="font-medium">{item.prompt}</p>
                  <p className="mt-1">{t.yourAnswer}: {item.yourAnswer || "—"}</p>
                  {item.correctAnswer ? <p className="mt-1">{t.correctAnswer}: {item.correctAnswer}</p> : null}
                  <p className="mt-1 text-muted-foreground">
                    {locale === "mn" && item.explanationMn ? item.explanationMn : item.explanationEn}
                  </p>
                </article>
              ))}
            </div>
          ) : null}
        </section>
      ) : null}
      {weak.length ? (
        <section>
          <h3 className="font-heading text-xl font-semibold">{t.improve}</h3>
          <ul className="mt-2 list-disc pl-5 text-sm">
            {weak.map((topic) => (
              <li key={topic.topicId}>{topic.title[locale]} · {topic.earned}/{topic.available}</li>
            ))}
          </ul>
        </section>
      ) : null}
      <div className="space-y-3">
        {result.review.map((item) => (
          <article key={item.questionId} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
            <p className="font-medium">{item.prompt}</p>
            <p className="mt-2 text-sm">{t.yourAnswer}: {item.yourAnswer || answerText(item)}</p>
            <p className="mt-1 text-sm font-semibold">
              {item.status === "pending" ? t.pending : item.status === "blank" ? t.blank : item.status === "correct" ? t.right : t.wrong}
              {item.status !== "blank" && item.status !== "pending" ? ` · ${item.marksEarned}/${item.marksAvailable}` : ""}
            </p>
            {item.correctAnswer ? (
              <p className="mt-1 text-sm">{t.correctAnswer}: {item.correctAnswer}</p>
            ) : null}
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {locale === "mn" && item.explanationMn ? item.explanationMn : item.explanationEn}
            </p>
            {item.status === "pending" ? <TeacherReview submissionId={id} questionId={item.questionId} /> : null}
          </article>
        ))}
      </div>
    </div>
  );
}
