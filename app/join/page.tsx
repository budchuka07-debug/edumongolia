import type { Metadata } from "next";
import Link from "next/link";
import { EmailAuth } from "@/components/platform/email-auth";

export const metadata: Metadata = { title: "Бүртгэл" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1 className="font-heading text-3xl font-semibold">Бүртгэл</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">Багш, сургалтын төвийн өргөдөл үнэгүй. Имэйл баталгаажуулалт Supabase Auth дээр. Төлбөр энэ алхамд байхгүй.</p>
      <div className="mt-6 max-w-md"><EmailAuth /></div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Link href="/join/teacher" className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">Багш</Link>
        <Link href="/join/center" className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">Сургалтын төв</Link>
        <Link href="/register/student" className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">Сурагч</Link>
        <Link href="/account" className="rounded-2xl bg-card p-5 ring-1 ring-foreground/10">Нэвтрэх</Link>
      </div>
    </div>
  );
}
