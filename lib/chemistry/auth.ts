import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { supabasePublicConfig } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";
import { readChemistryStore, updateChemistryStore } from "./store";
import { CHEM_SESSION_COOKIE, type ChemAccount, type ChemRole, type PublicAccount } from "./types";

function hashPassword(password: string, salt: string) {
  return scryptSync(password, salt, 32).toString("hex");
}

function publicAccount(account: ChemAccount): PublicAccount {
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    role: account.role,
    grade: account.grade,
  };
}

export function chemistryAuthMode() {
  return supabasePublicConfig() ? "supabase" : "local";
}

export async function currentChemistryAccount(): Promise<PublicAccount | null> {
  if (supabasePublicConfig()) {
    const supabase = await supabaseServer();
    if (supabase) {
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (user?.email) {
        const store = readChemistryStore();
        const existing = store.accounts.find((item) => item.email === user.email?.toLowerCase());
        if (existing) return publicAccount(existing);
      }
    }
  }

  const jar = await cookies();
  const sessionId = jar.get(CHEM_SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  const store = readChemistryStore();
  const session = store.sessions.find((item) => item.id === sessionId);
  if (!session) return null;
  const account = store.accounts.find((item) => item.id === session.accountId);
  return account ? publicAccount(account) : null;
}

export async function registerChemistryAccount(input: {
  email: string;
  password: string;
  name: string;
  role: ChemRole;
  grade: number | null;
}) {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const password = input.password;
  if (!email.includes("@") || password.length < 8 || name.length < 2) {
    return { ok: false as const, error: "invalid" };
  }

  if (supabasePublicConfig()) {
    const supabase = await supabaseServer();
    if (supabase) {
      const { error } = await supabase.auth.signUp({ email, password });
      if (error) return { ok: false as const, error: "auth" };
    }
  }

  return updateChemistryStore((store) => {
    if (store.accounts.some((item) => item.email === email)) {
      return { ok: false as const, error: "exists" };
    }
    const salt = randomBytes(16).toString("hex");
    const account: ChemAccount = {
      id: `chem-${randomBytes(8).toString("hex")}`,
      email,
      name,
      role: input.role,
      grade: input.role === "student" ? input.grade ?? 6 : null,
      salt,
      passwordHash: hashPassword(password, salt),
      createdAt: new Date().toISOString(),
    };
    store.accounts.push(account);
    const session = {
      id: randomBytes(24).toString("hex"),
      accountId: account.id,
      createdAt: new Date().toISOString(),
    };
    store.sessions.push(session);
    return { ok: true as const, account: publicAccount(account), sessionId: session.id };
  });
}

export async function signInChemistryAccount(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();

  if (supabasePublicConfig()) {
    const supabase = await supabaseServer();
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return { ok: false as const, error: "auth" };
    }
  }

  return updateChemistryStore((store) => {
    const account = store.accounts.find((item) => item.email === email);
    if (!account) return { ok: false as const, error: "auth" };
    const given = Buffer.from(hashPassword(password, account.salt), "hex");
    const saved = Buffer.from(account.passwordHash, "hex");
    if (given.length !== saved.length || !timingSafeEqual(given, saved)) {
      return { ok: false as const, error: "auth" };
    }
    const session = {
      id: randomBytes(24).toString("hex"),
      accountId: account.id,
      createdAt: new Date().toISOString(),
    };
    store.sessions.push(session);
    return { ok: true as const, account: publicAccount(account), sessionId: session.id };
  });
}

export async function signOutChemistryAccount() {
  const jar = await cookies();
  const sessionId = jar.get(CHEM_SESSION_COOKIE)?.value;
  if (!sessionId) return;
  await updateChemistryStore((store) => {
    store.sessions = store.sessions.filter((item) => item.id !== sessionId);
  });
}

export function sessionCookie(sessionId: string) {
  return {
    name: CHEM_SESSION_COOKIE,
    value: sessionId,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  };
}
