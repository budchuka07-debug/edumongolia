import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { ChemLesson, ChemLessonFileLink } from "./types";

export type ChemistryStorageStatus = {
  configured: boolean;
  projectUrlSet: boolean;
  fileHost: "local" | "cloudinary";
  missing: string[];
};

function envValue(name: string) {
  return process.env[name]?.trim() ?? "";
}

export function chemistrySupabaseUrl() {
  return envValue("NEXT_PUBLIC_SUPABASE_URL") || envValue("SUPABASE_URL");
}

export function chemistryCloudinaryConfig() {
  const cloudName = envValue("EDU_CHEMISTRY_CLOUDINARY_CLOUD_NAME");
  const preset = envValue("EDU_CHEMISTRY_CLOUDINARY_UPLOAD_PRESET");
  if (!cloudName || !preset) return null;
  return { cloudName, preset };
}

export function chemistryStorageStatus(): ChemistryStorageStatus {
  const missing: string[] = [];
  const url = chemistrySupabaseUrl();
  const serviceKey = envValue("SUPABASE_SERVICE_ROLE_KEY");
  if (!url) missing.push("NEXT_PUBLIC_SUPABASE_URL");
  if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  return {
    configured: missing.length === 0,
    projectUrlSet: Boolean(url),
    fileHost: chemistryCloudinaryConfig() ? "cloudinary" : "local",
    missing,
  };
}

function recordsClient(): SupabaseClient | null {
  const status = chemistryStorageStatus();
  if (!status.configured) return null;
  return createClient(chemistrySupabaseUrl(), envValue("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function classroomFileHref(slug: string, part: "original" | "slide" | "image", slideNumber?: number) {
  const params = new URLSearchParams({ slug, part });
  if (slideNumber) params.set("n", String(slideNumber));
  return `/api/chemistry/lesson-slides?${params.toString()}`;
}

export function lessonFileLinks(lesson: ChemLesson): ChemLessonFileLink[] {
  const links: ChemLessonFileLink[] = [];
  if (lesson.slides) {
    links.push({
      kind: "original",
      storedName: `original.${lesson.slides.kind}`,
      originalName: lesson.slides.originalName,
      href: classroomFileHref(lesson.slug, "original"),
      host: "local",
      externalUrl: null,
    });
    if (lesson.slides.preview === "images") {
      for (let index = 1; index <= lesson.slides.slideCount; index += 1) {
        links.push({
          kind: "slide",
          storedName: `slide-${index}.png`,
          originalName: `${lesson.slides.originalName} ${index}`,
          href: classroomFileHref(lesson.slug, "slide", index),
          host: "local",
          externalUrl: null,
        });
      }
    }
  }
  for (const [index, image] of (lesson.images ?? []).entries()) {
    links.push({
      kind: "image",
      storedName: image.storedName,
      originalName: image.originalName,
      href: classroomFileHref(lesson.slug, "image", index + 1),
      host: image.host === "cloudinary" ? "cloudinary" : "local",
      externalUrl: image.externalUrl ?? null,
    });
  }
  return links;
}

export function publicFileLinks(links: ChemLessonFileLink[] | null | undefined) {
  return (links ?? []).map((link) => ({
    kind: link.kind,
    storedName: link.storedName,
    originalName: link.originalName,
    href: link.href,
    host: link.host,
  }));
}

export async function uploadLessonFileOutsideSupabase(input: {
  bytes: Buffer;
  fileName: string;
  contentType: string;
}) {
  const cloudinary = chemistryCloudinaryConfig();
  if (!cloudinary) return { host: "local" as const, externalUrl: null };
  const form = new FormData();
  form.set("file", new Blob([new Uint8Array(input.bytes)], { type: input.contentType }), input.fileName);
  form.set("upload_preset", cloudinary.preset);
  form.set("folder", "edumongolia/chemistry-lessons");
  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudinary.cloudName}/auto/upload`, {
    method: "POST",
    body: form,
  });
  const body = (await response.json().catch(() => null)) as { secure_url?: string } | null;
  if (!response.ok || !body?.secure_url) return { host: "local" as const, externalUrl: null };
  return { host: "cloudinary" as const, externalUrl: body.secure_url };
}

export async function downloadExternalLessonFile(externalUrl: string) {
  const cloudinary = chemistryCloudinaryConfig();
  if (!cloudinary) return null;
  let parsed: URL;
  try {
    parsed = new URL(externalUrl);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.hostname !== "res.cloudinary.com") return null;
  if (!parsed.pathname.startsWith(`/${cloudinary.cloudName}/`)) return null;
  const response = await fetch(parsed);
  if (!response.ok) return null;
  return Buffer.from(await response.arrayBuffer());
}

export async function recordLessonLinksInSupabase(lesson: ChemLesson) {
  const client = recordsClient();
  if (!client) return { ok: false as const, skipped: true as const };
  const links = lesson.fileLinks ?? lessonFileLinks(lesson);
  const record = await client.from("chemistry_lesson_records").upsert({
    id: lesson.id,
    slug: lesson.slug,
    title_en: lesson.title.en,
    title_mn: lesson.title.mn,
    access: lesson.access,
    published: lesson.published,
    video_url: lesson.videoUrl ?? null,
    updated_at: new Date().toISOString(),
  });
  if (record.error) return { ok: false as const, skipped: false as const, error: record.error.message };
  const cleared = await client.from("chemistry_lesson_files").delete().eq("lesson_id", lesson.id);
  if (cleared.error) return { ok: false as const, skipped: false as const, error: cleared.error.message };
  if (links.length === 0) return { ok: true as const, skipped: false as const };
  const inserted = await client.from("chemistry_lesson_files").insert(
    links.map((link) => ({
      lesson_id: lesson.id,
      stored_name: link.storedName,
      kind: link.kind,
      original_name: link.originalName,
      href: link.href,
      host: link.host,
      external_url: link.externalUrl,
    })),
  );
  if (inserted.error) return { ok: false as const, skipped: false as const, error: inserted.error.message };
  return { ok: true as const, skipped: false as const };
}
