import type { Metadata } from "next";
import Link from "next/link";
import { TeacherJoinForm } from "@/components/platform/join-forms";

export const metadata: Metadata = { title: "Багшийн өргөдөл" };

export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <Link href="/join" className="text-sm font-medium text-primary">Бүртгэл рүү</Link>
      <h1 className="mt-4 font-heading text-3xl font-semibold">Багшийн өргөдөл</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Бүртгэл үнэгүй. Төлөв pending байна. Зөвхөн super admin батална. Төлбөртэй шалгалт одоогоор хаалттай.</p>
      <TeacherJoinForm />
    </div>
  );
}
