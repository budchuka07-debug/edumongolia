import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { MAX_SLIDE_BYTES, detectSlideKind, storeLessonSlides } from "@/lib/chemistry/slides";
import { readChemistryStore, updateChemistryStore } from "@/lib/chemistry/store";

export const maxDuration = 120;

export async function POST(request: Request) {
  const account = await currentChemistryAccount();
  if (!account || account.role !== "teacher") {
    return NextResponse.json({ ok: false, error: "teacher" }, { status: 401 });
  }

  const form = await request.formData();
  const file = form.get("file");
  const topicId = String(form.get("topicId") ?? "");
  if (!(file instanceof File) || !topicId) {
    return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_SLIDE_BYTES) {
    return NextResponse.json({ ok: false, error: "size" }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!detectSlideKind(file.name, bytes)) {
    return NextResponse.json({ ok: false, error: "file" }, { status: 400 });
  }

  const store = readChemistryStore();
  const topic = store.topics.find((item) => item.id === topicId);
  if (!topic) return NextResponse.json({ ok: false, error: "topic" }, { status: 400 });
  const existing = store.lessons.find((item) => item.topicId === topicId && item.createdBy === account.id);
  if (!existing) return NextResponse.json({ ok: false, error: "lesson" }, { status: 400 });
  const slides = await storeLessonSlides({ lessonId: existing.id, fileName: file.name, bytes });
  if (!slides) return NextResponse.json({ ok: false, error: "file" }, { status: 400 });

  await updateChemistryStore((data) => {
    const current = data.lessons.find((item) => item.id === existing.id);
    if (current) current.slides = slides;
  });

  return NextResponse.json({ ok: true, lessonId: existing.id, slides });
}
