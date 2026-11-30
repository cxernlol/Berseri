import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isAdminEmail } from "@/lib/auth/roles";

export default function AdminPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-16 space-y-4">
      <h1 className="text-2xl font-black text-plum-900">Admin</h1>
      <Suspense fallback={<p className="text-xs text-plum-800/70">Memeriksa akses...</p>}>
        <AdminPanel />
      </Suspense>
    </main>
  );
}

async function AdminPanel() {
  const auth = await createSupabaseServerClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) redirect("/masuk?returnTo=/admin");

  const email = user.email ?? "";
  const db = createSupabaseAdminClient();
  const admin = user.email_confirmed_at && email ? await isAdminEmail(email) : false;

  if (!admin) {
    return <p className="text-sm text-plum-800">Akses ditolak untuk {email}.</p>;
  }

  const [{ data: admins }, { data: notes }] = await Promise.all([
    db.from("admin_users").select("email, created_at").order("created_at"),
    db.from("notes").select("id, title").order("id"),
  ]);

  return (
    <div className="space-y-6 text-sm text-plum-900">
      <section>
        <h2 className="font-bold mb-2">Admin users</h2>
        <ul className="list-disc pl-5">
          {admins?.map((a) => <li key={a.email}>{a.email}</li>)}
        </ul>
      </section>
      <section>
        <h2 className="font-bold mb-2">Notes</h2>
        <ul className="list-disc pl-5">
          {notes?.map((n) => <li key={n.id}>{n.title}</li>)}
        </ul>
      </section>
    </div>
  );
}
