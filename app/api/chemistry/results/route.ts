import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { buildErrorAnalysis, correctAnswerText, formatAnswer } from "@/lib/chemistry/review";
import { teacherOwns } from "@/lib/chemistry/ownership";
import { readChemistryStore } from "@/lib/chemistry/store";

export async function GET(request: Request) {
  const account = await currentChemistryAccount();
  if (!account) return NextResponse.json({ ok: false, error: "sign-in" }, { status: 401 });
  const id = new URL(request.url).searchParams.get("id");
  const store = await readChemistryStore();

  if (!id) {
    const rows = store.submissions
      .filter((item) => item.studentId === account.id && item.submittedAt)
      .map((item) => {
        const assignment = store.assignments.find((entry) => entry.id === item.assignmentId);
        return {
          id: item.id,
          title: assignment?.title ?? item.assignmentId,
          submittedAt: item.submittedAt,
          score: item.score,
          available: item.available,
          percent: item.percent,
          pendingReview: item.pendingReview,
        };
      });
    return NextResponse.json({ ok: true, results: rows });
  }

  const submission = store.submissions.find((item) => item.id === id);
  if (!submission || !submission.submittedAt) {
    return NextResponse.json({ ok: false, error: "missing" }, { status: 404 });
  }
  if (account.role === "student" && submission.studentId !== account.id) {
    return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
  }
  if (account.role === "teacher") {
    const assignment = store.assignments.find((item) => item.id === submission.assignmentId);
    if (!teacherOwns(assignment?.createdBy, account.id)) {
      return NextResponse.json({ ok: false, error: "forbidden" }, { status: 403 });
    }
  }

  const assignment = store.assignments.find((item) => item.id === submission.assignmentId);
  const review = submission.marked.map((marked) => {
    const question = store.questions.find((item) => item.id === marked.questionId);
    return {
      questionId: marked.questionId,
      prompt: question?.prompt ?? "",
      type: question?.type ?? "short_answer",
      topicId: question?.topicId ?? "",
      value: marked.value,
      status: marked.status,
      marksEarned: marked.marksEarned,
      marksAvailable: marked.marksAvailable,
      explanationEn: question?.explanationEn ?? "",
      explanationMn: question?.explanationMn ?? "",
      correctOptionId: question?.correctOptionId ?? null,
      acceptedAnswers: question?.acceptedAnswers ?? [],
      matchPairs: question?.matchPairs ?? [],
      correctOrder: question?.correctOrder ?? [],
      options: question?.options ?? [],
      orderItems: question?.orderItems ?? [],
      yourAnswer: formatAnswer(question, marked.value),
      correctAnswer: correctAnswerText(question),
    };
  });

  const topicMap = new Map<string, { earned: number; available: number }>();
  for (const item of review) {
    if (item.status === "blank" || item.status === "pending") continue;
    const current = topicMap.get(item.topicId) ?? { earned: 0, available: 0 };
    current.earned += item.marksEarned;
    current.available += item.marksAvailable;
    topicMap.set(item.topicId, current);
  }

  return NextResponse.json({
    ok: true,
    result: {
      id: submission.id,
      title: assignment?.title ?? "",
      score: submission.score,
      available: submission.available,
      percent: submission.percent,
      pendingReview: submission.pendingReview,
      submittedAt: submission.submittedAt,
      review,
      topics: [...topicMap.entries()].map(([topicId, marks]) => ({
        topicId,
        title: store.topics.find((topic) => topic.id === topicId)?.title ?? { mn: topicId, en: topicId },
        ...marks,
      })),
      analysis: buildErrorAnalysis({
        marked: submission.marked,
        questions: store.questions,
        topics: store.topics,
      }),
    },
  });
}
