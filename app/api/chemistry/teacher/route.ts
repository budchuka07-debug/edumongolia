import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { googleFormDeskSettings, parseGoogleFormSettings, readGoogleFormConfig, sendChemistryResultToGoogleForm } from "@/lib/chemistry/google-form";
import { chemistryDurableStatus } from "@/lib/chemistry/durable";
import { chemistryStorageStatus, lessonFileLinks, recordLessonLinksInSupabase } from "@/lib/chemistry/storage";
import { ChemistryStoreError } from "@/lib/chemistry/store";
import { saveSchoolCode, schoolCodeConfigured } from "@/lib/chemistry/school";
import { resolveStudentIds, teacherCanUseCourse, teacherCanUseTopic, teacherOwns } from "@/lib/chemistry/ownership";
import { parseLessonVideo } from "@/lib/chemistry/video";
import { applyTeacherMark, rescore } from "@/lib/chemistry/grade";
import { readChemistryStore, updateChemistryStore } from "@/lib/chemistry/store";
import type {
  ChemAssignment,
  ChemCourse,
  ChemDifficulty,
  ChemExamBank,
  ChemLessonAccess,
  ChemQuestion,
  ChemQuestionType,
  ChemTopic,
} from "@/lib/chemistry/types";
import { CHEM_COURSE_ID } from "@/lib/chemistry/types";

async function teacherAccount() {
  const account = await currentChemistryAccount();
  if (!account || account.role !== "teacher") return null;
  return account;
}

export async function GET(request: Request) {
  const account = await teacherAccount();
  if (!account) return NextResponse.json({ ok: false, error: "teacher" }, { status: 401 });
  const store = await readChemistryStore();
  const url = new URL(request.url);
  const grade = url.searchParams.get("grade");
  const subject = url.searchParams.get("subject");
  const topic = url.searchParams.get("topic");
  const difficulty = url.searchParams.get("difficulty");
  const type = url.searchParams.get("type");
  const bank = url.searchParams.get("bank");
  const courseId = url.searchParams.get("courseId");

  const questions = store.questions.filter((item) => {
    if (grade && String(item.grade) !== grade) return false;
    if (subject && item.subject !== subject) return false;
    if (topic && item.topicId !== topic) return false;
    if (difficulty && item.difficulty !== difficulty) return false;
    if (type && item.type !== type) return false;
    if (bank && item.bank !== bank) return false;
    if (courseId && item.courseId !== courseId) return false;
    if (!teacherOwns(item.createdBy, account.id)) return false;
    return true;
  });

  const submissions = store.submissions
    .filter((item) => item.submittedAt)
    .filter((item) => {
      const assignment = store.assignments.find((entry) => entry.id === item.assignmentId);
      return teacherOwns(assignment?.createdBy, account.id);
    })
    .map((item) => {
      const student = store.accounts.find((entry) => entry.id === item.studentId);
      const assignment = store.assignments.find((entry) => entry.id === item.assignmentId);
      return {
        id: item.id,
        studentName: student?.name ?? item.studentId,
        title: assignment?.title ?? item.assignmentId,
        score: item.score,
        available: item.available,
        percent: item.percent,
        pendingReview: item.pendingReview,
        submittedAt: item.submittedAt,
        googleForm: item.googleForm ?? null,
      };
    });

  return NextResponse.json({
    ok: true,
    courses: store.courses.filter((item) => !item.createdBy || item.createdBy === account.id),
    topics: store.topics.filter((item) => teacherOwns(item.createdBy, account.id)),
    lessons: store.lessons.filter((item) => teacherOwns(item.createdBy, account.id)),
    questions,
    assignments: store.assignments.filter((item) => teacherOwns(item.createdBy, account.id)),
    submissions,
    students: store.enrollments
      .filter((item) => item.teacherId === account.id)
      .map((item) => {
        const student = store.accounts.find((entry) => entry.id === item.studentId);
        return { id: item.studentId, email: student?.email ?? "", name: student?.name ?? "" };
      }),
    googleForm: googleFormDeskSettings(store.googleForm),
    storage: chemistryStorageStatus(),
    durable: chemistryDurableStatus(),
    schoolCodeSet: await schoolCodeConfigured(),
    otherSchoolsPay: store.otherSchoolsPay === true,
    paymentConnected: false,
  });
}

export async function POST(request: Request) {
  const account = await teacherAccount();
  if (!account) return NextResponse.json({ ok: false, error: "teacher" }, { status: 401 });
  try {
    return await saveTeacherAction(request, account);
  } catch (error) {
    if (error instanceof ChemistryStoreError) {
      return NextResponse.json({ ok: false, error: "store", detail: error.message }, { status: 503 });
    }
    throw error;
  }
}

async function saveTeacherAction(request: Request, account: NonNullable<Awaited<ReturnType<typeof teacherAccount>>>) {
  const body = await request.json().catch(() => ({}));
  const action = String(body.action ?? "");

  if (action === "course") {
    const titleEn = String(body.titleEn ?? "").trim();
    const titleMn = String(body.titleMn ?? "").trim() || titleEn;
    if (!titleEn) return NextResponse.json({ ok: false, error: "title" }, { status: 400 });
    const slug = titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `course-${Date.now()}`;
    const course = await updateChemistryStore((store) => {
      const created: ChemCourse = {
        id: `course-${randomBytes(6).toString("hex")}`,
        slug,
        title: { mn: titleMn, en: titleEn },
        summary: {
          mn: String(body.summaryMn ?? "").trim() || titleMn,
          en: String(body.summaryEn ?? "").trim() || titleEn,
        },
        subject: String(body.subject ?? "chemistry").trim() || "chemistry",
        grade: body.grade ? Number(body.grade) : 6,
        published: body.published !== false,
        createdBy: account.id,
      };
      store.courses.push(created);
      return created;
    });
    return NextResponse.json({ ok: true, course });
  }

  if (action === "topic") {
    const titleEn = String(body.titleEn ?? "").trim();
    const titleMn = String(body.titleMn ?? "").trim() || titleEn;
    if (!titleEn) return NextResponse.json({ ok: false, error: "title" }, { status: 400 });
    const slug = titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || `topic-${Date.now()}`;
    const topic = await updateChemistryStore((store) => {
      const courseId = String(body.courseId ?? CHEM_COURSE_ID);
      const course = store.courses.find((item) => item.id === courseId);
      if (!course || !teacherCanUseCourse(course.createdBy, account.id)) return null;
      const created: ChemTopic = {
        id: `topic-${randomBytes(6).toString("hex")}`,
        courseId,
        slug,
        title: { mn: titleMn, en: titleEn },
        summary: {
          mn: String(body.summaryMn ?? "").trim() || titleMn,
          en: String(body.summaryEn ?? "").trim() || titleEn,
        },
        workingNote: "Teacher-entered working topic, not an official Cambridge syllabus heading.",
        officialCodes: [],
        createdBy: account.id,
      };
      store.topics.push(created);
      return created;
    });
    if (!topic) return NextResponse.json({ ok: false, error: "course" }, { status: 400 });
    return NextResponse.json({ ok: true, topic });
  }

  if (action === "school-code") {
    const saved = await saveSchoolCode(String(body.code ?? ""));
    if (!saved) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    return NextResponse.json({ ok: true, schoolCodeSet: true });
  }

  if (action === "other-schools-pay") {
    const otherSchoolsPay = body.otherSchoolsPay === true;
    await updateChemistryStore((store) => {
      store.otherSchoolsPay = otherSchoolsPay;
    });
    return NextResponse.json({ ok: true, otherSchoolsPay });
  }

  if (action === "enroll") {
    const email = String(body.email ?? "").trim().toLowerCase();
    const enrolled = await updateChemistryStore((store) => {
      const student = store.accounts.find((item) => item.email === email && item.role === "student");
      if (!student) return null;
      if (!store.enrollments.some((item) => item.teacherId === account.id && item.studentId === student.id)) {
        store.enrollments.push({ teacherId: account.id, studentId: student.id, createdAt: new Date().toISOString() });
      }
      return { id: student.id, email: student.email, name: student.name };
    });
    if (!enrolled) return NextResponse.json({ ok: false, error: "student" }, { status: 400 });
    return NextResponse.json({ ok: true, student: enrolled });
  }

  if (action === "lesson") {
    const topicId = String(body.topicId ?? "");
    const titleEn = String(body.titleEn ?? "").trim();
    const titleMn = String(body.titleMn ?? "").trim() || titleEn;
    const bodyEn = String(body.bodyEn ?? "").trim();
    const bodyMn = String(body.bodyMn ?? "").trim() || bodyEn;
    const filesPending = body.slidesPending === true || body.filesPending === true;
    const video = parseLessonVideo(String(body.videoUrl ?? ""));
    if (String(body.videoUrl ?? "").trim() && !video) return NextResponse.json({ ok: false, error: "video" }, { status: 400 });
    if (!topicId || !titleEn) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    const saved = await updateChemistryStore((store) => {
      const topic = store.topics.find((item) => item.id === topicId);
      const existing = store.lessons.find((item) => item.topicId === topicId && item.createdBy === account.id);
      if (!topic || !teacherCanUseTopic(topic, account.id, Boolean(existing))) return null;
      const slugBase = topic.slug || titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      if (!bodyEn && !filesPending && !video && !existing?.slides && !(existing?.images && existing.images.length) && !existing?.videoUrl) return null;
      const paragraphsEn = bodyEn.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
      const paragraphsMn = bodyMn.split(/\n\s*\n/).map((item) => item.trim()).filter(Boolean);
      const access: ChemLessonAccess = body.access === "paid" ? "paid" : "free";
      const lesson = {
        id: existing?.id ?? `lesson-${randomBytes(6).toString("hex")}`,
        courseId: topic.courseId || CHEM_COURSE_ID,
        topicId,
        slug: existing?.slug ?? `${slugBase}-${randomBytes(3).toString("hex")}`,
        title: { mn: titleMn, en: titleEn },
        body: paragraphsEn.map((en, index) => ({ en, mn: paragraphsMn[index] || en })),
        published: body.published !== false,
        access,
        createdBy: account.id,
        slides: existing?.slides ?? null,
        images: existing?.images ?? null,
        fileLinks: existing?.fileLinks ?? null,
        videoUrl: video?.videoUrl ?? existing?.videoUrl ?? null,
        videoEmbedUrl: video?.videoEmbedUrl ?? existing?.videoEmbedUrl ?? null,
        assignedStudentIds: Array.isArray(body.studentEmails)
          ? resolveStudentIds(body.studentEmails, store.accounts)
          : (existing?.assignedStudentIds ?? []),
      };
      lesson.fileLinks = lessonFileLinks(lesson);
      if (existing) Object.assign(existing, lesson);
      else store.lessons.push(lesson);
      return lesson;
    });
    if (!saved) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    await recordLessonLinksInSupabase(saved);
    return NextResponse.json({ ok: true, lesson: saved });
  }

  if (action === "question") {
    const saved = await updateChemistryStore((store) => {
      const id = String(body.id ?? "") || `q-${randomBytes(6).toString("hex")}`;
      const existing = store.questions.find((item) => item.id === id);
      if (existing && !teacherOwns(existing.createdBy, account.id)) return null;
      const topic = store.topics.find((item) => item.id === String(body.topicId ?? ""));
      if (!teacherCanUseTopic(topic, account.id, Boolean(existing && teacherOwns(existing.createdBy, account.id)))) return null;
      const bank: ChemExamBank =
        body.bank === "international" || body.bank === "eesh_variant" ? body.bank : "classroom";
      const question: ChemQuestion = {
        id,
        courseId: String(body.courseId ?? CHEM_COURSE_ID),
        bank,
        grade: Number(body.grade) || 6,
        subject: String(body.subject ?? "chemistry"),
        topicId: String(body.topicId ?? ""),
        type: (body.type ?? "multiple_choice") as ChemQuestionType,
        prompt: String(body.prompt ?? "").trim(),
        promptLanguage: body.promptLanguage === "mn" ? "mn" : "en",
        imagePath: body.imagePath ? String(body.imagePath) : null,
        options: Array.isArray(body.options) ? body.options : [],
        matchPairs: Array.isArray(body.matchPairs) ? body.matchPairs : [],
        orderItems: Array.isArray(body.orderItems) ? body.orderItems : [],
        correctOptionId: body.correctOptionId ? String(body.correctOptionId) : null,
        acceptedAnswers: Array.isArray(body.acceptedAnswers) ? body.acceptedAnswers.map(String) : [],
        correctOrder: Array.isArray(body.correctOrder) ? body.correctOrder.map(String) : [],
        explanationEn: String(body.explanationEn ?? ""),
        explanationMn: String(body.explanationMn ?? ""),
        difficulty: (body.difficulty ?? "easy") as ChemDifficulty,
        marks: Math.max(1, Number(body.marks) || 1),
        timeLimitSec: body.timeLimitSec ? Number(body.timeLimitSec) : null,
        autoGrade: Boolean(body.autoGrade),
        createdBy: existing?.createdBy ?? account.id,
        updatedAt: new Date().toISOString(),
      };
      if (!question.prompt || !question.topicId) return null;
      if (existing) {
        Object.assign(existing, question);
        return existing;
      }
      store.questions.push(question);
      return question;
    });
    if (!saved) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    return NextResponse.json({ ok: true, question: saved });
  }

  if (action === "delete-question") {
    const id = String(body.id ?? "");
    const removed = await updateChemistryStore((store) => {
      const question = store.questions.find((item) => item.id === id);
      if (!question) return false;
      if (!teacherOwns(question.createdBy, account.id)) return false;
      store.questions = store.questions.filter((item) => item.id !== id);
      for (const assignment of store.assignments) {
        if (!teacherOwns(assignment.createdBy, account.id)) continue;
        assignment.questionIds = assignment.questionIds.filter((item) => item !== id);
      }
      return true;
    });
    return NextResponse.json({ ok: removed });
  }

  if (action === "assignment") {
    const saved = await updateChemistryStore((store) => {
      const id = String(body.id ?? "") || `asg-${randomBytes(6).toString("hex")}`;
      const existing = store.assignments.find((item) => item.id === id);
      if (existing && !teacherOwns(existing.createdBy, account.id)) return null;
      const questionIds: string[] = Array.isArray(body.questionIds) ? body.questionIds.map(String) : [];
      if (questionIds.some((questionId) => !teacherOwns(store.questions.find((item) => item.id === questionId)?.createdBy, account.id))) return null;
      if (body.topicId && !teacherCanUseTopic(store.topics.find((item) => item.id === String(body.topicId)), account.id, Boolean(existing))) return null;
      const bank: ChemExamBank =
        body.bank === "international" || body.bank === "eesh_variant" ? body.bank : "classroom";
      const assignment: ChemAssignment = {
        id,
        courseId: String(body.courseId ?? CHEM_COURSE_ID),
        bank,
        title: String(body.title ?? "").trim(),
        kind: body.kind === "practice" || body.kind === "final" ? body.kind : "topic_test",
        topicId: body.topicId ? String(body.topicId) : null,
        questionIds,
        timeLimitSec: body.timeLimitSec ? Number(body.timeLimitSec) : null,
        randomize: Boolean(body.randomize),
        status: body.status === "published" ? "published" : "draft",
        createdBy: existing?.createdBy ?? account.id,
        assignedStudentIds: Array.isArray(body.studentEmails)
          ? resolveStudentIds(body.studentEmails, store.accounts)
          : (existing?.assignedStudentIds ?? []),
        updatedAt: new Date().toISOString(),
      };
      if (!assignment.title || assignment.questionIds.length === 0) return null;
      if (existing) {
        Object.assign(existing, assignment);
        return existing;
      }
      store.assignments.push(assignment);
      return assignment;
    });
    if (!saved) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    return NextResponse.json({ ok: true, assignment: saved });
  }

  if (action === "googleForm") {
    const settings = parseGoogleFormSettings({
      formUrl: String(body.formUrl ?? ""),
      entries: body.entries && typeof body.entries === "object" ? body.entries as Record<string, string> : {},
    });
    if (!settings) return NextResponse.json({ ok: false, error: "form" }, { status: 400 });
    await updateChemistryStore((store) => {
      store.googleForm = settings;
    });
    return NextResponse.json({ ok: true, googleForm: readGoogleFormConfig(settings).status });
  }

  if (action === "review") {
    const submissionId = String(body.submissionId ?? "");
    const questionId = String(body.questionId ?? "");
    const decision = body.decision === "incorrect" ? "incorrect" : "correct";
    const updated = await updateChemistryStore((store) => {
      const submission = store.submissions.find((item) => item.id === submissionId && item.submittedAt);
      const question = store.questions.find((item) => item.id === questionId);
      const assignment = store.assignments.find((item) => item.id === submission?.assignmentId);
      if (!submission || !question || !teacherOwns(assignment?.createdBy, account.id)) return null;
      submission.marked = submission.marked.map((item) =>
        item.questionId === questionId ? applyTeacherMark(question, item, decision) : item,
      );
      const scored = rescore(submission.marked);
      submission.score = scored.score;
      submission.available = scored.available;
      submission.percent = scored.percent;
      submission.pendingReview = scored.pendingReview;
      return submission;
    });
    if (!updated) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    if (updated.mode === "test") {
      const store = await readChemistryStore();
      const student = store.accounts.find((item) => item.id === updated.studentId);
      const assignment = store.assignments.find((item) => item.id === updated.assignmentId);
      if (student && assignment) {
        const questions = assignment.questionIds
          .map((id) => store.questions.find((item) => item.id === id))
          .filter((item): item is NonNullable<typeof item> => Boolean(item));
        const googleForm = await sendChemistryResultToGoogleForm({
          student: {
            id: student.id,
            email: student.email,
            name: student.name,
            role: student.role,
            grade: student.grade,
          },
          assignment,
          submission: updated,
          questions,
          topics: store.topics,
          stored: store.googleForm,
        });
        await updateChemistryStore((data) => {
          const current = data.submissions.find((item) => item.id === updated.id);
          if (current) current.googleForm = googleForm;
        });
      }
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ ok: false, error: "action" }, { status: 400 });
}
