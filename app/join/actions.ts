"use server";

import { supabaseServer } from "@/lib/supabase/server";

export type JoinResult = { ok: true } | { ok: false; error: string };

async function requireUser() {
  const supabase = await supabaseServer();
  if (!supabase) return { supabase: null, userId: null as string | null, error: "supabase-not-configured" as const };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, userId: null, error: "sign-in-required" as const };
  return { supabase, userId: data.user.id, error: null };
}

export async function submitTeacherApplication(input: {
  fullName: string;
  phone: string;
  biography: string;
  education: string;
  experience: string;
  subjects: string;
}): Promise<JoinResult> {
  const gate = await requireUser();
  if (!gate.supabase || !gate.userId) return { ok: false, error: gate.error ?? "sign-in-required" };
  const fullName = input.fullName.trim();
  if (!fullName) return { ok: false, error: "name" };
  const { error } = await gate.supabase.from("teacher_applications").insert({
    profile_id: gate.userId,
    full_name: fullName,
    phone: input.phone.trim(),
    biography: input.biography.trim(),
    education: input.education.trim(),
    experience: input.experience.trim(),
    subjects: input.subjects.split(",").map((item) => item.trim()).filter(Boolean),
    status: "pending",
  });
  if (error) return { ok: false, error: "save" };
  return { ok: true };
}

export async function submitCenterApplication(input: {
  organizationName: string;
  registrationNumber: string;
  address: string;
  phone: string;
  website: string;
  description: string;
  subjects: string;
}): Promise<JoinResult> {
  const gate = await requireUser();
  if (!gate.supabase || !gate.userId) return { ok: false, error: gate.error ?? "sign-in-required" };
  const organizationName = input.organizationName.trim();
  if (!organizationName) return { ok: false, error: "name" };
  const { error } = await gate.supabase.from("center_applications").insert({
    profile_id: gate.userId,
    organization_name: organizationName,
    registration_number: input.registrationNumber.trim(),
    address: input.address.trim(),
    phone: input.phone.trim(),
    website: input.website.trim(),
    description: input.description.trim(),
    subjects: input.subjects.split(",").map((item) => item.trim()).filter(Boolean),
    status: "pending",
  });
  if (error) return { ok: false, error: "save" };
  return { ok: true };
}
