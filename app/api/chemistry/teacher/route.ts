import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { googleFormDeskSettings, parseGoogleFormSettings, readGoogleFormConfig, sendChemistryResultToGoogleForm } from "@/lib/chemistry/google-form";
import { chemistryStorageStatus, lessonFileLinks, recordLessonLinksInSupabase } from "@/lib/chemistry/storage";
import { saveSchoolCode, schoolCodeConfigured } from "@/lib/chemistry/school";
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
  const store = readChemistryStore();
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
    if (item.createdBy && item.createdBy !== account.id) return false;
    return true;
  });

  const submissions = store.submissions
    .filter((item) => item.submittedAt)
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
    topics: store.topics,
    lessons: store.lessons.filter((item) => !item.createdBy || item.createdBy === account.id),
    questions,
    assignments: store.assignments.filter((item) => !item.createdBy || item.createdBy === account.id),
    submissions,
    googleForm: googleFormDeskSettings(store.googleForm),
    storage: chemistryStorageStatus(),
    schoolCodeSet: schoolCodeConfigured(),
    otherSchoolsPay: store.otherSchoolsPay === true,
    paymentConnected: false,
  });
}

export async function POST(request: Request) {
  const account = await teacherAccount();
  if (!account) return NextResponse.json({ ok: false, error: "teacher" }, { status: 401 });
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
      const created: ChemTopic = {
        id: `topic-${randomBytes(6).toString("hex")}`,
        courseId: String(body.courseId ?? CHEM_COURSE_ID),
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

  if (action === "lesson") {
    const topicId = String(body.topicId ?? "");
    const titleEn = String(body.titleEn ?? "").trim();
    const titleMn = String(body.titleMn ?? "").trim() || titleEn;
    const bodyEn = String(body.bodyEn ?? "").trim();
    const bodyMn = String(body.bodyMn ?? "").trim() || bodyEn;
    const filesPending = body.slidesPending === true || body.filesPending === true;
    if (!topicId || !titleEn) return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
    const saved = await updateChemistryStore((store) => {
      const topic = store.topics.find((item) => item.id === topicId);
      if (!topic) return null;
      const slugBase = topic.slug || titleEn.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const existing = store.lessons.find((item) => item.topicId === topicId && item.createdBy === account.id);
      if (!bodyEn && !filesPending && !existing?.slides && !(existing?.images && existing.images.length)) return null;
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
      if (existing?.createdBy && existing.createdBy !== account.id) return null;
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
      if (question.createdBy && question.createdBy !== account.id) return false;
      store.questions = store.questions.filter((item) => item.id !== id);
      for (const assignment of store.assignments) {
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
      if (existing?.createdBy && existing.createdBy !== account.id) return null;
      const bank: ChemExamBank =
        body.bank === "international" || body.bank === "eesh_variant" ? body.bank : "classroom";
      const assignment: ChemAssignment = {
        id,
        courseId: String(body.courseId ?? CHEM_COURSE_ID),
        bank,
        title: String(body.title ?? "").trim(),
        kind: body.kind === "practice" || body.kind === "final" ? body.kind : "topic_test",
        topicId: body.topicId ? String(body.topicId) : null,
        questionIds: Array.isArray(body.questionIds) ? body.questionIds.map(String) : [],
        timeLimitSec: body.timeLimitSec ? Number(body.timeLimitSec) : null,
        randomize: Boolean(body.randomize),
        status: body.status === "published" ? "published" : "draft",
        createdBy: existing?.createdBy ?? account.id,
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
      if (!submission || !question) return null;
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
      const store = readChemistryStore();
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
