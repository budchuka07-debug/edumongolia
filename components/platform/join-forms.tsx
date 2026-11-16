"use client";

import { useState } from "react";
import { submitCenterApplication, submitTeacherApplication } from "@/app/join/actions";
import { Button } from "@/components/ui/button";

const field = "mt-1 h-11 w-full rounded-xl border border-border bg-background px-3";

function note(error: string) {
  if (error === "supabase-not-configured") return "Supabase холбогдоогүй. NEXT_PUBLIC_SUPABASE_URL ба NEXT_PUBLIC_SUPABASE_ANON_KEY хэрэгтэй. Өргөдөл хадгалагдаагүй.";
  if (error === "sign-in-required") return "Эхлээд имэйлээр нэвтэрнэ. Бүртгэл баталгаажсан хэрэглэгч өргөдөл илгээнэ.";
  if (error === "name") return "Нэрээ бичнэ.";
  return "Хадгалж чадсангүй. Дахин оролдоно.";
}

export function TeacherJoinForm() {
  const [message, setMessage] = useState("");
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await submitTeacherApplication({
      fullName: String(data.get("fullName") ?? ""),
      phone: String(data.get("phone") ?? ""),
      biography: String(data.get("biography") ?? ""),
      education: String(data.get("education") ?? ""),
      experience: String(data.get("experience") ?? ""),
      subjects: String(data.get("subjects") ?? ""),
    });
    setMessage(result.ok ? "Өргөдөл хүлээгдэж буй төлөвт хадгалагдлаа. Өөрөө батлах боломжгүй." : note(result.error));
  }
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">Бүтэн нэр<input className={field} name="fullName" required /></label>
      <label className="block text-sm font-medium">Утас<input className={field} name="phone" /></label>
      <label className="block text-sm font-medium">Боловсрол<input className={field} name="education" /></label>
      <label className="block text-sm font-medium">Туршлага<input className={field} name="experience" /></label>
      <label className="block text-sm font-medium">Заах хичээл, таслалаар<input className={field} name="subjects" /></label>
      <label className="block text-sm font-medium">Танилцуулга<textarea className={`${field} h-28 py-2`} name="biography" /></label>
      <Button type="submit">Өргөдөл илгээх</Button>
      {message ? <p className="text-sm leading-6">{message}</p> : null}
    </form>
  );
}

export function CenterJoinForm() {
  const [message, setMessage] = useState("");
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const result = await submitCenterApplication({
      organizationName: String(data.get("organizationName") ?? ""),
      registrationNumber: String(data.get("registrationNumber") ?? ""),
      address: String(data.get("address") ?? ""),
      phone: String(data.get("phone") ?? ""),
      website: String(data.get("website") ?? ""),
      description: String(data.get("description") ?? ""),
      subjects: String(data.get("subjects") ?? ""),
    });
    setMessage(result.ok ? "Байгууллагын өргөдөл хүлээгдэж байна. Өөрөө батлах боломжгүй." : note(result.error));
  }
  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <label className="block text-sm font-medium">Байгууллагын нэр<input className={field} name="organizationName" required /></label>
      <label className="block text-sm font-medium">Регистрийн дугаар<input className={field} name="registrationNumber" /></label>
      <label className="block text-sm font-medium">Хаяг<input className={field} name="address" /></label>
      <label className="block text-sm font-medium">Утас<input className={field} name="phone" /></label>
      <label className="block text-sm font-medium">Вэб<input className={field} name="website" /></label>
      <label className="block text-sm font-medium">Хичээл, таслалаар<input className={field} name="subjects" /></label>
      <label className="block text-sm font-medium">Танилцуулга<textarea className={`${field} h-28 py-2`} name="description" /></label>
      <Button type="submit">Өргөдөл илгээх</Button>
      {message ? <p className="text-sm leading-6">{message}</p> : null}
    </form>
  );
}
