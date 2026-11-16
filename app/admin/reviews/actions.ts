"use server";

import { supabaseServer } from "@/lib/supabase/server";

export async function reviewApplication(formData: FormData) {
  const supabase = await supabaseServer();
  if (!supabase) return;
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const reason = String(formData.get("reason") ?? "");
  const kind = String(formData.get("kind") ?? "");
  if (kind !== "teacher" && kind !== "center") return;
  const fn = kind === "teacher" ? "review_teacher_application" : "review_center_application";
  await supabase.rpc(fn, { application_id: id, decision, reason });
}
