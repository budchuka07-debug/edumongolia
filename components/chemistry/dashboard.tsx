"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemLocaleText, PublicAccount } from "@/lib/chemistry/types";

type Catalog = {
  account: PublicAccount | null;
  topics: Array<{ id: string; slug: string; title: ChemLocaleText; summary: ChemLocaleText; officialCodes: string[] }>;
  lessons: Array<{ id: string; slug: string; title: ChemLocaleText; topicId: string; access?: string; locked?: boolean }>;
  assignments: Array<{ id: string; title: string; kind: string; bank?: string; questionCount: number; timeLimitSec: number | null }>;
  progress: { lessonIds: string[]; practiceQuestionIds: string[] } | null;
  submissions: Array<{ id: string; score: number; available: number; percent: number | null; pendingReview: boolean }>;
};

export function ChemistryDashboard() {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [catalog, setCatalog] = useState<Catalog | null>(null);

  useEffect(() => {
    fetch("/api/chemistry/catalog")
      .then((response) => response.json())
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);

  if (!catalog) return <p className="text-sm text-muted-foreground">…</p>;

  const cards = [
    [t.materials, chemPaths.materials],
    [t.lessons, chemPaths.lessons],
    [t.practice, chemPaths.practice],
    [t.tests, chemPaths.tests],
    [t.final, chemPaths.final],
    [t.results, chemPaths.results],
    [t.banks, chemPaths.banks],
  ] as const;

  return (
    <div className="space-y-8">
      <p className="rounded-2xl bg-card p-4 text-sm leading-6 ring-1 ring-foreground/10">{t.disclaimer}</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map(([label, href]) => (
          <Link key={href} href={href} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
            <h2 className="font-heading text-xl font-semibold">{label}</h2>
            <p className="mt-2 text-sm font-semibold text-primary">{t.open}</p>
          </Link>
        ))}
      </div>
      <section>
        <h2 className="font-heading text-2xl font-semibold">{t.working}</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {catalog.topics.map((topic) => (
            <article key={topic.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
              <h3 className="font-heading text-lg font-semibold">{topic.title[locale]}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{topic.summary[locale]}</p>
              <p className="mt-2 text-xs text-muted-foreground">
                {topic.officialCodes.length ? `${t.official}: ${topic.officialCodes.join(", ")}` : t.noOfficial}
              </p>
              <Link href={chemPaths.lesson(topic.slug)} className="mt-3 inline-block text-sm font-semibold text-primary">
                {t.readLesson}
              </Link>
            </article>
          ))}
        </div>
      </section>
      {catalog.account?.role === "student" ? (
        <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
          <h2 className="font-heading text-xl font-semibold">{t.history}</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {catalog.progress?.lessonIds.length ?? 0} {t.lessons.toLowerCase()} · {catalog.submissions.length} {t.results.toLowerCase()}
          </p>
        </section>
      ) : null}
    </div>
  );
}

export function ChemistryCatalogList({
  kind,
}: {
  kind: "materials" | "lessons" | "practice" | "topic_test" | "final";
}) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [catalog, setCatalog] = useState<Catalog | null>(null);

  useEffect(() => {
    fetch("/api/chemistry/catalog")
      .then((response) => response.json())
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);

  if (!catalog) return <p className="text-sm text-muted-foreground">…</p>;

  if (kind === "materials" || kind === "lessons") {
    return (
      <div className="space-y-4">
        <p className="text-sm leading-6 text-muted-foreground">{t.lessonWorking}</p>
        <div className="grid gap-3 md:grid-cols-2">
          {catalog.lessons.map((lesson) => {
            const topic = catalog.topics.find((item) => item.id === lesson.topicId);
            return (
              <Link key={lesson.id} href={chemPaths.lesson(lesson.slug)} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
                <p className="text-sm text-muted-foreground">{topic?.title[locale]}</p>
                <h2 className="mt-1 font-heading text-xl font-semibold">{lesson.title[locale]}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{lesson.access === "paid" ? t.paidLesson : t.freeLesson}{lesson.locked ? ` · ${t.paidLocked}` : ""}</p>
                <p className="mt-2 text-sm font-semibold text-primary">{t.readLesson}</p>
              </Link>
            );
          })}
        </div>
      </div>
    );
  }

  const assignments = catalog.assignments.filter((item) => item.kind === kind);
  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-muted-foreground">{kind === "practice" ? t.practiceNote : t.testNote}</p>
      {!catalog.account ? (
        <Link href={chemPaths.account} className="text-sm font-semibold text-primary">{t.account}</Link>
      ) : null}
      <div className="grid gap-3">
        {assignments.map((assignment) => (
          <article key={assignment.id} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
            <h2 className="font-heading text-xl font-semibold">{assignment.title}</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              {assignment.questionCount} · {assignment.timeLimitSec ? `${Math.round(assignment.timeLimitSec / 60)} min` : t.practice}
            </p>
            <Link href={chemPaths.quiz(assignment.id)} className="mt-3 inline-block text-sm font-semibold text-primary">
              {t.start}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
