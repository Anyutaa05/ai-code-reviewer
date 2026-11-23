"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const severityColors: Record<string, string> = {
  Critical: "bg-red-100 text-red-700",
  High: "bg-orange-100 text-orange-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Low: "bg-blue-100 text-blue-700",
  Info: "bg-slate-100 text-slate-700",
};
const severities = ["Critical", "High", "Medium", "Low", "Info"];
const fieldCls =
  "rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500";

function scoreColor(score: number) {
  if (score >= 80) return "text-emerald-600 border-emerald-500";
  if (score >= 50) return "text-amber-600 border-amber-500";
  return "text-red-600 border-red-500";
}

function ReviewDetails() {
  const supabase = createClient();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [review, setReview] = useState<any>(null);
  const [issues, setIssues] = useState<any[]>([]);
  const [projectName, setProjectName] = useState("");
  const [teamName, setTeamName] = useState("");
  const [myId, setMyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }
      setMyId(u.user.id);
      const { data: r } = await supabase
        .from("reviews")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (!r) {
        setLoading(false);
        return;
      }
      setReview(r);
      const { data: i } = await supabase
        .from("issues")
        .select("*")
        .eq("review_id", id);
      setIssues(i ?? []);
      if (r.project_id) {
        const { data: p } = await supabase
          .from("projects")
          .select("name")
          .eq("id", r.project_id)
          .maybeSingle();
        setProjectName(p?.name ?? "");
      }
      if (r.team_id) {
        const { data: t } = await supabase
          .from("teams")
          .select("name")
          .eq("id", r.team_id)
          .maybeSingle();
        setTeamName(t?.name ?? "");
      }
      setLoading(false);
    }
    load();
  }, [id]);

  function exportJson() {
    const blob = new Blob([JSON.stringify({ review, issues }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `review-${review.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleDelete() {
    if (!confirm("Видалити цю перевірку разом з усіма проблемами?")) return;
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (!error) router.push("/history");
  }

  if (loading) return <main className="p-8">Завантаження...</main>;
  if (!review)
    return (
      <main className="p-8">
        <p>Перевірку не знайдено.</p>
        <Link href="/history" className="underline">← До історії</Link>
      </main>
    );

  const categories = Array.from(new Set(issues.map((i) => i.category)));
  const filtered = issues.filter(
    (i) =>
      (severityFilter === "All" || i.severity === severityFilter) &&
      (categoryFilter === "All" || i.category === categoryFilter)
  );

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link href="/history" className="text-sm text-slate-500 underline">
          ← До історії
        </Link>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/compare?a=${review.id}`}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50"
          >
            Порівняти
          </Link>
          <button
            onClick={exportJson}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50"
          >
            Експорт JSON
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm hover:bg-slate-50"
          >
            Зберегти PDF
          </button>
          {review.user_id === myId && (
            <button
              onClick={handleDelete}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              Видалити
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5">
        <div
          className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-8 text-3xl font-bold ${scoreColor(
            review.score ?? 0
          )}`}
        >
          {review.score ?? "—"}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold">{review.title}</h1>
          <p className="mt-1 flex flex-wrap gap-2 text-xs">
            <span className="rounded bg-slate-100 px-2 py-1">{review.language}</span>
            {projectName && (
              <span className="rounded bg-slate-100 px-2 py-1">
                Проєкт: {projectName}
              </span>
            )}
            {teamName && (
              <span className="rounded bg-indigo-50 px-2 py-1 text-indigo-600">
                Команда: {teamName}
              </span>
            )}
            <span className="text-slate-400">
              {new Date(review.created_at).toLocaleString("uk-UA")}
            </span>
          </p>
          <p className="mt-2 text-slate-700">{review.summary}</p>
        </div>
      </div>

      <details className="rounded-2xl border border-slate-200 bg-white p-4 print:hidden">
        <summary className="cursor-pointer font-semibold">Перевірений код</summary>
        <pre className="mt-3 overflow-auto rounded-xl bg-slate-900 p-3 text-sm text-slate-100">
          {review.code}
        </pre>
      </details>

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">
          Проблеми: {filtered.length} з {issues.length}
        </h2>
        <div className="ml-auto flex gap-2 print:hidden">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className={fieldCls}
          >
            <option value="All">Усі severity</option>
            {severities.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className={fieldCls}
          >
            <option value="All">Усі категорії</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      {filtered.length === 0 && (
        <p className="text-slate-500">Немає проблем за цими фільтрами.</p>
      )}

      {filtered.map((issue) => (
        <div
          key={issue.id}
          className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5"
        >
          <div className="flex gap-2">
            <span
              className={`rounded px-2 py-1 text-xs font-semibold ${
                severityColors[issue.severity] ?? severityColors.Info
              }`}
            >
              {issue.severity}
            </span>
            <span className="rounded bg-slate-100 px-2 py-1 text-xs">
              {issue.category}
            </span>
          </div>
          <h3 className="text-lg font-semibold">{issue.title}</h3>
          <p className="text-slate-700">{issue.explanation}</p>
          <p className="text-sm font-semibold">Suggested fix:</p>
          <pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-3 text-sm text-slate-100">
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
