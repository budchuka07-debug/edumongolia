"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemExamBank } from "@/lib/chemistry/types";

type Catalog = {
  assignments: Array<{ id: string; title: string; kind: string; bank?: string; questionCount: number }>;
  banks?: Record<ChemExamBank, number>;
};

const banks: Array<{ id: ChemExamBank; label: "bankClassroom" | "bankInternational" | "bankEesh" }> = [
  { id: "classroom", label: "bankClassroom" },
  { id: "international", label: "bankInternational" },
  { id: "eesh_variant", label: "bankEesh" },
];

export function ChemistryBankIndex() {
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

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-muted-foreground">{t.bankNote}</p>
      <p className="text-sm leading-6 text-muted-foreground">{t.ownQuestions}</p>
      <div className="grid gap-3 md:grid-cols-3">
        {banks.map((bank) => (
          <Link key={bank.id} href={chemPaths.bank(bank.id)} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
            <h2 className="font-heading text-xl font-semibold">{t[bank.label]}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{catalog.banks?.[bank.id] ?? 0}</p>
            <p className="mt-2 text-sm font-semibold text-primary">{t.open}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ChemistryBankDetail({ kind }: { kind: string }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const bank = kind === "international" || kind === "eesh_variant" ? kind : "classroom";

  useEffect(() => {
    fetch("/api/chemistry/catalog")
      .then((response) => response.json())
      .then(setCatalog)
      .catch(() => setCatalog(null));
  }, []);

  if (!catalog) return <p className="text-sm text-muted-foreground">…</p>;
  const assignments = catalog.assignments.filter((item) => (item.bank ?? "classroom") === bank);
  const title = bank === "international" ? t.bankInternational : bank === "eesh_variant" ? t.bankEesh : t.bankClassroom;

  return (
    <div className="space-y-4">
      <h2 className="font-heading text-2xl font-semibold">{title}</h2>
      <p className="text-sm leading-6 text-muted-foreground">{bank === "international" ? t.originalPaper : t.bankNote}</p>
      <p className="text-sm leading-6 text-muted-foreground">{t.ownQuestions}</p>
      {assignments.length === 0 ? <p className="text-sm text-muted-foreground">{t.bankEmpty}</p> : null}
      <div className="grid gap-3">
        {assignments.map((assignment) => (
          <article key={assignment.id} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
            <h3 className="font-heading text-xl font-semibold">{assignment.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{assignment.questionCount}</p>
            <Link href={chemPaths.quiz(assignment.id)} className="mt-3 inline-block text-sm font-semibold text-primary">{t.start}</Link>
          </article>
        ))}
      </div>
    </div>
  );
}
