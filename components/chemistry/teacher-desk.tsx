"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { chemCopy, questionTypeLabel } from "@/lib/chemistry/copy";
import { chemPaths } from "@/lib/chemistry/paths";
import type { ChemAssignment, ChemCourse, ChemExamBank, ChemLesson, ChemLessonAccess, ChemQuestion, ChemTopic } from "@/lib/chemistry/types";

const field = "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm";

type Desk = {
  courses?: ChemCourse[];
  topics: ChemTopic[];
  lessons: ChemLesson[];
  questions: ChemQuestion[];
  assignments: ChemAssignment[];
  submissions: Array<{
    id: string;
    studentName: string;
    title: string;
    score: number;
    available: number;
    percent: number | null;
    pendingReview: boolean;
    googleForm?: { status: "sent" | "skipped" | "failed"; reason: string } | null;
  }>;
  googleForm?: {
    configured: boolean;
    missing: string[];
    formUrl?: string;
    entries?: Record<string, string>;
  };
  storage?: {
    configured: boolean;
    projectUrlSet: boolean;
    missing: string[];
  };
  durable?: {
    configured: boolean;
    ready: boolean;
    missing: string[];
    error: string | null;
    sqlFile: string;
  };
  schoolCodeSet?: boolean;
  otherSchoolsPay?: boolean;
  students?: Array<{ id: string; email: string; name: string }>;
};

export function ChemistryTeacherDesk() {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [desk, setDesk] = useState<Desk | null>(null);
  const [error, setError] = useState("");
  const [grade, setGrade] = useState("6");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [type, setType] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [titleMn, setTitleMn] = useState("");
  const [lessonTopic, setLessonTopic] = useState("");
  const [lessonTitleEn, setLessonTitleEn] = useState("");
  const [lessonTitleMn, setLessonTitleMn] = useState("");
  const [lessonBodyEn, setLessonBodyEn] = useState("");
  const [lessonBodyMn, setLessonBodyMn] = useState("");
  const [lessonFiles, setLessonFiles] = useState<File[]>([]);
  const [lessonFileKey, setLessonFileKey] = useState(0);
  const [lessonUploadError, setLessonUploadError] = useState("");
  const [lessonAccess, setLessonAccess] = useState<ChemLessonAccess>("free");
  const [courseTitleEn, setCourseTitleEn] = useState("");
  const [courseTitleMn, setCourseTitleMn] = useState("");
  const [bank, setBank] = useState("");
  const [formUrl, setFormUrl] = useState("");
  const [formEntries, setFormEntries] = useState({
    score: "",
    answers: "",
    analysis: "",
    available: "",
    percent: "",
    studentName: "",
    studentEmail: "",
    testTitle: "",
    pending: "",
    className: "",
    extra: "",
  });
  const [formMessage, setFormMessage] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [schoolMessage, setSchoolMessage] = useState("");
  const [lessonVideo, setLessonVideo] = useState("");
  const [studentEmail, setStudentEmail] = useState("");
  const [enrollMessage, setEnrollMessage] = useState("");

  async function load() {
    const params = new URLSearchParams({ grade, subject: "chemistry" });
    if (topic) params.set("topic", topic);
    if (difficulty) params.set("difficulty", difficulty);
    if (type) params.set("type", type);
    if (bank) params.set("bank", bank);
    const response = await fetch(`/api/chemistry/teacher?${params}`);
    const data = await response.json();
    if (!response.ok) {
      setError(t.roleTeacher);
      return;
    }
    setDesk(data);
    if (data.googleForm?.formUrl) setFormUrl(data.googleForm.formUrl);
    if (data.googleForm?.entries) {
      setFormEntries((current) => ({ ...current, ...data.googleForm.entries }));
    }
    setError("");
  }

  useEffect(() => {
    void load();
  }, [grade, topic, difficulty, type, bank]);

  if (error) {
    return (
      <div className="space-y-3">
        <p>{t.signInNeeded}</p>
        <Link href={chemPaths.account} className="text-sm font-semibold text-primary">{t.account}</Link>
      </div>
    );
  }
  if (!desk) return <p className="text-sm text-muted-foreground">…</p>;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-xl font-semibold">{t.googleFormSetup}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {desk.googleForm?.configured ? t.googleFormReady : t.googleFormMissing}
        </p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.googleFormNeed}</p>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            const response = await fetch("/api/chemistry/teacher", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "googleForm", formUrl, entries: formEntries }),
            });
            setFormMessage(response.ok ? t.saved : t.googleFormNeed);
            await load();
          }}
        >
          <label className="text-sm sm:col-span-2">{t.googleFormUrl}<input className={field} value={formUrl} onChange={(event) => setFormUrl(event.target.value)} required /></label>
          <label className="text-sm">{t.googleFormScore}<input className={field} value={formEntries.score} onChange={(event) => setFormEntries((current) => ({ ...current, score: event.target.value }))} required /></label>
          <label className="text-sm">{t.googleFormAnswers}<input className={field} value={formEntries.answers} onChange={(event) => setFormEntries((current) => ({ ...current, answers: event.target.value }))} required /></label>
          <label className="text-sm">{t.googleFormAnalysis}<input className={field} value={formEntries.analysis} onChange={(event) => setFormEntries((current) => ({ ...current, analysis: event.target.value }))} required /></label>
          <label className="text-sm">{t.googleFormAvailable}<input className={field} value={formEntries.available} onChange={(event) => setFormEntries((current) => ({ ...current, available: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormPercent}<input className={field} value={formEntries.percent} onChange={(event) => setFormEntries((current) => ({ ...current, percent: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormName}<input className={field} value={formEntries.studentName} onChange={(event) => setFormEntries((current) => ({ ...current, studentName: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormEmail}<input className={field} value={formEntries.studentEmail} onChange={(event) => setFormEntries((current) => ({ ...current, studentEmail: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormTitle}<input className={field} value={formEntries.testTitle} onChange={(event) => setFormEntries((current) => ({ ...current, testTitle: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormPending}<input className={field} value={formEntries.pending} onChange={(event) => setFormEntries((current) => ({ ...current, pending: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormClass}<input className={field} value={formEntries.className} onChange={(event) => setFormEntries((current) => ({ ...current, className: event.target.value }))} /></label>
          <label className="text-sm">{t.googleFormExtra}<input className={field} value={formEntries.extra} onChange={(event) => setFormEntries((current) => ({ ...current, extra: event.target.value }))} /></label>
          <Button type="submit">{t.googleFormSave}</Button>
        </form>
        {formMessage ? <p className="mt-3 text-sm">{formMessage}</p> : null}
      </section>

      <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-xl font-semibold">{t.courses}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.paymentOff}</p>
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const saved = await fetch("/api/chemistry/teacher", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "school-code", code: schoolCode }),
            });
            setSchoolMessage(saved.ok ? t.schoolCodeSet : t.schoolCodeMissing);
            setSchoolCode("");
            await load();
          }}
        >
          <h3 className="font-heading text-lg font-semibold">{t.schoolCodeSetup}</h3>
          <p className="text-sm leading-6 text-muted-foreground">{desk.schoolCodeSet ? t.schoolCodeSet : t.schoolCodeMissing}</p>
          <label className="block text-sm">{t.schoolCodeEnter}
            <input className={field} value={schoolCode} onChange={(event) => setSchoolCode(event.target.value)} autoComplete="off" />
          </label>
          <Button type="submit">{t.schoolCodeSave}</Button>
          {schoolMessage ? <p className="text-sm">{schoolMessage}</p> : null}
        </form>
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={Boolean(desk.otherSchoolsPay)}
            onChange={async (event) => {
              await fetch("/api/chemistry/teacher", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action: "other-schools-pay", otherSchoolsPay: event.target.checked }),
              });
              await load();
            }}
          />
          {t.otherSchoolsPay}
        </label>
        {desk.otherSchoolsPay ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.otherSchoolsPayOn}</p> : null}
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const saved = await fetch("/api/chemistry/teacher", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "enroll", email: studentEmail }),
            });
            setEnrollMessage(saved.ok ? t.saved : t.enrollStudent);
            setStudentEmail("");
            await load();
          }}
        >
          <h3 className="font-heading text-lg font-semibold">{t.enrollStudent}</h3>
          <input className={field} value={studentEmail} onChange={(event) => setStudentEmail(event.target.value)} placeholder="student@example.com" />
          <Button type="submit">{t.enrollSave}</Button>
          {enrollMessage ? <p className="text-sm">{enrollMessage}</p> : null}
          <p className="text-sm text-muted-foreground">{t.enrolledStudents}: {(desk.students ?? []).map((item) => item.email).join(", ") || "—"}</p>
        </form>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            await fetch("/api/chemistry/teacher", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "course", titleEn: courseTitleEn, titleMn: courseTitleMn, subject: "chemistry", grade: 6 }),
            });
            setCourseTitleEn("");
            setCourseTitleMn("");
            await load();
          }}
        >
          <label className="text-sm">English<input className={field} value={courseTitleEn} onChange={(event) => setCourseTitleEn(event.target.value)} required /></label>
          <label className="text-sm">Монгол<input className={field} value={courseTitleMn} onChange={(event) => setCourseTitleMn(event.target.value)} /></label>
          <Button type="submit">{t.addCourse}</Button>
        </form>
        <ul className="mt-4 space-y-1 text-sm">
          {(desk.courses ?? []).map((course) => (
            <li key={course.id}>{course.title[locale]}</li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-xl font-semibold">{t.teacherTopics}</h2>
        <form
          className="mt-4 grid gap-3 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            await fetch("/api/chemistry/teacher", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "topic", titleEn, titleMn }),
            });
            setTitleEn("");
            setTitleMn("");
            await load();
          }}
        >
          <label className="text-sm">English<input className={field} value={titleEn} onChange={(event) => setTitleEn(event.target.value)} required /></label>
          <label className="text-sm">Монгол<input className={field} value={titleMn} onChange={(event) => setTitleMn(event.target.value)} /></label>
          <Button type="submit">{t.addTopic}</Button>
        </form>
      </section>

      <section className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <h2 className="font-heading text-xl font-semibold">{t.teacherLessons}</h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.ownMaterials}</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.lessonWorking}</p>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {desk.storage?.configured ? t.lessonStorageReady : t.lessonStorageMissing}
        </p>
        {desk.durable?.configured ? <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.lessonStoreSql}</p> : null}
        {desk.durable?.error ? <p className="mt-2 text-sm leading-6">{t.lessonStoreFailed}</p> : null}
        {lessonUploadError ? <p className="mt-2 text-sm leading-6">{lessonUploadError}</p> : null}
        <form
          className="mt-4 space-y-3"
          onSubmit={async (event) => {
            event.preventDefault();
            const topicId = lessonTopic || desk.topics[0]?.id;
            const saved = await fetch("/api/chemistry/teacher", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "lesson",
                topicId,
                titleEn: lessonTitleEn,
                titleMn: lessonTitleMn,
                bodyEn: lessonBodyEn,
                bodyMn: lessonBodyMn,
                published: true,
                access: lessonAccess,
                slidesPending: lessonFiles.length > 0,
                filesPending: lessonFiles.length > 0,
                videoUrl: lessonVideo,
              }),
            });
            const savedBody = await saved.json().catch(() => ({}));
            if (saved.ok && lessonFiles.length && topicId) {
              const form = new FormData();
              for (const file of lessonFiles) form.append("file", file);
              form.set("topicId", topicId);
              const uploaded = await fetch("/api/chemistry/lesson-upload", { method: "POST", body: form });
              const uploadedBody = await uploaded.json().catch(() => ({}));
              if (!uploaded.ok) setLessonUploadError(uploadedBody.error === "store" ? t.lessonStoreFailed : t.lessonUploadFailed);
              else setLessonUploadError("");
            } else {
              setLessonUploadError(saved.ok ? "" : savedBody.error === "store" ? t.lessonStoreFailed : t.lessonUploadFailed);
            }
            setLessonTitleEn("");
            setLessonTitleMn("");
            setLessonBodyEn("");
            setLessonBodyMn("");
            setLessonFiles([]);
            setLessonVideo("");
            setLessonFileKey((current) => current + 1);
            await load();
          }}
        >
          <select className={field} value={lessonTopic} onChange={(event) => setLessonTopic(event.target.value)}>
            <option value="">{t.topic}</option>
            {desk.topics.map((item) => <option key={item.id} value={item.id}>{item.title[locale]}</option>)}
          </select>
          <input className={field} placeholder="Lesson title in English" value={lessonTitleEn} onChange={(event) => setLessonTitleEn(event.target.value)} required />
          <input className={field} placeholder="Хичээлийн нэр" value={lessonTitleMn} onChange={(event) => setLessonTitleMn(event.target.value)} />
          <textarea className="min-h-28 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" placeholder={t.lessonBody} value={lessonBodyEn} onChange={(event) => setLessonBodyEn(event.target.value)} />
          <textarea className="min-h-28 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" placeholder="Монгол тайлбар" value={lessonBodyMn} onChange={(event) => setLessonBodyMn(event.target.value)} />
          <label className="block text-sm">{t.lessonSlides}
            <input
              key={lessonFileKey}
              className="mt-1 block text-sm"
              type="file"
              accept=".ppt,.pptx,.png,.jpg,.jpeg,.webp,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/png,image/jpeg,image/webp"
              multiple
              onChange={(event) => setLessonFiles(Array.from(event.target.files ?? []))}
            />
          </label>
          <label className="block text-sm">{t.lessonVideo}
            <input className={field} value={lessonVideo} onChange={(event) => setLessonVideo(event.target.value)} placeholder="https://" />
          </label>
          <label className="text-sm">{t.access}
            <select className={field} value={lessonAccess} onChange={(event) => setLessonAccess(event.target.value as ChemLessonAccess)}>
              <option value="free">{t.freeLesson}</option>
              <option value="paid">{t.paidLesson}</option>
            </select>
          </label>
          <Button type="submit">{t.saveLesson}</Button>
        </form>
        <div className="mt-4 grid gap-2">
          {(desk.lessons ?? []).map((lesson) => (
            <Link key={lesson.id} href={chemPaths.lesson(lesson.slug)} className="text-sm font-semibold text-primary">
              {lesson.title[locale]} · {lesson.access === "paid" ? t.paidLesson : t.freeLesson}{lesson.slides ? ` · ${lesson.slides.originalName}` : ""}{lesson.images?.length ? ` · ${lesson.images.length}` : ""}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-xl font-semibold">{t.teacherQuestions}</h2>
          <Link href={chemPaths.teacherQuestionNew} className="text-sm font-semibold text-primary">{t.newQuestion}</Link>
        </div>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t.ownQuestions}</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-4">
          <select className={field} value={grade} onChange={(event) => setGrade(event.target.value)}>
            <option value="6">6</option>
          </select>
          <select className={field} value={topic} onChange={(event) => setTopic(event.target.value)}>
            <option value="">{t.topic}</option>
            {desk.topics.map((item) => <option key={item.id} value={item.id}>{item.title[locale]}</option>)}
          </select>
          <select className={field} value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
            <option value="">{t.difficulty}</option>
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="hard">hard</option>
          </select>
          <select className={field} value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">{t.type}</option>
            {Object.keys(questionTypeLabel).map((key) => <option key={key} value={key}>{questionTypeLabel[key][locale]}</option>)}
          </select>
          <select className={field} value={bank} onChange={(event) => setBank(event.target.value)}>
            <option value="">{t.banks}</option>
            <option value="classroom">{t.bankClassroom}</option>
            <option value="international">{t.bankInternational}</option>
            <option value="eesh_variant">{t.bankEesh}</option>
          </select>
        </div>
        <div className="mt-4 grid gap-3">
          {desk.questions.map((question) => (
            <article key={question.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
              <p className="text-sm text-muted-foreground">{question.createdBy ? "" : question.prompt.startsWith("Original practice:") ? (locale === "mn" ? "Эх хувилбар · " : "Original practice · ") : locale === "mn" ? "Жишээ · " : "Sample · "}{questionTypeLabel[question.type]?.[locale]} · {question.difficulty} · {question.marks}</p>
              <p className="mt-1">{question.prompt}</p>
              <div className="mt-3 flex gap-3">
                <Link href={chemPaths.teacherQuestion(question.id)} className="text-sm font-semibold text-primary">{t.open}</Link>
                <button
                  type="button"
                  className="text-sm text-destructive"
                  onClick={async () => {
                    await fetch("/api/chemistry/teacher", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ action: "delete-question", id: question.id }),
                    });
                    await load();
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap gap-3">
        <Link href={chemPaths.teacherTests} className="rounded-2xl bg-card px-4 py-3 text-sm font-semibold ring-1 ring-foreground/10">{t.createTest}</Link>
        <Link href={chemPaths.teacherResults} className="rounded-2xl bg-card px-4 py-3 text-sm font-semibold ring-1 ring-foreground/10">{t.review}</Link>
      </section>
    </div>
  );
}

export function ChemistryQuestionEditor({ id }: { id?: string }) {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [topics, setTopics] = useState<ChemTopic[]>([]);
  const [question, setQuestion] = useState<Partial<ChemQuestion>>({
    type: "multiple_choice",
    difficulty: "easy",
    marks: 1,
    grade: 6,
    subject: "chemistry",
    bank: "classroom",
    promptLanguage: "en",
    options: [
      { id: "a", label: "" },
      { id: "b", label: "" },
      { id: "c", label: "" },
      { id: "d", label: "" },
    ],
    autoGrade: true,
  });
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("/api/chemistry/teacher")
      .then((response) => response.json())
      .then((data) => {
        setTopics(data.topics ?? []);
        if (id) {
          const found = (data.questions as ChemQuestion[] | undefined)?.find((item) => item.id === id);
          if (found) setQuestion(found);
        } else if (data.topics?.[0]) {
          setQuestion((current) => ({ ...current, topicId: data.topics[0].id }));
        }
      })
      .catch(() => undefined);
  }, [id]);

  async function save() {
    const response = await fetch("/api/chemistry/teacher", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "question", ...question, id }),
    });
    const data = await response.json();
    setMessage(data.ok ? t.saved : "Could not save.");
    if (data.question) setQuestion(data.question);
  }

  async function upload(file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/chemistry/upload", { method: "POST", body: form });
    const data = await response.json();
    if (data.imagePath) setQuestion((current) => ({ ...current, imagePath: data.imagePath }));
  }

  return (
    <form
      className="max-w-3xl space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <p className="text-sm leading-6 text-muted-foreground">{t.ownQuestions}</p>
      <label className="block text-sm">{t.banks}
        <select className={field} value={question.bank ?? "classroom"} onChange={(event) => setQuestion({ ...question, bank: event.target.value as ChemExamBank })}>
          <option value="classroom">{t.bankClassroom}</option>
          <option value="international">{t.bankInternational}</option>
          <option value="eesh_variant">{t.bankEesh}</option>
        </select>
      </label>
      <label className="block text-sm">{t.topic}
        <select className={field} value={question.topicId ?? ""} onChange={(event) => setQuestion({ ...question, topicId: event.target.value })}>
          {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.title[locale]}</option>)}
        </select>
      </label>
      <label className="block text-sm">{t.type}
        <select
          className={field}
          value={question.type}
          onChange={(event) => {
            const type = event.target.value as ChemQuestion["type"];
            setQuestion({
              ...question,
              type,
              options: type === "true_false"
                ? [{ id: "true", label: "True" }, { id: "false", label: "False" }]
                : type === "multiple_choice" || type === "image_based"
                  ? (question.options?.length === 4 ? question.options : [
                      { id: "a", label: "" },
                      { id: "b", label: "" },
                      { id: "c", label: "" },
                      { id: "d", label: "" },
                    ])
                  : question.options,
            });
          }}
        >
          {Object.keys(questionTypeLabel).map((key) => <option key={key} value={key}>{questionTypeLabel[key][locale]}</option>)}
        </select>
      </label>
      <label className="block text-sm">{t.prompt}
        <textarea className="mt-1 min-h-24 w-full rounded-lg border border-input bg-background px-3 py-2" value={question.prompt ?? ""} onChange={(event) => setQuestion({ ...question, prompt: event.target.value })} />
      </label>
      <label className="block text-sm">{t.image}
        <input className="mt-1 block text-sm" type="file" accept="image/*" onChange={(event) => { const file = event.target.files?.[0]; if (file) void upload(file); }} />
      </label>
      {question.imagePath ? <p className="text-sm">{question.imagePath}</p> : null}
      {(question.type === "multiple_choice" || question.type === "true_false" || question.type === "image_based") ? (
        <div className="space-y-2">
          {(question.options ?? []).map((option, index) => (
            <label key={option.id} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="correct"
                checked={question.correctOptionId === option.id}
                onChange={() => setQuestion({ ...question, correctOptionId: option.id })}
              />
              <input
                className={field}
                value={option.label}
                onChange={(event) => {
                  const options = [...(question.options ?? [])];
                  options[index] = { ...option, label: event.target.value };
                  setQuestion({ ...question, options });
                }}
              />
            </label>
          ))}
        </div>
      ) : null}
      <label className="block text-sm">{t.accepted}
        <input className={field} value={(question.acceptedAnswers ?? []).join(", ")} onChange={(event) => setQuestion({ ...question, acceptedAnswers: event.target.value.split(",").map((item) => item.trim()).filter(Boolean) })} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={Boolean(question.autoGrade)} onChange={(event) => setQuestion({ ...question, autoGrade: event.target.checked })} />
        {t.autoGrade}
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm">{t.difficulty}
          <select className={field} value={question.difficulty} onChange={(event) => setQuestion({ ...question, difficulty: event.target.value as ChemQuestion["difficulty"] })}>
            <option value="easy">easy</option>
            <option value="medium">medium</option>
            <option value="hard">hard</option>
          </select>
        </label>
        <label className="text-sm">{t.marks}<input className={field} type="number" min={1} value={question.marks ?? 1} onChange={(event) => setQuestion({ ...question, marks: Number(event.target.value) })} /></label>
        <label className="text-sm">Seconds<input className={field} type="number" value={question.timeLimitSec ?? ""} onChange={(event) => setQuestion({ ...question, timeLimitSec: event.target.value ? Number(event.target.value) : null })} /></label>
      </div>
      <label className="block text-sm">{t.explanationEn}<textarea className="mt-1 min-h-20 w-full rounded-lg border px-3 py-2" value={question.explanationEn ?? ""} onChange={(event) => setQuestion({ ...question, explanationEn: event.target.value })} /></label>
      <label className="block text-sm">{t.explanationMn}<textarea className="mt-1 min-h-20 w-full rounded-lg border px-3 py-2" value={question.explanationMn ?? ""} onChange={(event) => setQuestion({ ...question, explanationMn: event.target.value })} /></label>
      <Button type="submit">{t.save}</Button>
      {message ? <p className="text-sm">{message}</p> : null}
    </form>
  );
}

export function ChemistryTestBuilder() {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [desk, setDesk] = useState<Desk | null>(null);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<ChemAssignment["kind"]>("topic_test");
  const [bank, setBank] = useState<ChemExamBank>("classroom");
  const [picked, setPicked] = useState<string[]>([]);
  const [timeLimitSec, setTimeLimitSec] = useState("600");
  const [message, setMessage] = useState("");

  async function load() {
    const response = await fetch("/api/chemistry/teacher");
    const data = await response.json();
    if (response.ok) setDesk(data);
  }

  useEffect(() => {
    void load();
  }, []);

  const questions = useMemo(() => desk?.questions ?? [], [desk]);

  async function save(status: "draft" | "published") {
    const response = await fetch("/api/chemistry/teacher", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "assignment",
        title,
        kind,
        bank,
        questionIds: picked,
        timeLimitSec: kind === "practice" ? null : Number(timeLimitSec) || null,
        randomize: kind !== "practice",
        status,
      }),
    });
    const data = await response.json();
    setMessage(data.ok ? t.saved : "Could not save.");
    await load();
  }

  if (!desk) return <p className="text-sm text-muted-foreground">…</p>;

  return (
    <div className="space-y-6">
      <label className="block text-sm">Title<input className={field} value={title} onChange={(event) => setTitle(event.target.value)} /></label>
      <label className="block text-sm">{t.banks}
        <select className={field} value={bank} onChange={(event) => setBank(event.target.value as ChemExamBank)}>
          <option value="classroom">{t.bankClassroom}</option>
          <option value="international">{t.bankInternational}</option>
          <option value="eesh_variant">{t.bankEesh}</option>
        </select>
      </label>
      <label className="block text-sm">{t.type}
        <select className={field} value={kind} onChange={(event) => setKind(event.target.value as ChemAssignment["kind"])}>
          <option value="practice">{t.practice}</option>
          <option value="topic_test">{t.tests}</option>
          <option value="final">{t.final}</option>
        </select>
      </label>
      {kind !== "practice" ? <label className="block text-sm">Seconds<input className={field} value={timeLimitSec} onChange={(event) => setTimeLimitSec(event.target.value)} /></label> : null}
      <div className="grid gap-2">
        {questions.map((question) => (
          <label key={question.id} className="flex items-start gap-2 rounded-xl bg-card p-3 text-sm ring-1 ring-foreground/10">
            <input
              type="checkbox"
              checked={picked.includes(question.id)}
              onChange={(event) => setPicked((current) => event.target.checked ? [...current, question.id] : current.filter((id) => id !== question.id))}
            />
            <span>{question.prompt}</span>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => save("draft")}>{t.saveDraft}</Button>
        <Button type="button" onClick={() => save("published")}>{t.publish}</Button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}
      <div className="space-y-2">
        {desk.assignments.map((assignment) => (
          <p key={assignment.id} className="text-sm">{assignment.title} · {assignment.status} · {assignment.questionIds.length}</p>
        ))}
      </div>
    </div>
  );
}

export function ChemistryTeacherResults() {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [desk, setDesk] = useState<Desk | null>(null);

  async function load() {
    const response = await fetch("/api/chemistry/teacher");
    const data = await response.json();
    if (response.ok) setDesk(data);
  }

  useEffect(() => {
    void load();
  }, []);

  if (!desk) return <p className="text-sm text-muted-foreground">…</p>;

  return (
    <div className="space-y-3">
      <p className="rounded-2xl bg-card p-4 text-sm leading-6 ring-1 ring-foreground/10">
        {desk.googleForm?.configured ? t.googleFormReady : t.googleFormMissing}
      </p>
      {desk.submissions.map((item) => (
        <article key={item.id} className="rounded-2xl bg-card p-4 ring-1 ring-foreground/10">
          <p className="font-medium">{item.studentName} · {item.title}</p>
          <p className="mt-1 text-sm">{t.score}: {item.score}/{item.available}{item.percent !== null ? ` · ${item.percent}%` : ""}</p>
          {item.pendingReview ? <p className="mt-1 text-sm">{t.pending}</p> : null}
          {item.googleForm ? (
            <p className="mt-1 text-sm text-muted-foreground">
              {item.googleForm.status === "sent" ? t.googleFormSent : item.googleForm.status === "failed" ? t.googleFormFailed : t.googleFormSkipped}
            </p>
          ) : null}
          <Link href={chemPaths.result(item.id)} className="mt-2 inline-block text-sm font-semibold text-primary">{t.open}</Link>
        </article>
      ))}
    </div>
  );
}
