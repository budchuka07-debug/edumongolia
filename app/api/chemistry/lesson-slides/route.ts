import fs from "node:fs";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { currentReaderId, lessonIsOpen } from "@/lib/chemistry/access";
import { currentSchoolAccess } from "@/lib/chemistry/school";
import { studentCanSeeLesson } from "@/lib/chemistry/ownership";
import { lessonImagePath, slideFilePath } from "@/lib/chemistry/slides";
import { downloadDurableLessonFile } from "@/lib/chemistry/durable";
import { downloadExternalLessonFile } from "@/lib/chemistry/storage";
import { readChemistryStore } from "@/lib/chemistry/store";

async function readLessonBytes(
  localPath: string | null,
  lessonId: string,
  storedName: string,
  externalUrl?: string | null,
) {
  if (localPath) {
    try {
      return fs.readFileSync(/*turbopackIgnore: true*/ localPath);
    } catch {
      // Fall through to the outside file host when the local copy is missing.
    }
  }
  if (externalUrl) {
    const hosted = await downloadExternalLessonFile(externalUrl);
    if (hosted) return hosted;
  }
  return downloadDurableLessonFile(lessonId, storedName);
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug") ?? "";
  const partParam = url.searchParams.get("part");
  const part = partParam === "original" || partParam === "image" ? partParam : "slide";
  const slideNumber = Number(url.searchParams.get("n") ?? "1");
  const store = await readChemistryStore();
  const lesson = store.lessons.find((item) => item.slug === slug && item.published);
  if (!lesson) return new Response("Not found", { status: 404 });

  const account = await currentChemistryAccount();
  if (!studentCanSeeLesson(lesson, account, store.enrollments ?? [])) {
    return new Response("Not found", { status: 404 });
  }
  const readerId = await currentReaderId();
  const schoolAccess = await currentSchoolAccess();
  if (!(await lessonIsOpen(lesson, account, readerId, schoolAccess))) {
    return NextResponse.json({ ok: false, error: "paid" }, { status: 403 });
  }

  if (part === "image") {
    const image = lesson.images?.[slideNumber - 1];
    if (!image) return new Response("Not found", { status: 404 });
    const bytes = await readLessonBytes(lessonImagePath(lesson.id, image.storedName), lesson.id, image.storedName, image.externalUrl);
    if (!bytes) return new Response("Not found", { status: 404 });
    const extension = image.storedName.split(".").pop();
    const type = extension === "png" ? "image/png" : extension === "webp" ? "image/webp" : "image/jpeg";
    return new Response(bytes, {
      headers: {
        "Content-Type": type,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  }

  if (!lesson.slides) return new Response("Not found", { status: 404 });
  const fileName = part === "original" ? `original.${lesson.slides.kind}` : `slide-${slideNumber}.png`;
  const link = lesson.fileLinks?.find((item) => item.storedName === fileName);
  const bytes = await readLessonBytes(slideFilePath(lesson.id, part, slideNumber, lesson.slides.kind), lesson.id, fileName, link?.externalUrl);
  if (!bytes) return new Response("Not found", { status: 404 });
  if (part === "original") {
    const type =
      lesson.slides.kind === "pptx"
        ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        : "application/vnd.ms-powerpoint";
    return new Response(bytes, {
      headers: {
        "Content-Type": type,
        "Content-Disposition": `attachment; filename="${lesson.slides.originalName.replace(/"/g, "")}"`,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, no-store",
      },
    });
  }
  return new Response(bytes, {
    headers: {
      "Content-Type": "image/png",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
