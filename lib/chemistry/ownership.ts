import type { ChemAssignment, ChemEnrollment, ChemLesson, PublicAccount } from "./types";

export function teacherOwns(createdBy: string | null | undefined, teacherId: string) {
  return createdBy === teacherId;
}

export function teacherCanUseCourse(createdBy: string | null | undefined, teacherId: string) {
  return !createdBy || createdBy === teacherId;
}

export function teacherCanUseTopic(
  topic: { createdBy: string | null } | undefined,
  teacherId: string,
  existingOwned = false,
) {
  if (!topic) return false;
  if (teacherOwns(topic.createdBy, teacherId)) return true;
  return existingOwned && !topic.createdBy;
}

export function studentCanSeeOwned(
  item: { createdBy: string | null; assignedStudentIds?: string[] | null },
  account: PublicAccount | null,
  enrollments: ChemEnrollment[],
) {
  if (!item.createdBy) return true;
  if (account?.role === "teacher" && account.id === item.createdBy) return true;
  if (!account || account.role !== "student") return false;
  if (item.assignedStudentIds && item.assignedStudentIds.length > 0) {
    return item.assignedStudentIds.includes(account.id);
  }
  return enrollments.some((entry) => entry.teacherId === item.createdBy && entry.studentId === account.id);
}

export function studentCanSeeLesson(lesson: ChemLesson, account: PublicAccount | null, enrollments: ChemEnrollment[]) {
  return studentCanSeeOwned(lesson, account, enrollments);
}

export function studentCanSeeAssignment(assignment: ChemAssignment, account: PublicAccount | null, enrollments: ChemEnrollment[]) {
  return studentCanSeeOwned(assignment, account, enrollments);
}

export function resolveStudentIds(emails: unknown, accounts: Array<{ id: string; email: string; role: string }>) {
  if (!Array.isArray(emails)) return [];
  const wanted = emails.map((item) => String(item).trim().toLowerCase()).filter(Boolean);
  return accounts
    .filter((account) => account.role === "student" && wanted.includes(account.email.toLowerCase()))
    .map((account) => account.id);
}
