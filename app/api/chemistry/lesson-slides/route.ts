import fs from "node:fs";
import { NextResponse } from "next/server";
import { currentChemistryAccount } from "@/lib/chemistry/auth";
import { currentReaderId, lessonIsOpen } from "@/lib/chemistry/access";
import { slideFilePath } from "@/lib/chemistry/slides";
import { readChemistryStore } from "@/lib/chemistry/store";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slug = url.searchParams.get("slug") ?? "";
  const part = url.searchParams.get("part") === "original" ? "original" : "slide";
  const slideNumber = Number(url.searchParams.get("n") ?? "1");
  const store = readChemistryStore();
  const lesson = store.lessons.find((item) => item.slug === slug && item.published);
  if (!lesson?.slides) return new Response("Not found", { status: 404 });

  const account = await currentChemistryAccount();
  const readerId = await currentReaderId();
  if (!lessonIsOpen(lesson, account, readerId)) {
    return NextResponse.json({ ok: false, error: "paid" }, { status: 403 });
  }

  const file = slideFilePath(lesson.id, part, slideNumber, lesson.slides.kind);
  if (!file) return new Response("Not found", { status: 404 });
  try {
    const bytes = fs.readFileSync(/*turbopackIgnore: true*/ file);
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
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
