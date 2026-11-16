"use server";

import { supabaseServer } from "@/lib/supabase/server";

export async function signUpWithEmail(email: string, password: string) {
  const supabase = await supabaseServer();
  if (!supabase) return { ok: false as const, error: "supabase-not-configured" };
  const { error } = await supabase.auth.signUp({ email: email.trim(), password });
  if (error) return { ok: false as const, error: "auth" };
  return { ok: true as const };
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = await supabaseServer();
  if (!supabase) return { ok: false as const, error: "supabase-not-configured" };
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false as const, error: "auth" };
  return { ok: true as const };
}
