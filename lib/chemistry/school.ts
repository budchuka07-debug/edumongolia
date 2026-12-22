import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { readChemistryStore, updateChemistryStore } from "./store";
import { CHEM_SCHOOL_COOKIE } from "./types";

function hashCode(code: string, salt: string) {
  return scryptSync(code, salt, 32).toString("hex");
}

function safeEqual(left: string, right: string) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function schoolCodeConfigured() {
  const envCode = process.env.EDU_CHEMISTRY_SCHOOL_CODE?.trim() ?? "";
  return Boolean(envCode || (await readChemistryStore()).schoolAccess?.codeHash);
}

export async function schoolCodeMatches(code: string) {
  const trimmed = code.trim();
  if (!trimmed) return false;
  const envCode = process.env.EDU_CHEMISTRY_SCHOOL_CODE?.trim() ?? "";
  if (envCode) return safeEqual(trimmed, envCode);
  const access = (await readChemistryStore()).schoolAccess;
  if (!access) return false;
  return safeEqual(hashCode(trimmed, access.salt), access.codeHash);
}

export async function saveSchoolCode(code: string) {
  const trimmed = code.trim();
  if (trimmed.length < 4 || trimmed.length > 64) return false;
  const salt = randomBytes(16).toString("hex");
  await updateChemistryStore((store) => {
    store.schoolAccess = { salt, codeHash: hashCode(trimmed, salt) };
  });
  return true;
}

export async function grantSchoolSession() {
  const id = randomBytes(16).toString("hex");
  await updateChemistryStore((store) => {
    store.schoolSessions = [...(store.schoolSessions ?? []), { id, createdAt: new Date().toISOString() }].slice(-200);
  });
  return id;
}

export async function currentSchoolAccess() {
  const jar = await cookies();
  const id = jar.get(CHEM_SCHOOL_COOKIE)?.value;
  if (!id) return false;
  return Boolean((await readChemistryStore()).schoolSessions?.some((item) => item.id === id));
}

export function schoolCookie(id: string) {
  return {
    name: CHEM_SCHOOL_COOKIE,
    value: id,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  };
}
