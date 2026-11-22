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

function ReviewDetails() {
  const supabase = createClient();
  const params = useParams<{ id: string }>();
  const [review, setReview] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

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

  if (loading) return <main className="p-8">Завантаження...</main>;
  if (notFound)
    return (
      <main className="p-8">
        <p>Перевірку не знайдено.</p>
        <a href="/history" className="underline">← До історії</a>
      </main>
    );

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-8">
      <a href="/history" className="text-sm text-gray-500 underline">
        ← До історії
      </a>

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

      <details className="rounded-xl border p-4">
        <summary className="cursor-pointer font-semibold">
          Перевірений код
        </summary>
        <pre className="mt-3 overflow-auto rounded-lg bg-gray-900 p-3 text-sm text-gray-100">
          {review.code}
        </pre>
      </details>

      <h2 className="text-xl font-bold">Знайдено проблем: {issues.length}</h2>

      {issues.map((issue) => (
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
          <pre className="overflow-auto rounded-lg bg-gray-900 p-3 text-sm text-gray-100">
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

