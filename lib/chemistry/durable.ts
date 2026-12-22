import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { emptyStore, mergeSeed } from "./seed";
import { chemistryStorageStatus, chemistrySupabaseUrl } from "./storage";
import type { ChemStoreData } from "./types";

export const CHEMISTRY_CLASSROOM_STORE_ID = "classroom";
export const CHEMISTRY_LESSON_BUCKET = "chemistry-lesson-files";

export type ChemistryDurableStatus = {
  configured: boolean;
  ready: boolean;
  missing: string[];
  error: string | null;
  sqlFile: "supabase/chemistry-classroom-store.sql";
};

let lastDurableError: string | null = null;

function envValue(name: string) {
  return process.env[name]?.trim() ?? "";
}

export function chemistryDurableConfigured() {
  return chemistryStorageStatus().configured;
}

export function chemistryDurableStatus(): ChemistryDurableStatus {
  const storage = chemistryStorageStatus();
  return {
    configured: storage.configured,
    ready: storage.configured && !lastDurableError,
    missing: storage.missing,
    error: lastDurableError,
    sqlFile: "supabase/chemistry-classroom-store.sql",
  };
}

export function rememberDurableError(message: string | null) {
  lastDurableError = message;
}

function durableClient(): SupabaseClient | null {
  if (!chemistryDurableConfigured()) return null;
  return createClient(chemistrySupabaseUrl(), envValue("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function asStore(payload: unknown): ChemStoreData {
  const parsed = payload && typeof payload === "object" ? (payload as Partial<ChemStoreData>) : {};
  return mergeSeed({
    accounts: Array.isArray(parsed.accounts) ? parsed.accounts : [],
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    courses: Array.isArray(parsed.courses) ? parsed.courses : [],
    topics: Array.isArray(parsed.topics) ? parsed.topics : [],
    lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
    questions: Array.isArray(parsed.questions) ? parsed.questions : [],
    assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
    submissions: Array.isArray(parsed.submissions) ? parsed.submissions : [],
    progress: Array.isArray(parsed.progress) ? parsed.progress : [],
    googleForm: parsed.googleForm ?? null,
    schoolAccess: parsed.schoolAccess ?? null,
    schoolSessions: Array.isArray(parsed.schoolSessions) ? parsed.schoolSessions : [],
    otherSchoolsPay: parsed.otherSchoolsPay === true,
    enrollments: Array.isArray(parsed.enrollments) ? parsed.enrollments : [],
  });
}

export function classroomPayloadFromStore(data: ChemStoreData): ChemStoreData {
  return {
    accounts: data.accounts,
    sessions: data.sessions,
    courses: data.courses.filter((item) => item.createdBy),
    topics: data.topics.filter((item) => item.createdBy),
    lessons: data.lessons.filter((item) => item.createdBy),
    questions: data.questions.filter((item) => item.createdBy),
    assignments: data.assignments.filter((item) => item.createdBy),
    submissions: data.submissions,
    progress: data.progress,
    googleForm: data.googleForm,
    schoolAccess: data.schoolAccess,
    schoolSessions: data.schoolSessions,
    otherSchoolsPay: data.otherSchoolsPay === true,
    enrollments: data.enrollments,
  };
}

export function storeFromClassroomPayload(payload: unknown): ChemStoreData {
  return asStore(payload);
}

export async function loadDurableClassroomStore(): Promise<ChemStoreData | null> {
  const client = durableClient();
  if (!client) {
    rememberDurableError(null);
    return null;
  }
  const result = await client
    .from("chemistry_classroom_store")
    .select("payload")
    .eq("id", CHEMISTRY_CLASSROOM_STORE_ID)
    .maybeSingle();
  if (result.error) {
    rememberDurableError(result.error.message);
    return null;
  }
  rememberDurableError(null);
  if (!result.data) return emptyStore();
  return asStore(result.data.payload);
}

export async function saveDurableClassroomStore(data: ChemStoreData) {
  const client = durableClient();
  if (!client) return { ok: false as const, skipped: true as const };
  const saved = await client.from("chemistry_classroom_store").upsert({
    id: CHEMISTRY_CLASSROOM_STORE_ID,
    payload: classroomPayloadFromStore(data),
    updated_at: new Date().toISOString(),
  });
  if (saved.error) {
    rememberDurableError(saved.error.message);
    return { ok: false as const, skipped: false as const, error: saved.error.message };
  }
  rememberDurableError(null);
  return { ok: true as const, skipped: false as const };
}

function lessonObjectPath(lessonId: string, storedName: string) {
  if (!/^lesson-[a-z0-9-]+$/.test(lessonId)) return null;
  if (!/^(original\.(ppt|pptx)|slide-\d+\.png|image-\d+\.(png|jpg|webp))$/.test(storedName)) return null;
  return `${lessonId}/${storedName}`;
}

export async function uploadDurableLessonFile(input: {
  lessonId: string;
  storedName: string;
  bytes: Buffer;
  contentType: string;
}) {
  const client = durableClient();
  const objectPath = lessonObjectPath(input.lessonId, input.storedName);
  if (!client || !objectPath) return { ok: false as const, skipped: !client };
  const uploaded = await client.storage.from(CHEMISTRY_LESSON_BUCKET).upload(objectPath, input.bytes, {
    contentType: input.contentType,
    upsert: true,
  });
  if (uploaded.error) {
    rememberDurableError(uploaded.error.message);
    return { ok: false as const, skipped: false as const, error: uploaded.error.message };
  }
  return { ok: true as const, skipped: false as const };
}

export async function downloadDurableLessonFile(lessonId: string, storedName: string) {
  const client = durableClient();
  const objectPath = lessonObjectPath(lessonId, storedName);
  if (!client || !objectPath) return null;
  const downloaded = await client.storage.from(CHEMISTRY_LESSON_BUCKET).download(objectPath);
  if (downloaded.error || !downloaded.data) return null;
  return Buffer.from(await downloaded.data.arrayBuffer());
}
