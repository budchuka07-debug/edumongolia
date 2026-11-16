"use client";

import { useState } from "react";
import { signInWithEmail, signUpWithEmail } from "@/app/join/auth-actions";
import { Button } from "@/components/ui/button";

const field = "mt-1 h-11 w-full rounded-xl border border-border bg-background px-3";

export function EmailAuth() {
  const [message, setMessage] = useState("");
  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const password = String(data.get("password") ?? "");
    const mode = String(data.get("mode") ?? "in");
    const result = mode === "up" ? await signUpWithEmail(email, password) : await signInWithEmail(email, password);
    if (result.ok && mode === "up") setMessage("Имэйлийн баталгаажуулах холбоос очно. Дараа нь нэвтэрч өргөдөл илгээнэ.");
    else if (result.ok) setMessage("Нэвтэрлээ.");
    else if (result.error === "supabase-not-configured") setMessage("Supabase холбогдоогүй. NEXT_PUBLIC_SUPABASE_URL ба NEXT_PUBLIC_SUPABASE_ANON_KEY-г сервер дээр тавина.");
    else setMessage("Имэйл эсвэл нууц үг таарсангүй.");
  }
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <label className="block text-sm font-medium">Имэйл<input className={field} name="email" type="email" required /></label>
      <label className="block text-sm font-medium">Нууц үг<input className={field} name="password" type="password" minLength={8} required /></label>
      <div className="flex gap-2">
        <Button type="submit" name="mode" value="up">Бүртгүүлэх</Button>
        <Button type="submit" name="mode" value="in" variant="outline">Нэвтрэх</Button>
      </div>
      {message ? <p className="text-sm leading-6">{message}</p> : null}
    </form>
  );
}
