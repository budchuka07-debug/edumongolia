"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { Button, buttonVariants } from "@/components/ui/button";
import { chemCopy } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemLesson, ChemTopic } from "@/lib/chemistry/types";
import { cn } from "cn";

export function ChemistryLessonView({ slug }: { slug: string }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [lesson, setLesson] = useState<ChemLesson | null>(null);
  const [topic, setTopic] = useState<ChemTopic | null>(null);
  const [practice, setPractice] = useState<{ id: string; title: string } | null>(null);
  const [test, setTest] = useState<{ id: string; title: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [missing, setMissing] = useState(false);
  const [locked, setLocked] = useState(false);
  const [schoolCode, setSchoolCode] = useState("");
  const [schoolMessage, setSchoolMessage] = useState("");

  useEffect(() => {
    fetch(`/api/chemistry/lesson?slug=${encodeURIComponent(slug)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          setMissing(true);
          return;
        }
        setLesson(data.lesson ?? null);
        setTopic(data.topic ?? null);
        setPractice(data.practice ?? null);
        setTest(data.test ?? null);
        setLocked(Boolean(data.locked));
      })
      .catch(() => setMissing(true));
  }, [slug]);

  if (missing) return <p className="text-sm text-muted-foreground">{t.lessons}</p>;
  if (!lesson) return <p className="text-sm text-muted-foreground">…</p>;

  return (
    <article className="max-w-3xl space-y-5">
      <p className="text-sm text-muted-foreground">{topic?.title[locale]}</p>
      <h2 className="font-heading text-3xl font-semibold">{lesson.title[locale]}</h2>
      <p className="rounded-2xl bg-card p-4 text-sm leading-6 ring-1 ring-foreground/10">{t.lessonWorking}</p>
      {locked ? <p className="rounded-2xl bg-card p-4 text-sm leading-6 ring-1 ring-foreground/10">{t.paidLocked}</p> : null}
      {locked ? (
        <form
          className="space-y-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/10"
          onSubmit={async (event) => {
            event.preventDefault();
            const opened = await fetch("/api/chemistry/school-code", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ code: schoolCode }),
            });
            if (!opened.ok) {
              setSchoolMessage(t.schoolCodeRejected);
              return;
            }
            setSchoolMessage(t.schoolCodeAccepted);
            const response = await fetch(`/api/chemistry/lesson?slug=${encodeURIComponent(slug)}`);
            const data = await response.json();
            setLesson(data.lesson ?? null);
            setTopic(data.topic ?? null);
            setPractice(data.practice ?? null);
            setTest(data.test ?? null);
            setLocked(Boolean(data.locked));
          }}
        >
          <label className="block text-sm">{t.schoolCodeEnter}
            <input className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" value={schoolCode} onChange={(event) => setSchoolCode(event.target.value)} autoComplete="off" />
          </label>
          <Button type="submit">{t.schoolCodeOpen}</Button>
          {schoolMessage ? <p className="text-sm">{schoolMessage}</p> : null}
        </form>
      ) : null}
      {lesson.body.map((paragraph, index) => (
        <p key={`${lesson.id}-${index}`} className="text-base leading-7">
          {paragraph[locale] || paragraph.en}
        </p>
      ))}
      {!locked && lesson.videoEmbedUrl ? (
        <iframe
          title={lesson.title[locale]}
          src={lesson.videoEmbedUrl}
          className="aspect-video w-full rounded-xl bg-muted"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : null}
      {!locked && lesson.images?.length ? (
        <section className="space-y-4">
          {lesson.images.map((image, index) => (
            <figure key={`${lesson.id}-${image.storedName}`} className="space-y-2">
              <img
                src={`/api/chemistry/lesson-slides?slug=${encodeURIComponent(lesson.slug)}&part=image&n=${index + 1}`}
                alt={image.originalName}
                className="w-full rounded-xl bg-muted"
              />
              <figcaption className="text-sm text-muted-foreground">{image.originalName}</figcaption>
            </figure>
          ))}
        </section>
      ) : null}
      {!locked && lesson.slides ? (
        <section className="space-y-4">
          {lesson.slides.preview === "images"
            ? Array.from({ length: lesson.slides.slideCount }, (_, index) => (
                <figure key={`${lesson.id}-slide-${index + 1}`} className="space-y-2">
                  <img
                    src={`/api/chemistry/lesson-slides?slug=${encodeURIComponent(lesson.slug)}&part=slide&n=${index + 1}`}
                    alt={`${t.slideLabel} ${index + 1}`}
                    className="w-full rounded-xl bg-muted"
                  />
                  <figcaption className="text-sm text-muted-foreground">{t.slideLabel} {index + 1}</figcaption>
                </figure>
              ))
            : null}
          {lesson.slides.preview === "text"
            ? lesson.slides.textSlides.map((text, index) => (
                <article key={`${lesson.id}-text-${index + 1}`} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
                  <p className="text-sm text-muted-foreground">{t.slideLabel} {index + 1}</p>
                  <p className="mt-2 whitespace-pre-wrap text-base leading-7">{text}</p>
                </article>
              ))
            : null}
          {lesson.slides.preview === "none" ? <p className="text-sm leading-6">{t.slidePreviewMissing}</p> : null}
          <a
            href={`/api/chemistry/lesson-slides?slug=${encodeURIComponent(lesson.slug)}&part=original`}
            className={cn(buttonVariants({ variant: "outline" }), "inline-flex h-10 px-4")}
          >
            {t.downloadSlides}
          </a>
        </section>
      ) : null}
      {locked ? null : <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          onClick={async () => {
            await fetch("/api/chemistry/lesson", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ lessonId: lesson.id }),
            });
            setSaved(true);
          }}
        >
          {saved ? t.saved : t.markRead}
        </Button>
      </div>}
      {locked ? null : <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <h3 className="font-heading text-xl font-semibold">{t.afterLesson}</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {practice ? (
            <Link href={chemPaths.quiz(practice.id)} className={cn(buttonVariants(), "h-10 px-4")}>
              {t.practiceThis}
            </Link>
          ) : (
            <Link href={chemPaths.practice} className={cn(buttonVariants({ variant: "outline" }), "h-10 px-4")}>
              {t.practice}
            </Link>
          )}
          {test ? (
            <Link href={chemPaths.quiz(test.id)} className={cn(buttonVariants({ variant: "outline" }), "h-10 px-4")}>
              {t.testThis}
            </Link>
          ) : (
            <Link href={chemPaths.tests} className={cn(buttonVariants({ variant: "outline" }), "h-10 px-4")}>
              {t.tests}
            </Link>
          )}
        </div>
      </section>}
    </article>
  );
}
