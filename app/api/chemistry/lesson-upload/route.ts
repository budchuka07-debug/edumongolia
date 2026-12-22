import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import {
  MAX_IMAGE_BYTES,
  MAX_SLIDE_BYTES,
  detectLessonImage,
  detectSlideKind,
  lessonImagePath,
  lessonSlideDir,
  storeLessonImage,
  storeLessonSlides,
} from "@/lib/chemistry/slides";
import {
  chemistryStorageStatus,
  lessonFileLinks,
  recordLessonLinksInSupabase,
  uploadLessonFileOutsideSupabase,
} from "@/lib/chemistry/storage";
import { teacherCanUseTopic } from "@/lib/chemistry/ownership";
import { readChemistryStore, updateChemistryStore } from "@/lib/chemistry/store";
import type { ChemLessonImage } from "@/lib/chemistry/types";

export const maxDuration = 120;

async function hostLocalFile(lessonId: string, fileName: string, contentType: string) {
  const dir = lessonSlideDir(lessonId);
  if (!dir) return { host: "local" as const, externalUrl: null };
  const local = path.join(dir, fileName);
  if (!fs.existsSync(local)) return { host: "local" as const, externalUrl: null };
  return uploadLessonFileOutsideSupabase({
    bytes: fs.readFileSync(local),
    fileName,
    contentType,
  });
}

export async function POST(request: Request) {
  const account = await currentChemistryAccount();
  if (!account || account.role !== "teacher") {
    return NextResponse.json({ ok: false, error: "teacher" }, { status: 401 });
  }

  const form = await request.formData();
  const topicId = String(form.get("topicId") ?? "");
  const files = form.getAll("file").filter((item): item is File => item instanceof File);
  if (!topicId || files.length === 0) {
    return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
  }

  const store = readChemistryStore();
  const topic = store.topics.find((item) => item.id === topicId);
  const existing = store.lessons.find((item) => item.topicId === topicId && item.createdBy === account.id);
  if (!existing) return NextResponse.json({ ok: false, error: "lesson" }, { status: 400 });
  if (!teacherCanUseTopic(topic, account.id, true)) return NextResponse.json({ ok: false, error: "topic" }, { status: 400 });

  let slides = existing.slides ?? null;
  const images: ChemLessonImage[] = [...(existing.images ?? [])];
  const hostedFiles = new Map<string, { host: "local" | "cloudinary"; externalUrl: string | null }>();

  for (const file of files) {
    if (file.size <= 0 || file.size > MAX_SLIDE_BYTES) {
      return NextResponse.json({ ok: false, error: "size" }, { status: 400 });
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const slideKind = detectSlideKind(file.name, bytes);
    if (slideKind) {
      slides = await storeLessonSlides({ lessonId: existing.id, fileName: file.name, bytes });
      if (!slides) return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
      const contentType =
        slideKind === "pptx"
          ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
          : "application/vnd.ms-powerpoint";
      hostedFiles.set(`original.${slideKind}`, await hostLocalFile(existing.id, `original.${slideKind}`, contentType));
      for (let index = 1; index <= slides.slideCount; index += 1) {
        hostedFiles.set(`slide-${index}.png`, await hostLocalFile(existing.id, `slide-${index}.png`, "image/png"));
      }
      continue;
    }

    const image = detectLessonImage(file.name, bytes, file.type);
    if (!image) return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
    if (bytes.length > MAX_IMAGE_BYTES) return NextResponse.json({ ok: false, error: "size" }, { status: 400 });
    const stored = storeLessonImage({
      lessonId: existing.id,
      fileName: file.name,
      bytes,
      mime: file.type,
      index: images.length + 1,
    });
    if (!stored) return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
    const hosted = await uploadLessonFileOutsideSupabase({
      bytes,
      fileName: stored.storedName,
      contentType: stored.contentType,
    });
    images.push({
      originalName: stored.originalName,
      storedName: stored.storedName,
      host: hosted.host,
      externalUrl: hosted.externalUrl,
    });
    lessonImagePath(existing.id, stored.storedName);
  }

  const saved = await updateChemistryStore((data) => {
    const current = data.lessons.find((item) => item.id === existing.id);
    if (!current) return null;
    current.slides = slides;
    current.images = images;
    current.fileLinks = lessonFileLinks(current).map((link) => {
      const hosted = hostedFiles.get(link.storedName);
      if (!hosted) return link;
      return { ...link, host: hosted.host, externalUrl: hosted.externalUrl };
    });
    return current;
  });
  if (saved) await recordLessonLinksInSupabase(saved);

  return NextResponse.json({
    ok: true,
    lessonId: existing.id,
    slides,
    images: images.map((image) => ({ originalName: image.originalName, storedName: image.storedName })),
    storage: chemistryStorageStatus(),
  });
}
