import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { supabasePublicConfig } from "@/lib/supabase/env";
import { supabaseServer } from "@/lib/supabase/server";
import {
  accountFromUser,
  classroomMetadata,
  metadataHasClassroomRole,
  type AuthUser,
} from "./auth-account";
import { mapChemistryAuthError } from "./auth-errors";
import { ChemistryStoreError, readChemistryStore, updateChemistryStore } from "./store";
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

function authFailure(error: unknown) {
  const message = error instanceof Error ? error.message : "Supabase Auth failed.";
  return mapChemistryAuthError({ message });
}

async function localAccountByEmail(email: string) {
  try {
    const store = await readChemistryStore();
    return store.accounts.find((item) => item.email === email) ?? null;
  } catch {
    return null;
  }
}

async function rememberClassroomAccount(account: PublicAccount, password?: string) {
  try {
    await updateChemistryStore((store) => {
      const existing = store.accounts.find((item) => item.email === account.email);
      const salt = existing?.salt || randomBytes(16).toString("hex");
      const passwordHash = password ? hashPassword(password, salt) : existing?.passwordHash || hashPassword(randomBytes(16).toString("hex"), salt);
      const next: ChemAccount = {
        id: account.id,
        email: account.email,
        name: account.name,
        role: account.role,
        grade: account.grade,
        salt,
        passwordHash,
        createdAt: existing?.createdAt ?? new Date().toISOString(),
      };
      if (existing) {
        Object.assign(existing, next);
      } else {
        store.accounts.push(next);
      }
      return next;
    });
  } catch (error) {
    if (!(error instanceof ChemistryStoreError)) throw error;
  }
}

async function localSessionFor(accountId: string) {
  try {
    return await updateChemistryStore((store) => {
      const session = {
        id: randomBytes(24).toString("hex"),
        accountId,
        createdAt: new Date().toISOString(),
      };
      store.sessions.push(session);
      return session.id;
    });
  } catch (error) {
    if (!(error instanceof ChemistryStoreError)) throw error;
    return null;
  }
}

async function persistClassroomMetadata(
  supabase: NonNullable<Awaited<ReturnType<typeof supabaseServer>>>,
  account: PublicAccount,
) {
  try {
    await supabase.auth.updateUser({ data: classroomMetadata(account) });
  } catch {
    // The signed-in session still stands if metadata cannot be rewritten.
  }
}

async function classroomAccountFromUser(user: AuthUser) {
  const email = user.email?.trim().toLowerCase() ?? "";
  const local = metadataHasClassroomRole(user) ? null : await localAccountByEmail(email);
  return accountFromUser(user, local);
}

export function chemistryAuthMode() {
  return supabasePublicConfig() ? "supabase" : "local";
}

export async function currentChemistryAccount(): Promise<PublicAccount | null> {
  if (supabasePublicConfig()) {
    const supabase = await supabaseServer();
    if (supabase) {
      try {
        const { data } = await supabase.auth.getUser();
        const user = data.user;
        if (user?.email) {
          const account = await classroomAccountFromUser(user);
          if (account) return account;
        }
      } catch {
        // Fall through to the local classroom cookie if Supabase Auth cannot be reached.
      }
    }
  }

  const jar = await cookies();
  const sessionId = jar.get(CHEM_SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  try {
    const store = await readChemistryStore();
    const session = store.sessions.find((item) => item.id === sessionId);
    if (!session) return null;
    const account = store.accounts.find((item) => item.id === session.accountId);
    return account ? publicAccount(account) : null;
  } catch {
    return null;
  }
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
  const grade = input.role === "student" ? input.grade ?? 6 : null;
  if (!email.includes("@") || password.length < 8 || name.length < 2) {
    return { ok: false as const, error: "invalid" as const };
  }

  if (supabasePublicConfig()) {
    const supabase = await supabaseServer();
    if (!supabase) return { ok: false as const, error: "auth" as const, detail: "Supabase is not available." };
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: classroomMetadata({ name, role: input.role, grade }) },
      });
      if (error) return mapChemistryAuthError(error);
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return { ok: false as const, error: "exists" as const };
      }
      const account = data.user ? accountFromUser(data.user) : null;
      if (!account) return { ok: false as const, error: "auth" as const, detail: "Supabase did not return an account." };
      const signedIn = { ...account, name, role: input.role, grade };
      if (!data.session) {
        await rememberClassroomAccount(signedIn, password);
        return { ok: true as const, confirm: true as const, account: null, sessionId: null };
      }
      await persistClassroomMetadata(supabase, signedIn);
      await rememberClassroomAccount(signedIn, password);
      const sessionId = await localSessionFor(signedIn.id);
      return { ok: true as const, account: signedIn, sessionId };
    } catch (error) {
      return authFailure(error);
    }
  }

  return updateChemistryStore((store) => {
    if (store.accounts.some((item) => item.email === email)) {
      return { ok: false as const, error: "exists" as const };
    }
    const salt = randomBytes(16).toString("hex");
    const account: ChemAccount = {
      id: `chem-${randomBytes(8).toString("hex")}`,
      email,
      name,
      role: input.role,
      grade,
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
    if (!supabase) return { ok: false as const, error: "auth" as const, detail: "Supabase is not available." };
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return mapChemistryAuthError(error);
      const account = data.user ? await classroomAccountFromUser(data.user) : null;
      if (!account) return { ok: false as const, error: "auth" as const, detail: "Supabase did not return an account." };
      if (data.user && !metadataHasClassroomRole(data.user)) {
        await persistClassroomMetadata(supabase, account);
      }
      await rememberClassroomAccount(account, password);
      const sessionId = await localSessionFor(account.id);
      return { ok: true as const, account, sessionId };
    } catch (error) {
      return authFailure(error);
    }
  }

  return updateChemistryStore((store) => {
    const account = store.accounts.find((item) => item.email === email);
    if (!account) return { ok: false as const, error: "credentials" as const };
    const given = Buffer.from(hashPassword(password, account.salt), "hex");
    const saved = Buffer.from(account.passwordHash, "hex");
    if (given.length !== saved.length || !timingSafeEqual(given, saved)) {
      return { ok: false as const, error: "credentials" as const };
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
  if (supabasePublicConfig()) {
    const supabase = await supabaseServer();
    if (supabase) {
      try {
        await supabase.auth.signOut();
      } catch {
        // Clear the classroom cookie even if Supabase Auth cannot be reached.
      }
    }
  }
  const jar = await cookies();
  const sessionId = jar.get(CHEM_SESSION_COOKIE)?.value;
  if (!sessionId) return;
  try {
    await updateChemistryStore((store) => {
      store.sessions = store.sessions.filter((item) => item.id !== sessionId);
    });
  } catch (error) {
    if (!(error instanceof ChemistryStoreError)) throw error;
  }
}

export function sessionCookie(sessionId: string) {
  return {
    name: CHEM_SESSION_COOKIE,
    value: sessionId,
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    secure: process.env.NODE_ENV === "production",
  };
}
