import type { Metadata } from "next";
import { reviewApplication } from "./actions";
import { supabaseServer } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Өргөдлийн хяналт", robots: { index: false, follow: false } };

export default async function Page() {
  const supabase = await supabaseServer();
  if (!supabase) {
    return <main className="mx-auto max-w-3xl px-4 py-12 text-sm">Supabase холбогдоогүй тул өргөдөл харагдахгүй.</main>;
  }
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    return <main className="mx-auto max-w-3xl px-4 py-12 text-sm">Нэвтэрнэ.</main>;
  }
  const { data: role } = await supabase.from("user_roles").select("role").eq("profile_id", userData.user.id).eq("role", "super_admin").maybeSingle();
  if (!role) {
    return <main className="mx-auto max-w-3xl px-4 py-12 text-sm">Энэ хуудас зөвхөн super admin-д.</main>;
  }
  const [{ data: teachers }, { data: centers }] = await Promise.all([
    supabase.from("teacher_applications").select("id, full_name, status, created_at").order("created_at", { ascending: false }).limit(50),
    supabase.from("center_applications").select("id, organization_name, status, created_at").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="font-heading text-3xl font-semibold">Өргөдөл</h1>
      <section className="mt-6">
        <h2 className="font-heading text-xl font-semibold">Багш</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(teachers ?? []).map((row) => (
            <li key={row.id}>
              {row.full_name} · {row.status}
              {row.status === "pending" ? (
                <form action={reviewApplication} className="mt-1 flex gap-2">
                  <input type="hidden" name="kind" value="teacher" />
                  <input type="hidden" name="id" value={row.id} />
                  <input name="reason" placeholder="Татгалзах шалтгаан" className="h-9 rounded-lg border px-2 text-sm" />
                  <button name="decision" value="approved" className="text-sm font-medium">Батлах</button>
                  <button name="decision" value="rejected" className="text-sm font-medium">Татгалзах</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-6">
        <h2 className="font-heading text-xl font-semibold">Төв</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {(centers ?? []).map((row) => (
            <li key={row.id}>
              {row.organization_name} · {row.status}
              {row.status === "pending" ? (
                <form action={reviewApplication} className="mt-1 flex gap-2">
                  <input type="hidden" name="kind" value="center" />
                  <input type="hidden" name="id" value={row.id} />
                  <input name="reason" placeholder="Татгалзах шалтгаан" className="h-9 rounded-lg border px-2 text-sm" />
                  <button name="decision" value="approved" className="text-sm font-medium">Батлах</button>
                  <button name="decision" value="rejected" className="text-sm font-medium">Татгалзах</button>
                </form>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
