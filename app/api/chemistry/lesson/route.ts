import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { currentReaderId, lessonIsOpen, lockedLesson, publicLesson } from "@/lib/chemistry/access";
import { currentSchoolAccess } from "@/lib/chemistry/school";
import { studentCanSeeAssignment, studentCanSeeLesson } from "@/lib/chemistry/ownership";
import { readChemistryStore, updateChemistryStore } from "@/lib/chemistry/store";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  const store = await readChemistryStore();
  const lesson = store.lessons.find((item) => item.slug === slug && item.published);
  if (!lesson) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
  const account = await currentChemistryAccount();
  if (!studentCanSeeLesson(lesson, account, store.enrollments ?? [])) {
    return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
  }
  const readerId = await currentReaderId();
  const schoolAccess = await currentSchoolAccess();
  const open = await lessonIsOpen(lesson, account, readerId, schoolAccess);
  const topic = store.topics.find((item) => item.id === lesson.topicId) ?? null;
  const practice = store.assignments.find(
    (item) => item.status === "published" && item.kind === "practice" && item.topicId === lesson.topicId && studentCanSeeAssignment(item, account, store.enrollments ?? []),
  );
  const test = store.assignments.find(
    (item) => item.status === "published" && item.kind === "topic_test" && item.topicId === lesson.topicId && studentCanSeeAssignment(item, account, store.enrollments ?? []),
  );
  return NextResponse.json({
    ok: true,
    locked: !open,
    paymentConnected: false,
    lesson: open ? publicLesson(lesson) : lockedLesson(lesson),
    schoolAccess,
    topic,
    practice: open && practice ? { id: practice.id, title: practice.title } : null,
    test: open && test ? { id: test.id, title: test.title } : null,
  });
}

export async function POST(request: Request) {
  const account = await currentChemistryAccount();
  if (!account || account.role !== "student") {
    return NextResponse.json({ ok: false, error: "sign-in" }, { status: 401 });
  }
  const body = await request.json().catch(() => ({}));
  const lessonId = String(body.lessonId ?? "");
  const store = await readChemistryStore();
  const lesson = store.lessons.find((item) => item.id === lessonId && item.published);
  if (!lesson) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
  if (!studentCanSeeLesson(lesson, account, store.enrollments ?? [])) {
    return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
  }
  const readerId = await currentReaderId();
  const schoolAccess = await currentSchoolAccess();
  if (!(await lessonIsOpen(lesson, account, readerId, schoolAccess))) {
    return NextResponse.json({ ok: false, error: "paid" }, { status: 403 });
  }
  await updateChemistryStore((data) => {
    const current = data.progress.find((item) => item.studentId === account.id);
    if (!current) {
      data.progress.push({ studentId: account.id, lessonIds: [lessonId], practiceQuestionIds: [] });
      return;
    }
    if (!current.lessonIds.includes(lessonId)) current.lessonIds.push(lessonId);
  });
  return NextResponse.json({ ok: true });
}
