"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [total, setTotal] = useState(0);
  const [avgScore, setAvgScore] = useState<number | null>(null);
  const [critical, setCritical] = useState(0);
  const [recent, setRecent] = useState<any[]>([]);

  useEffect(() => {
    async function load() {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) {
        router.push("/login");
        return;
      }
      setEmail(userData.user.email ?? "");

      const { data: reviews } = await supabase
        .from("reviews")
        .select("id, title, language, score, created_at")
        .order("created_at", { ascending: false });

      const list = reviews ?? [];
      setTotal(list.length);
      setRecent(list.slice(0, 3));

      const scores = list
        .map((r) => r.score)
        .filter((s): s is number => typeof s === "number");
      if (scores.length > 0) {
        setAvgScore(
          Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        );
      }

      const { count } = await supabase
        .from("issues")
        .select("id", { count: "exact", head: true })
        .eq("severity", "Critical");
      setCritical(count ?? 0);

      setLoading(false);
    }
    load();
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto max-w-4xl space-y-8 p-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-sm text-gray-500">{email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg border px-4 py-2 text-sm"
        >
          Вийти
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Перевірок</p>
          <p className="text-3xl font-bold">{total}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Середній score</p>
          <p className="text-3xl font-bold">{avgScore ?? "—"}</p>
        </div>
        <div className="rounded-xl border p-4">
          <p className="text-sm text-gray-500">Critical issues</p>
          <p className="text-3xl font-bold">{critical}</p>
        </div>
      </div>

      <div className="flex gap-3">
        <a
          href="/review"
          className="rounded-lg bg-black px-6 py-3 text-white"
        >
          + New Code Review
        </a>
        <a href="/history" className="rounded-lg border px-6 py-3">
          Історія
        </a>
                <a href="/teams" className="rounded-lg border px-6 py-3">
          Команди
        </a>

      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Останні перевірки</h2>
        {recent.length === 0 && (
          <p className="text-gray-500">Поки що немає перевірок.</p>
        )}
        {recent.map((r) => (
          <a
            key={r.id}
            href={`/history/${r.id}`}
            className="flex items-center gap-4 rounded-xl border p-4 hover:bg-gray-50"
          >
            <div className="text-2xl font-bold">{r.score ?? "—"}</div>
            <div>
              <p className="font-semibold">
                {r.title}{" "}
                <span className="text-sm font-normal text-gray-500">
                  • {r.language}
                </span>
              </p>
              <p className="text-xs text-gray-400">
                {new Date(r.created_at).toLocaleString("uk-UA")}
              </p>
            </div>
          </a>
        ))}
      </section>
    </main>
  );
}
