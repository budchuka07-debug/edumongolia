import { cookies } from "next/headers";
import { findEntitlement } from "@/lib/payments/store";
import { isReaderId, READER_COOKIE } from "@/lib/payments/reader";
import { productKey } from "@/lib/payments/pricing";
import type { ChemLesson, PublicAccount } from "./types";

export async function currentReaderId() {
  const jar = await cookies();
  const readerId = jar.get(READER_COOKIE)?.value;
  return isReaderId(readerId) ? readerId : null;
}

export function lessonIsOpen(lesson: ChemLesson, account: PublicAccount | null, readerId: string | null) {
  if (lesson.access !== "paid") return true;
  if (account?.role === "teacher" && (!lesson.createdBy || lesson.createdBy === account.id)) return true;
  if (!readerId) return false;
  return Boolean(findEntitlement(readerId, productKey("lesson", lesson.id)));
}

export function lockedLesson(lesson: ChemLesson) {
  return {
    id: lesson.id,
    courseId: lesson.courseId,
    topicId: lesson.topicId,
    slug: lesson.slug,
    title: lesson.title,
    published: lesson.published,
    access: lesson.access,
    createdBy: lesson.createdBy,
    body: [],
    slides: null,
    locked: true,
  };
}
