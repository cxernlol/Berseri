import { Suspense } from "react";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default function NotesPage() {
  return (
    <main className="max-w-2xl mx-auto px-4 py-16 space-y-4">
      <h1 className="text-2xl font-black text-plum-900">Notes</h1>
      <Suspense fallback={<p className="text-xs text-plum-800/70">Memuat...</p>}>
        <Notes />
      </Suspense>
    </main>
  );
}

async function Notes() {
  await connection();
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("notes").select("id, title").order("id");
  if (error) return <p className="text-xs text-red-600">Gagal memuat notes: {error.message}</p>;

  return (
    <ul className="list-disc pl-5 text-sm text-plum-900 space-y-1">
      {data.map((n) => (
        <li key={n.id}>{n.title}</li>
      ))}
    </ul>
  );
}
