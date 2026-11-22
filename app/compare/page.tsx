"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const severityColors: Record<string, string> = {
  Critical: "bg-red-100 text-red-700",
  High: "bg-orange-100 text-orange-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Low: "bg-blue-100 text-blue-700",
  Info: "bg-gray-100 text-gray-700",
};

const keyOf = (i: any) => `${i.category}|${i.title}`.toLowerCase().trim();

function IssueRow({ issue }: { issue: any }) {
  return (
    <div className="flex items-center gap-2 rounded-lg border p-3 text-sm">
      <span
        className={`rounded px-2 py-1 text-xs font-semibold ${
          severityColors[issue.severity] ?? severityColors.Info
        }`}
      >
        {issue.severity}
      </span>
      <span className="text-xs text-gray-500">{issue.category}</span>
      <span>{issue.title}</span>
    </div>
  );
}

export default function ComparePage() {
  const supabase = createClient();
  const [reviews, setReviews] = useState<any[]>([]);
  const [idA, setIdA] = useState("");
  const [idB, setIdB] = useState("");
  const [issuesA, setIssuesA] = useState<any[] | null>(null);
  const [issuesB, setIssuesB] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from("reviews")
        .select("id, title, language, score, created_at")
        .order("created_at", { ascending: false });
      setReviews(data ?? []);
    }
    load();
  }, []);

  async function handleCompare() {
    if (!idA || !idB) return;
    setLoading(true);
    const [a, b] = await Promise.all([
      supabase.from("issues").select("*").eq("review_id", idA),
      supabase.from("issues").select("*").eq("review_id", idB),
    ]);
    setIssuesA(a.data ?? []);
    setIssuesB(b.data ?? []);
    setLoading(false);
  }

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
    `${new Date(r.created_at).toLocaleString("uk-UA")} • ${r.language} • score ${
      r.score ?? "—"
    }`;

  const delta =
    reviewA && reviewB && reviewA.score != null && reviewB.score != null
      ? reviewB.score - reviewA.score
      : null;

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-8">
      <a href="/history" className="text-sm text-gray-500 underline">
        ← До історії
      </a>
      <h1 className="text-3xl font-bold">Порівняння перевірок</h1>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <p className="mb-1 text-sm text-gray-500">Було (раніше)</p>
          <select
            value={idA}
            onChange={(e) => setIdA(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="">Обери перевірку</option>
            {reviews.map((r) => (
              <option key={r.id} value={r.id}>{label(r)}</option>
            ))}
          </select>
        </div>
        <div>
          <p className="mb-1 text-sm text-gray-500">Стало (після виправлень)</p>
          <select
            value={idB}
            onChange={(e) => setIdB(e.target.value)}
            className="w-full rounded-lg border p-3"
          >
            <option value="">Обери перевірку</option>
            {reviews.map((r) => (
              <option key={r.id} value={r.id}>{label(r)}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={handleCompare}
        disabled={!idA || !idB || idA === idB || loading}
        className="rounded-lg bg-black px-6 py-3 text-white disabled:opacity-50"
      >
        {loading ? "Порівнюю..." : "Порівняти"}
      </button>

      {issuesA && issuesB && (
        <section className="space-y-6">
          <div className="flex items-center gap-4 rounded-xl border p-4">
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
                    : "bg-gray-100 text-gray-700"
                }`}
              >
                {delta > 0 ? "+" : ""}
                {delta}
              </span>
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-green-700">
              Виправлено ({fixed.length})
            </h2>
            {fixed.length === 0 && (
              <p className="text-sm text-gray-500">Нічого.</p>
            )}
            {fixed.map((i) => <IssueRow key={i.id} issue={i} />)}
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-red-700">
              Нові проблеми ({added.length})
            </h2>
            {added.length === 0 && (
              <p className="text-sm text-gray-500">Нічого.</p>
            )}
            {added.map((i) => <IssueRow key={i.id} issue={i} />)}
          </div>

          <div className="space-y-2">
            <h2 className="text-xl font-bold text-gray-700">
              Залишилось ({remaining.length})
            </h2>
            {remaining.length === 0 && (
              <p className="text-sm text-gray-500">Нічого.</p>
            )}
            {remaining.map((i) => <IssueRow key={i.id} issue={i} />)}
          </div>
        </section>
      )}
    </main>
  );
}
