"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const severityColors: Record<string, string> = {
  Critical: "bg-red-100 text-red-700",
  High: "bg-orange-100 text-orange-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Low: "bg-blue-100 text-blue-700",
  Info: "bg-slate-100 text-slate-700",
};
const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-500";

const keyOf = (i: any) => `${i.category}|${i.title}`.toLowerCase().trim();

function IssueRow({ issue }: { issue: any }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
      <span
        className={`rounded px-2 py-1 text-xs font-semibold ${
          severityColors[issue.severity] ?? severityColors.Info
        }`}
      >
        {issue.severity}
      </span>
      <span className="text-xs text-slate-500">{issue.category}</span>
      <span>{issue.title}</span>
    </div>
  );
}

function CompareInner() {
  const supabase = createClient();
  const router = useRouter();
  const sp = useSearchParams();
  const [reviews, setReviews] = useState<any[]>([]);
  const [idA, setIdA] = useState(sp.get("a") ?? "");
  const [idB, setIdB] = useState(sp.get("b") ?? "");
  const [issuesA, setIssuesA] = useState<any[] | null>(null);
  const [issuesB, setIssuesB] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);

  async function run(a: string, b: string) {
    if (!a || !b) return;
    setLoading(true);
    const [ra, rb] = await Promise.all([
      supabase.from("issues").select("*").eq("review_id", a),
      supabase.from("issues").select("*").eq("review_id", b),
    ]);
    setIssuesA(ra.data ?? []);
    setIssuesB(rb.data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }
      const { data } = await supabase
        .from("reviews")
        .select("id, title, language, score, created_at")
        .order("created_at", { ascending: false });
      setReviews(data ?? []);
      if (idA && idB) run(idA, idB);
    }
    load();
  }, []);

  const reviewA = reviews.find((r) => r.id === idA);
  const reviewB = reviews.find((r) => r.id === idB);

  let fixed: any[] = [];
  let added: any[] = [];
  let remaining: any[] = [];
  if (issuesA && issuesB) {
    const keysA = new Set(issuesA.map(keyOf));
    const keysB = new Set(issuesB.map(keyOf));
    fixed = issuesA.filter((i) => !keysB.has(keyOf(i)));
    added = issuesB.filter((i) => !keysA.has(keyOf(i)));
    remaining = issuesB.filter((i) => keysA.has(keyOf(i)));
  }

  const label = (r: any) =>
    `${r.title} • ${new Date(r.created_at).toLocaleString("uk-UA")} • ${
      r.score ?? "—"
    }`;

  const delta =
    reviewA && reviewB && reviewA.score != null && reviewB.score != null
      ? reviewB.score - reviewA.score
      : null;

  const Section = ({
    title,
    color,
    list,
  }: {
    title: string;
    color: string;
    list: any[];
  }) => (
    <div className="space-y-2">
      <h2 className={`text-xl font-bold ${color}`}>
        {title} ({list.length})
      </h2>
      {list.length === 0 && <p className="text-sm text-slate-500">Нічого.</p>}
      {list.map((i) => (
        <IssueRow key={i.id} issue={i} />
      ))}
    </div>
  );

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-6">
      <Link href="/history" className="text-sm text-slate-500 underline">
        ← До історії
      </Link>
      <h1 className="text-3xl font-bold">Порівняння перевірок</h1>

      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm text-slate-500">Було (раніше)</p>
          <select value={idA} onChange={(e) => setIdA(e.target.value)} className={fieldCls}>
            <option value="">Обери перевірку</option>
            {reviews.map((r) => (
              <option key={r.id} value={r.id}>{label(r)}</option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-1 text-sm text-slate-500">Стало (після виправлень)</p>
          <select value={idB} onChange={(e) => setIdB(e.target.value)} className={fieldCls}>
            <option value="">Обери перевірку</option>
            {reviews.map((r) => (
              <option key={r.id} value={r.id}>{label(r)}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => run(idA, idB)}
          disabled={!idA || !idB || idA === idB || loading}
          className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 sm:col-span-2"
        >
          {loading ? "Порівнюю..." : "Порівняти"}
        </button>
      </div>

      {issuesA && issuesB && (
        <section className="space-y-6">
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-3xl font-bold">
              {reviewA?.score ?? "—"} → {reviewB?.score ?? "—"}
            </div>
            {delta !== null && (
              <span
                className={`rounded px-3 py-1 font-semibold ${
                  delta > 0
                    ? "bg-green-100 text-green-700"
                    : delta < 0
                    ? "bg-red-100 text-red-700"
                    : "bg-slate-100 text-slate-700"
                }`}
              >
                {delta > 0 ? "+" : ""}
                {delta}
              </span>
            )}
          </div>
          <Section title="Виправлено" color="text-green-700" list={fixed} />
          <Section title="Нові проблеми" color="text-red-700" list={added} />
          <Section title="Залишилось" color="text-slate-700" list={remaining} />
        </section>
      )}
    </main>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<main className="p-8">Завантаження...</main>}>
      <CompareInner />
    </Suspense>
  );
}
