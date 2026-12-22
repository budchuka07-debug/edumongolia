import { cookies } from "next/headers";
import { findEntitlement } from "@/lib/payments/store";
import { isReaderId, READER_COOKIE } from "@/lib/payments/reader";
import { productKey } from "@/lib/payments/pricing";
import { publicFileLinks } from "./storage";
import { readChemistryStore } from "./store";
import type { ChemLesson, PublicAccount } from "./types";

export async function currentReaderId() {
  const jar = await cookies();
  const readerId = jar.get(READER_COOKIE)?.value;
  return isReaderId(readerId) ? readerId : null;
}

export function lessonNeedsPaidAccess(lesson: ChemLesson) {
  if (lesson.access === "paid") return true;
  return readChemistryStore().otherSchoolsPay === true;
}

export function lessonIsOpen(
  lesson: ChemLesson,
  account: PublicAccount | null,
  readerId: string | null,
  schoolAccess = false,
) {
  if (account?.role === "teacher" && (!lesson.createdBy || lesson.createdBy === account.id)) return true;
  if (!lessonNeedsPaidAccess(lesson)) return true;
  if (schoolAccess) return true;
  if (!readerId) return false;
  return Boolean(findEntitlement(readerId, productKey("lesson", lesson.id)));
}

export function publicLesson(lesson: ChemLesson) {
  return {
    ...lesson,
    images: (lesson.images ?? []).map((image) => ({
      originalName: image.originalName,
      storedName: image.storedName,
    })),
    fileLinks: publicFileLinks(lesson.fileLinks),
    locked: false,
  };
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
    images: null,
    fileLinks: null,
    locked: true,
  };
}
