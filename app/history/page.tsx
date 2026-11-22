"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function HistoryPage() {
  const supabase = createClient();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(true);

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        setLoggedIn(false);
        setLoading(false);
        return;
      }
      const { data } = await supabase
        .from("reviews")
        .select("id, title, language, score, summary, created_at")
        .order("created_at", { ascending: false });
      setReviews(data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  return (
    <main className="mx-auto max-w-4xl space-y-4 p-8">
      <h1 className="text-3xl font-bold">Історія перевірок</h1>
            <a href="/compare" className="inline-block rounded-lg border px-4 py-2 text-sm">
        Порівняти дві перевірки
      </a>


      {loading && <p>Завантаження...</p>}

      {!loggedIn && (
        <p>
          Потрібно <a href="/login" className="underline">увійти</a>.
        </p>
      )}

      {loggedIn && !loading && reviews.length === 0 && (
        <p className="text-gray-500">Поки що немає перевірок.</p>
      )}

      {reviews.map((r) => (
               <a
          key={r.id}
          href={`/history/${r.id}`}
          className="flex items-center gap-4 rounded-xl border p-4 hover:bg-gray-50"
        >

          <div className="text-3xl font-bold">{r.score ?? "—"}</div>
          <div className="flex-1">
            <p className="font-semibold">
              {r.title}{" "}
              <span className="text-sm font-normal text-gray-500">
                • {r.language}
              </span>
            </p>
            <p className="text-sm text-gray-600">{r.summary}</p>
            <p className="text-xs text-gray-400">
              {new Date(r.created_at).toLocaleString("uk-UA")}
            </p>
          </div>
       </a>
      ))}

      <a href="/dashboard" className="block text-sm text-gray-500 underline">
        ← Dashboard
      </a>
    </main>
  );
}
