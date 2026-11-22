"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const severityColors: Record<string, string> = {
  Critical: "bg-red-100 text-red-700",
  High: "bg-orange-100 text-orange-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Low: "bg-blue-100 text-blue-700",
  Info: "bg-gray-100 text-gray-700",
};

const severities = ["Critical", "High", "Medium", "Low", "Info"];

function ReviewDetails() {
  const supabase = createClient();
  const params = useParams<{ id: string }>();
  const [review, setReview] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    async function load() {
      const { data: reviewData } = await supabase
        .from("reviews")
        .select("*")
        .eq("id", params.id)
        .single();

      if (!reviewData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const { data: issuesData } = await supabase
        .from("issues")
        .select("*")
        .eq("review_id", params.id);

      setReview(reviewData);
      setIssues(issuesData ?? []);
      setLoading(false);
    }
    load();
  }, [params.id]);

  function exportJson() {
    const payload = { review, issues };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `review-${review.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <main className="p-8">Завантаження...</main>;
  if (notFound)
    return (
      <main className="p-8">
        <p>Перевірку не знайдено.</p>
        <a href="/history" className="underline">← До історії</a>
      </main>
    );

  const categories = Array.from(new Set(issues.map((i) => i.category)));
  const filtered = issues.filter(
    (i) =>
      (severityFilter === "All" || i.severity === severityFilter) &&
      (categoryFilter === "All" || i.category === categoryFilter)
  );

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-8">
      <div className="flex items-center justify-between print:hidden">
        <a href="/history" className="text-sm text-gray-500 underline">
          ← До історії
        </a>
        <div className="flex gap-2">
          <button
            onClick={exportJson}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Експорт JSON
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-lg border px-4 py-2 text-sm"
          >
            Зберегти PDF
          </button>
        </div>
      </div>

      <h1 className="text-3xl font-bold">
        {review.title}{" "}
        <span className="text-base font-normal text-gray-500">
          • {review.language}
        </span>
      </h1>
      <p className="text-xs text-gray-400">
        {new Date(review.created_at).toLocaleString("uk-UA")}
      </p>

      <div className="flex items-center gap-4 rounded-xl border p-4">
        <div className="text-5xl font-bold">{review.score ?? "—"}</div>
        <div>
          <p className="text-sm text-gray-500">Overall Score / 100</p>
          <p>{review.summary}</p>
        </div>
      </div>

      <details className="rounded-xl border p-4 print:hidden">
        <summary className="cursor-pointer font-semibold">
          Перевірений код
        </summary>
        <pre className="mt-3 overflow-auto rounded-lg bg-gray-900 p-3 text-sm text-gray-100">
          {review.code}
        </pre>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">
          Проблеми: {filtered.length} з {issues.length}
        </h2>
        <div className="flex gap-2 print:hidden">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="rounded-lg border p-2 text-sm"
          >
            <option value="All">Усі severity</option>
            {severities.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-lg border p-2 text-sm"
          >
            <option value="All">Усі категорії</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 && (
        <p className="text-gray-500">Немає проблем за цими фільтрами.</p>
      )}

      {filtered.map((issue) => (
        <div key={issue.id} className="space-y-2 rounded-xl border p-4">
          <div className="flex gap-2">
            <span
              className={`rounded px-2 py-1 text-xs font-semibold ${
                severityColors[issue.severity] ?? severityColors.Info
              }`}
            >
              {issue.severity}
            </span>
            <span className="rounded bg-gray-100 px-2 py-1 text-xs">
              {issue.category}
            </span>
          </div>
          <h3 className="text-lg font-semibold">{issue.title}</h3>
          <p className="text-gray-700">{issue.explanation}</p>
          <p className="text-sm font-semibold">Suggested fix:</p>
          <pre className="overflow-auto whitespace-pre-wrap rounded-lg bg-gray-900 p-3 text-sm text-gray-100">
            {issue.suggested_fix}
          </pre>
        </div>
      ))}
    </main>
  );
}

export default function ReviewDetailsPage() {
  return (
    <Suspense fallback={<main className="p-8">Завантаження...</main>}>
      <ReviewDetails />
    </Suspense>
  );
}
