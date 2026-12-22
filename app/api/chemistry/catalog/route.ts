import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { currentReaderId, lessonIsOpen } from "@/lib/chemistry/access";
import { currentSchoolAccess } from "@/lib/chemistry/school";
import { studentCanSeeAssignment, studentCanSeeLesson } from "@/lib/chemistry/ownership";
import { readChemistryStore } from "@/lib/chemistry/store";

export async function GET() {
  const account = await currentChemistryAccount();
  const readerId = await currentReaderId();
  const schoolAccess = await currentSchoolAccess();
  const store = await readChemistryStore();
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
  const visibleLessons = store.lessons.filter((item) => item.published && studentCanSeeLesson(item, account, store.enrollments ?? []));
  const lessons = await Promise.all(
    visibleLessons.map(async (item) => ({
      id: item.id,
      courseId: item.courseId,
      topicId: item.topicId,
      slug: item.slug,
      title: item.title,
      access: item.access,
      locked: !(await lessonIsOpen(item, account, readerId, schoolAccess)),
    })),
  );

  return NextResponse.json({
    ok: true,
    account,
    courses: store.courses.filter((course) => {
      if (!course.published) return false;
      if (!course.createdBy) return true;
      if (account?.role === "teacher" && course.createdBy === account.id) return true;
      return store.lessons.some((lesson) => lesson.courseId === course.id && lesson.published && studentCanSeeLesson(lesson, account, store.enrollments ?? []));
    }),
    topics: store.topics.filter((topic) =>
      store.lessons.some((lesson) => lesson.topicId === topic.id && lesson.published && studentCanSeeLesson(lesson, account, store.enrollments ?? [])),
    ),
    lessons,
    assignments: store.assignments
      .filter((item) => item.status === "published" && studentCanSeeAssignment(item, account, store.enrollments ?? []))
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
      classroom: store.questions.filter((item) => item.bank === "classroom" && (!item.createdBy || store.assignments.some((assignment) => assignment.questionIds.includes(item.id) && assignment.status === "published" && studentCanSeeAssignment(assignment, account, store.enrollments ?? [])))).length,
      international: store.questions.filter((item) => item.bank === "international" && (!item.createdBy || store.assignments.some((assignment) => assignment.questionIds.includes(item.id) && assignment.status === "published" && studentCanSeeAssignment(assignment, account, store.enrollments ?? [])))).length,
      eesh_variant: store.questions.filter((item) => item.bank === "eesh_variant" && (!item.createdBy || store.assignments.some((assignment) => assignment.questionIds.includes(item.id) && assignment.status === "published" && studentCanSeeAssignment(assignment, account, store.enrollments ?? [])))).length,
    },
    paymentConnected: false,
    schoolAccess,
    progress,
    submissions,
  });
}
