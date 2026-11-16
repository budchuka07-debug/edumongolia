import type { Metadata } from "next";
import Link from "next/link";
import { CenterJoinForm } from "@/components/platform/join-forms";

export const metadata: Metadata = { title: "Сургалтын төвийн өргөдөл" };

export default function Page() {
  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:py-12">
      <Link href="/join" className="text-sm font-medium text-primary">Бүртгэл рүү</Link>
      <h1 className="mt-4 font-heading text-3xl font-semibold">Сургалтын төвийн өргөдөл</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Бүртгэл үнэгүй. Төлөв pending байна. Зөвхөн super admin батална.</p>
      <CenterJoinForm />
    </div>
  );
}
