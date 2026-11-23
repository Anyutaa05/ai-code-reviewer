"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

const fieldCls =
  "rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

function barColor(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-red-500";
}

function ProjectDetails() {
  const supabase = createClient();
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [project, setProject] = useState<any>(null);
  const [teamName, setTeamName] = useState("");
  const [reviews, setReviews] = useState<any[]>([]);
  const [canDelete, setCanDelete] = useState(false);
  const [sort, setSort] = useState("new");
  const [lang, setLang] = useState("all");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }
      const { data: p } = await supabase
        .from("projects")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (!p) {
        setLoading(false);
        return;
      }
      setProject(p);

      let allowed = p.user_id === u.user.id;
      if (p.team_id) {
        const { data: t } = await supabase
          .from("teams")
          .select("name")
          .eq("id", p.team_id)
          .maybeSingle();
        setTeamName(t?.name ?? "");
        const { data: m } = await supabase
          .from("team_members")
          .select("role")
          .eq("team_id", p.team_id)
          .eq("user_id", u.user.id)
          .maybeSingle();
        if (m?.role === "admin") allowed = true;
      }
      setCanDelete(allowed);

      const { data: r } = await supabase
        .from("reviews")
        .select("id, title, language, score, summary, created_at")
        .eq("project_id", id);
      setReviews(r ?? []);
      setLoading(false);
    }
    load();
  }, [id]);

  async function handleDelete() {
    if (
      !confirm(
        "Видалити проєкт? Перевірки залишаться в історії, але без проєкту."
      )
    )
      return;
    const { error } = await supabase.from("projects").delete().eq("id", id);
    if (!error) router.push("/projects");
  }

  if (loading) return <main className="p-8">Завантаження...</main>;
  if (!project)
    return (
      <main className="p-8">
        <p>Проєкт не знайдено або в тебе немає доступу.</p>
        <a href="/projects" className="underline">← До проєктів</a>
      </main>
    );

  const scores = reviews
    .map((r) => r.score)
    .filter((s): s is number => typeof s === "number");
  const avg = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null;
  const best = scores.length ? Math.max(...scores) : null;

  const chrono = [...reviews]
    .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
    .slice(-12);

  const languages = Array.from(new Set(reviews.map((r) => r.language)));
  const shown = reviews
    .filter((r) => lang === "all" || r.language === lang)
    .sort((a, b) => {
      if (sort === "old")
        return +new Date(a.created_at) - +new Date(b.created_at);
      if (sort === "high") return (b.score ?? -1) - (a.score ?? -1);
      if (sort === "low") return (a.score ?? 101) - (b.score ?? 101);
      return +new Date(b.created_at) - +new Date(a.created_at);
    });

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <a href="/projects" className="text-sm text-slate-500 underline">
        ← До проєктів
      </a>

      <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-xl text-2xl font-bold text-white ${avatarColor(
            project.name
          )}`}
        >
          {initial(project.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold">{project.name}</h1>
          <p className="text-slate-500">
            {project.description || "Без опису"}
          </p>
          <span className="mt-1 inline-block rounded bg-slate-100 px-2 py-1 text-xs">
            {project.team_id ? `Команда: ${teamName}` : "Особистий проєкт"}
          </span>
        </div>
        <div className="flex gap-2">
          <a
            href={`/review?project=${project.id}`}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            + Нова перевірка
          </a>
          {canDelete && (
            <button
              onClick={handleDelete}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-red-600 hover:bg-red-50"
            >
              Видалити
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Перевірок</p>
          <p className="text-3xl font-bold">{reviews.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Середній score</p>
          <p className="text-3xl font-bold">{avg ?? "—"}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-sm text-slate-500">Найкращий</p>
          <p className="text-3xl font-bold">{best ?? "—"}</p>
        </div>
      </div>

      {chrono.length > 1 && (
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Динаміка score</h2>
          <div className="flex h-36 items-end gap-2">
            {chrono.map((r) => (
              <div
                key={r.id}
                className="flex flex-1 flex-col items-center justify-end gap-1"
                title={`${r.title}: ${r.score ?? "—"}`}
              >
                <span className="text-xs text-slate-500">{r.score ?? "—"}</span>
                <div
                  className={`w-full rounded-t ${barColor(r.score ?? 0)}`}
                                    style={{
                    height: `${Math.max(((r.score ?? 0) / 100) * 100, 4)}px`,
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-xl font-bold">Перевірки</h2>
        <div className="ml-auto flex gap-2">
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value)}
            className={fieldCls}
          >
            <option value="all">Усі мови</option>
            {languages.map((l) => (
              <option key={l} value={l}>{l}</option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className={fieldCls}
          >
            <option value="new">Спочатку нові</option>
            <option value="old">Спочатку старі</option>
            <option value="high">Score: від вищого</option>
            <option value="low">Score: від нижчого</option>
          </select>
        </div>
      </div>

      {shown.length === 0 && (
        <p className="text-slate-500">
          Поки що немає перевірок. Натисни «Нова перевірка».
        </p>
      )}

      {shown.map((r) => (
        <a
          key={r.id}
          href={`/history/${r.id}`}
          className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md"
        >
          <div className="w-12 text-center text-2xl font-bold">
            {r.score ?? "—"}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">
              {r.title}{" "}
              <span className="text-sm font-normal text-slate-500">
                • {r.language}
              </span>
            </p>
            <p className="truncate text-sm text-slate-600">{r.summary}</p>
            <p className="text-xs text-slate-400">
              {new Date(r.created_at).toLocaleString("uk-UA")}
            </p>
          </div>
        </a>
      ))}
    </main>
  );
}

export default function ProjectDetailsPage() {
  return (
    <Suspense fallback={<main className="p-8">Завантаження...</main>}>
      <ProjectDetails />
    </Suspense>
  );
}
