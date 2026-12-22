import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { sendChemistryResultToGoogleForm } from "@/lib/chemistry/google-form";
import { gradeAttempt, gradeOne } from "@/lib/chemistry/grade";
import { toPublicQuestion } from "@/lib/chemistry/public";
import { studentCanSeeAssignment } from "@/lib/chemistry/ownership";
import { readChemistryStore, updateChemistryStore } from "@/lib/chemistry/store";
import type { ChemAnswerValue, ChemQuestion } from "@/lib/chemistry/types";

function shuffle<T>(items: T[]) {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = copy[index];
    copy[index] = copy[swap];
    copy[swap] = current;
  }
  return copy;
}

function questionsFor(ids: string[], storeQuestions: ChemQuestion[]) {
  return ids
    .map((id) => storeQuestions.find((item) => item.id === id))
    .filter((item): item is ChemQuestion => Boolean(item));
}

export async function POST(request: Request) {
  const account = await currentChemistryAccount();
  if (!account) return NextResponse.json({ ok: false, error: "sign-in" }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const action = String(body.action ?? "");

  if (action === "start") {
    const assignmentId = String(body.assignmentId ?? "");
    const store = await readChemistryStore();
    const assignment = store.assignments.find((item) => item.id === assignmentId && item.status === "published");
    if (!assignment) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    if (!studentCanSeeAssignment(assignment, account, store.enrollments ?? [])) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    }
    const mode = assignment.kind === "practice" ? "practice" as const : "test" as const;
    const ids = assignment.randomize && mode === "test" ? shuffle(assignment.questionIds) : assignment.questionIds;
    const questions = questionsFor(ids, store.questions).map((question) => {
      const publicQuestion = toPublicQuestion(question);
      if (assignment.randomize && publicQuestion.options.length > 1) {
        publicQuestion.options = shuffle(publicQuestion.options);
      }
      if (assignment.randomize && publicQuestion.matchRight.length > 1) {
        publicQuestion.matchRight = shuffle(publicQuestion.matchRight);
      }
      if (assignment.randomize && publicQuestion.orderItems.length > 1) {
        publicQuestion.orderItems = shuffle(publicQuestion.orderItems);
      }
      return publicQuestion;
    });

    const submission = await updateChemistryStore((data) => {
      const open = data.submissions.find(
        (item) => item.assignmentId === assignment.id && item.studentId === account.id && !item.submittedAt,
      );
      if (open) return open;
      const created = {
        id: `sub-${randomBytes(8).toString("hex")}`,
        assignmentId: assignment.id,
        studentId: account.id,
        mode,
        startedAt: new Date().toISOString(),
        submittedAt: null,
        answers: {},
        marked: [],
        score: 0,
        available: 0,
        percent: null,
        pendingReview: false,
      };
      data.submissions.push(created);
      return created;
    });

    return NextResponse.json({
      ok: true,
      submissionId: submission.id,
      mode,
      title: assignment.title,
      timeLimitSec: assignment.timeLimitSec,
      questions,
    });
  }

  if (action === "check") {
    if (account.role !== "student" && account.role !== "teacher") {
      return NextResponse.json({ ok: false, error: "sign-in" }, { status: 401 });
    }
    const submissionId = String(body.submissionId ?? "");
    const questionId = String(body.questionId ?? "");
    const value = (body.value ?? {}) as ChemAnswerValue;
    const store = await readChemistryStore();
    const submission = store.submissions.find((item) => item.id === submissionId && item.studentId === account.id);
    if (!submission || submission.mode !== "practice" || submission.submittedAt) {
      return NextResponse.json({ ok: false, error: "closed" }, { status: 400 });
    }
    const assignment = store.assignments.find((item) => item.id === submission.assignmentId);
    if (!assignment || !studentCanSeeAssignment(assignment, account, store.enrollments ?? [])) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    }
    const question = store.questions.find((item) => item.id === questionId);
    if (!question) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    const marked = gradeOne(question, value);
    await updateChemistryStore((data) => {
      const current = data.submissions.find((item) => item.id === submissionId);
      if (!current) return;
      current.answers[questionId] = value;
      const progress = data.progress.find((item) => item.studentId === account.id);
      if (!progress) {
        data.progress.push({ studentId: account.id, lessonIds: [], practiceQuestionIds: [questionId] });
      } else if (!progress.practiceQuestionIds.includes(questionId)) {
        progress.practiceQuestionIds.push(questionId);
      }
    });
    return NextResponse.json({
      ok: true,
      marked: {
        status: marked.status,
        marksEarned: marked.marksEarned,
        marksAvailable: marked.marksAvailable,
      },
      correctOptionId: question.correctOptionId,
      acceptedAnswers: question.acceptedAnswers,
      matchPairs: question.matchPairs,
      correctOrder: question.correctOrder,
      explanationEn: question.explanationEn,
      explanationMn: question.explanationMn,
    });
  }

  if (action === "submit") {
    const submissionId = String(body.submissionId ?? "");
    const answers = (body.answers ?? {}) as Record<string, ChemAnswerValue>;
    const store = await readChemistryStore();
    const submission = store.submissions.find((item) => item.id === submissionId && item.studentId === account.id);
    if (!submission) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    if (submission.submittedAt) return NextResponse.json({ ok: false, error: "already" }, { status: 400 });
    const assignment = store.assignments.find((item) => item.id === submission.assignmentId);
    if (!assignment) return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    if (!studentCanSeeAssignment(assignment, account, store.enrollments ?? [])) {
      return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
    }
    const questions = questionsFor(assignment.questionIds, store.questions);
    const graded = gradeAttempt(questions, answers);

    const submittedAt = new Date().toISOString();
    await updateChemistryStore((data) => {
      const current = data.submissions.find((item) => item.id === submissionId);
      if (!current || current.submittedAt) return;
      current.answers = answers;
      current.marked = graded.marked;
      current.score = graded.score;
      current.available = graded.available;
      current.percent = graded.percent;
      current.pendingReview = graded.pendingReview;
      current.submittedAt = submittedAt;
    });

    if (submission.mode === "test") {
      const googleForm = await sendChemistryResultToGoogleForm({
        student: account,
        assignment,
        submission: {
          ...submission,
          answers,
          marked: graded.marked,
          score: graded.score,
          available: graded.available,
          percent: graded.percent,
          pendingReview: graded.pendingReview,
          submittedAt,
        },
        questions,
        topics: store.topics,
        stored: store.googleForm,
      });
      await updateChemistryStore((data) => {
        const current = data.submissions.find((item) => item.id === submissionId);
        if (current) current.googleForm = googleForm;
      });
    }

    return NextResponse.json({ ok: true, submissionId });
  }

  return NextResponse.json({ ok: false, error: "action" }, { status: 400 });
}
