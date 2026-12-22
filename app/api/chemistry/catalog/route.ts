import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { currentReaderId, lessonIsOpen } from "@/lib/chemistry/access";
import { currentSchoolAccess } from "@/lib/chemistry/school";
import { readChemistryStore } from "@/lib/chemistry/store";

export async function GET() {
  const account = await currentChemistryAccount();
  const readerId = await currentReaderId();
  const schoolAccess = await currentSchoolAccess();
  const store = readChemistryStore();
  const progress = account
    ? store.progress.find((item) => item.studentId === account.id) ?? {
        studentId: account.id,
        lessonIds: [],
        practiceQuestionIds: [],
      }
    : null;
  const submissions = account
    ? store.submissions
        .filter((item) => item.studentId === account.id && item.submittedAt)
        .map((item) => ({
          id: item.id,
          assignmentId: item.assignmentId,
          submittedAt: item.submittedAt,
          score: item.score,
          available: item.available,
          percent: item.percent,
          pendingReview: item.pendingReview,
        }))
    : [];

  return NextResponse.json({
    ok: true,
    account,
    courses: store.courses.filter((item) => item.published),
    topics: store.topics,
    lessons: store.lessons.filter((item) => item.published).map((item) => ({
      id: item.id,
      courseId: item.courseId,
      topicId: item.topicId,
      slug: item.slug,
      title: item.title,
      access: item.access,
      locked: !lessonIsOpen(item, account, readerId, schoolAccess),
    })),
    assignments: store.assignments
      .filter((item) => item.status === "published")
      .map((item) => ({
        id: item.id,
        courseId: item.courseId,
        bank: item.bank,
        title: item.title,
        kind: item.kind,
        topicId: item.topicId,
        questionCount: item.questionIds.length,
        timeLimitSec: item.timeLimitSec,
      })),
    banks: {
      classroom: store.questions.filter((item) => item.bank === "classroom").length,
      international: store.questions.filter((item) => item.bank === "international").length,
      eesh_variant: store.questions.filter((item) => item.bank === "eesh_variant").length,
    },
    paymentConnected: false,
    schoolAccess,
    progress,
    submissions,
  });
}
