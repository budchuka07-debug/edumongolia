"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemCourse, ChemLocaleText } from "@/lib/chemistry/types";

type Catalog = {
  courses?: ChemCourse[];
  lessons: Array<{ id: string; slug: string; title: ChemLocaleText; access?: string; locked?: boolean }>;
};

export function ClassroomHome() {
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
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:py-12">
      <header>
        <p className="text-sm font-medium text-primary">{t.classroom}</p>
        <h1 className="mt-2 font-heading text-3xl font-semibold">{t.courses}</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">{t.lead}</p>
        <p className="mt-2 text-sm text-muted-foreground">{t.paymentOff}</p>
      </header>
      <div className="grid gap-3 md:grid-cols-2">
        {(catalog.courses ?? []).map((course) => (
          <article key={course.id} className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
            <h2 className="font-heading text-xl font-semibold">{course.title[locale]}</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{course.summary[locale]}</p>
            <Link
              href={course.id === "course-grade6-chemistry" ? chemPaths.home : chemPaths.lessons}
              className="mt-3 inline-block text-sm font-semibold text-primary"
            >
              {t.open}
            </Link>
          </article>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href={chemPaths.teacher} className="text-sm font-semibold text-primary">{t.teacher}</Link>
        <Link href={chemPaths.banks} className="text-sm font-semibold text-primary">{t.banks}</Link>
        <Link href={chemPaths.account} className="text-sm font-semibold text-primary">{t.account}</Link>
      </div>
    </div>
  );
}
