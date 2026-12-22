import type { ChemAccount, ChemRole, PublicAccount } from "./types";

export type AuthUser = {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown> | null;
  identities?: unknown[] | null;
};

export function metaString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

export function metaRole(value: unknown, fallback: ChemRole): ChemRole {
  return value === "teacher" || value === "student" ? value : fallback;
}

export function metaGrade(value: unknown, role: ChemRole, fallback: number | null) {
  if (role !== "student") return null;
  const grade = typeof value === "number" ? value : Number(value);
  return Number.isFinite(grade) && grade > 0 ? grade : fallback ?? 6;
}

export function classroomMetadata(input: { name: string; role: ChemRole; grade: number | null }) {
  return {
    name: input.name,
    role: input.role,
    grade: input.role === "student" ? input.grade ?? 6 : null,
  };
}

export function metadataHasClassroomRole(user: AuthUser) {
  return user.user_metadata?.role === "teacher" || user.user_metadata?.role === "student";
}

export function accountFromUser(user: AuthUser, local?: ChemAccount | PublicAccount | null): PublicAccount | null {
  const email = user.email?.trim().toLowerCase();
  if (!email) return null;
  const role = metaRole(user.user_metadata?.role, local?.role ?? "student");
  const name = metaString(user.user_metadata?.name) || local?.name || email.split("@")[0] || "Student";
  return {
    id: user.id,
    email,
    name,
    role,
    grade: metaGrade(user.user_metadata?.grade, role, local?.grade ?? 6),
  };
}
