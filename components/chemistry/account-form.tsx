"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { chemistryAuthMessage } from "@/lib/chemistry/auth-errors";
import { chemCopy } from "@/lib/chemistry/copy";
import type { PublicAccount } from "@/lib/chemistry/types";

const field = "mt-1 h-11 w-full rounded-xl border border-border bg-background px-3";

export function ChemistryAccountForm() {
  const { locale } = useI18n();
  const t = chemCopy[locale];
  const [account, setAccount] = useState<PublicAccount | null>(null);
  const [mode, setMode] = useState("local");
  const [message, setMessage] = useState("");
  const [schoolCode, setSchoolCode] = useState("");
  const [schoolMessage, setSchoolMessage] = useState("");
  const [schoolGranted, setSchoolGranted] = useState(false);

  useEffect(() => {
    fetch("/api/chemistry/school-code")
      .then((response) => response.json())
      .then((data) => setSchoolGranted(Boolean(data.granted)))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    fetch("/api/chemistry/auth")
      .then((response) => response.json())
      .then((data) => {
        setAccount(data.account ?? null);
        setMode(data.mode ?? "local");
      })
      .catch(() => undefined);
  }, []);

  async function send(action: "up" | "in" | "out", form?: HTMLFormElement) {
    const data = form ? new FormData(form) : new FormData();
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    if (action === "up" && (name.length < 2 || !email.includes("@") || password.length < 8)) {
      setMessage(t.authInvalid);
      return;
    }
    if (action === "in" && (!email.includes("@") || password.length < 8)) {
      setMessage(t.authInvalid);
      return;
    }
    const response = await fetch("/api/chemistry/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action,
        email,
        password,
        name,
        role: String(data.get("role") ?? "student"),
        grade: Number(data.get("grade") ?? 6),
      }),
    });
    const result = await response.json();
    if (result.confirm) {
      setAccount(null);
      setMessage(t.confirmEmail);
      window.dispatchEvent(new Event("chemistry-auth-changed"));
      return;
    }
    if (!result.ok) {
      setMessage(chemistryAuthMessage(result.error, result.detail, t));
      return;
    }
    if (action === "out") {
      setAccount(null);
      setMessage("");
      window.dispatchEvent(new Event("chemistry-auth-changed"));
      return;
    }
    const current = await fetch("/api/chemistry/auth").then((response) => response.json()).catch(() => null);
    setAccount(current?.account ?? result.account ?? null);
    setMessage(t.saved);
    window.dispatchEvent(new Event("chemistry-auth-changed"));
  }

  if (account) {
    return (
      <div className="max-w-md space-y-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/10">
        <p className="font-heading text-xl font-semibold">{account.name}</p>
        <p className="text-sm text-muted-foreground">{account.email} · {account.role === "teacher" ? t.roleTeacher : t.roleStudent}</p>
        <Button type="button" onClick={() => send("out")}>{t.logout}</Button>
        {account.role === "student" ? (
          <form
            className="space-y-3"
            onSubmit={async (event) => {
              event.preventDefault();
              const opened = await fetch("/api/chemistry/school-code", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: schoolCode }),
              });
              setSchoolGranted(opened.ok);
              setSchoolMessage(opened.ok ? t.schoolCodeAccepted : t.schoolCodeRejected);
            }}
          >
            <label className="block text-sm font-medium">{t.schoolCodeEnter}
              <input className={field} value={schoolCode} onChange={(event) => setSchoolCode(event.target.value)} autoComplete="off" />
            </label>
            <Button type="submit">{t.schoolCodeOpen}</Button>
            {schoolGranted ? <p className="text-sm">{t.schoolCodeAccepted}</p> : null}
            {schoolMessage ? <p className="text-sm">{schoolMessage}</p> : null}
          </form>
        ) : null}
      </div>
    );
  }

  return (
    <form
      className="max-w-md space-y-4 rounded-2xl bg-card p-5 ring-1 ring-foreground/10"
      onSubmit={(event) => event.preventDefault()}
    >
      <p className="text-sm leading-6 text-muted-foreground">{mode === "supabase" ? t.supabaseAuth : t.localAuth}</p>
      <label className="block text-sm font-medium">{t.name}<input className={field} name="name" minLength={2} autoComplete="name" /></label>
      <label className="block text-sm font-medium">{t.email}<input className={field} name="email" type="email" required autoComplete="email" /></label>
      <label className="block text-sm font-medium">{t.password}<input className={field} name="password" type="password" minLength={8} required autoComplete="current-password" /></label>
      <label className="block text-sm font-medium">
        {t.roleStudent} / {t.roleTeacher}
        <select className={field} name="role" defaultValue="student">
          <option value="student">{t.roleStudent}</option>
          <option value="teacher">{t.roleTeacher}</option>
        </select>
      </label>
      <label className="block text-sm font-medium">{t.grade}<input className={field} name="grade" defaultValue="6" /></label>
      <div className="flex gap-2">
        <Button type="button" onClick={(event) => send("up", event.currentTarget.form ?? undefined)}>{t.register}</Button>
        <Button type="button" variant="outline" onClick={(event) => send("in", event.currentTarget.form ?? undefined)}>{t.login}</Button>
      </div>
      {message ? <p className="text-sm">{message}</p> : null}
    </form>
  );
}
