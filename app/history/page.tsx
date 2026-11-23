"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const fieldCls =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

function scoreBadge(score: number | null) {
  if (score === null || score === undefined) return "bg-slate-100 text-slate-500";
  if (score >= 80) return "bg-emerald-100 text-emerald-700";
  if (score >= 50) return "bg-amber-100 text-amber-700";
  return "bg-red-100 text-red-700";
}

export default function HistoryPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [myId, setMyId] = useState("");
  const [reviews, setReviews] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [lang, setLang] = useState("all");
  const [projectFilter, setProjectFilter] = useState("all");
  const [scoreFilter, setScoreFilter] = useState("all");
  const [period, setPeriod] = useState("all");
  const [sort, setSort] = useState("new");
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [now, setNow] = useState(0);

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
        .select("id, user_id, title, language, score, summary, created_at, project_id, team_id")
        .order("created_at", { ascending: false });
      setReviews(r ?? []);
      const { data: p } = await supabase.from("projects").select("id, name");
      setProjects(p ?? []);
            setNow(Date.now());
      setLoading(false);
    }
    load();
  }, []);

  const projectName = (id: string | null) =>
    projects.find((p) => p.id === id)?.name;
  const languages = Array.from(new Set(reviews.map((r) => r.language)));


  const shown = reviews
    .filter((r) => {
      const q = search.toLowerCase();
      if (
        q &&
        !(r.title ?? "").toLowerCase().includes(q) &&
        !(r.summary ?? "").toLowerCase().includes(q)
      )
        return false;
      if (lang !== "all" && r.language !== lang) return false;
      if (projectFilter === "none" && r.project_id) return false;
      if (
        projectFilter !== "all" &&
        projectFilter !== "none" &&
        r.project_id !== projectFilter
      )
        return false;
      const s = r.score ?? -1;
      if (scoreFilter === "high" && s < 80) return false;
      if (scoreFilter === "mid" && (s < 50 || s >= 80)) return false;
      if (scoreFilter === "low" && (s < 0 || s >= 50)) return false;
      if (period !== "all") {
        const days = period === "7" ? 7 : 30;
        if (+new Date(r.created_at) < now - days * 86400000) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (sort === "old") return +new Date(a.created_at) - +new Date(b.created_at);
      if (sort === "high") return (b.score ?? -1) - (a.score ?? -1);
      if (sort === "low") return (a.score ?? 101) - (b.score ?? 101);
      return +new Date(b.created_at) - +new Date(a.created_at);
    });

  function toggle(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  }

  function goCompare() {
    const two = reviews
      .filter((r) => selected.includes(r.id))
      .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at));
    router.push(`/compare?a=${two[0].id}&b=${two[1].id}`);
  }

  async function handleDelete(id: string) {
    if (!confirm("Видалити цю перевірку разом з усіма проблемами?")) return;
    setError("");
    const { error } = await supabase.from("reviews").delete().eq("id", id);
    if (error) return setError(error.message);
    setReviews((prev) => prev.filter((r) => r.id !== id));
    setSelected((prev) => prev.filter((x) => x !== id));
  }

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Історія перевірок</h1>
          <p className="text-slate-500">
            Усього: {reviews.length}. Познач дві, щоб порівняти.
          </p>
        </div>
        <button
          onClick={goCompare}
          disabled={selected.length !== 2}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
        >
          Порівняти ({selected.length}/2)
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Пошук за назвою або описом"
          className={`${fieldCls} w-full`}
        />
        <div className="flex flex-wrap gap-2">
          <select value={lang} onChange={(e) => setLang(e.target.value)} className={fieldCls}>
            <option value="all">Усі мови</option>
            {languages.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className={fieldCls}
          >
            <option value="all">Усі проєкти</option>
            <option value="none">Без проєкту</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            value={scoreFilter}
            onChange={(e) => setScoreFilter(e.target.value)}
            className={fieldCls}
          >
            <option value="all">Будь-який score</option>
            <option value="high">80 і вище</option>
            <option value="mid">50–79</option>
            <option value="low">Нижче 50</option>
          </select>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className={fieldCls}>
            <option value="all">За весь час</option>
            <option value="7">Останні 7 днів</option>
            <option value="30">Останні 30 днів</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className={fieldCls}>
            <option value="new">Спочатку нові</option>
            <option value="old">Спочатку старі</option>
            <option value="high">Score: від вищого</option>
            <option value="low">Score: від нижчого</option>
          </select>
        </div>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {shown.length === 0 && (
        <p className="text-slate-500">Нічого не знайдено.</p>
      )}

      <div className="space-y-3">
        {shown.map((r) => (
          <div
            key={r.id}
            className={`flex items-center gap-3 rounded-2xl border bg-white p-4 transition hover:shadow-md ${
              selected.includes(r.id)
                ? "border-indigo-500 ring-2 ring-indigo-100"
                : "border-slate-200"
            }`}
          >
            <input
              type="checkbox"
              checked={selected.includes(r.id)}
              onChange={() => toggle(r.id)}
              className="h-5 w-5 accent-indigo-600"
            />
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${scoreBadge(
                r.score
              )}`}
            >
              {r.score ?? "—"}
            </div>
            <Link href={`/history/${r.id}`} className="min-w-0 flex-1">
              <p className="truncate font-semibold">{r.title}</p>
              <p className="truncate text-sm text-slate-600">{r.summary}</p>
              <p className="mt-1 flex flex-wrap gap-2 text-xs text-slate-400">
                <span>{r.language}</span>
                {projectName(r.project_id) && (
                  <span className="rounded bg-slate-100 px-1.5">
                    {projectName(r.project_id)}
                  </span>
                )}
                {r.team_id && (
                  <span className="rounded bg-indigo-50 px-1.5 text-indigo-600">
                    команда
                  </span>
                )}
                <span>{new Date(r.created_at).toLocaleString("uk-UA")}</span>
              </p>
            </Link>
            {r.user_id === myId && (
              <button
                onClick={() => handleDelete(r.id)}
                className="rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                Видалити
              </button>
            )}
          </div>
        ))}
      </div>
    </main>
  );
}
