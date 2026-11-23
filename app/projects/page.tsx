"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export default function ProjectsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [memberships, setMemberships] = useState<any[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [ownerTeam, setOwnerTeam] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      router.push("/login");
      return;
    }
    const { data: p } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: false });
    setProjects(p ?? []);

    const { data: r } = await supabase
      .from("reviews")
      .select("id, project_id, score")
      .not("project_id", "is", null);
    setReviews(r ?? []);

    const { data: m } = await supabase
      .from("team_members")
      .select("role, teams(id, name)")
      .eq("user_id", u.user.id);
    setMemberships((m ?? []).filter((x: any) => x.teams));
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const teamName = (id: string) =>
    memberships.find((m) => m.teams.id === id)?.teams.name ?? "Команда";
  const creatableTeams = memberships.filter(
    (m) => m.role === "admin" || m.role === "developer"
  );

  async function handleCreate() {
    if (!name.trim()) return setError("Введи назву проєкту.");
    setError("");
    const { data, error } = await supabase
      .from("projects")
      .insert({
        name: name.trim(),
        description: description.trim() || null,
        team_id: ownerTeam || null,
      })
      .select("id")
      .single();
    if (error) setError(error.message);
    else router.push(`/projects/${data.id}`);
  }

  const stats = (id: string) => {
    const list = reviews.filter((r) => r.project_id === id);
    const scores = list
      .map((r) => r.score)
      .filter((s): s is number => typeof s === "number");
    return {
      count: list.length,
      avg: scores.length
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : null,
    };
  };

  const shown = projects.filter((p) => {
    const q = search.toLowerCase();
    const matches =
      !q ||
      p.name.toLowerCase().includes(q) ||
      (p.description ?? "").toLowerCase().includes(q);
    const byFilter =
      filter === "all" ||
      (filter === "personal" && !p.team_id) ||
      p.team_id === filter;
    return matches && byFilter;
  });

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Проєкти</h1>
        <p className="text-slate-500">
          Групуй перевірки за проєктами й стеж за якістю коду.
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Новий проєкт</h2>
        <div className="grid gap-3 md:grid-cols-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Назва проєкту"
            className={fieldCls}
          />
          <select
            value={ownerTeam}
            onChange={(e) => setOwnerTeam(e.target.value)}
            className={fieldCls}
          >
            <option value="">Особистий проєкт</option>
            {creatableTeams.map((m) => (
              <option key={m.teams.id} value={m.teams.id}>
                Команда: {m.teams.name}
              </option>
            ))}
          </select>
        </div>
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Опис (необов'язково)"
          className={fieldCls}
        />
        <button
          onClick={handleCreate}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
        >
          Створити проєкт
        </button>
        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Пошук проєктів"
          className={`${fieldCls} flex-1`}
        />
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className={`${fieldCls} w-auto`}
        >
          <option value="all">Усі</option>
          <option value="personal">Особисті</option>
          {memberships.map((m) => (
            <option key={m.teams.id} value={m.teams.id}>
              {m.teams.name}
            </option>
          ))}
        </select>
      </div>

      {shown.length === 0 && (
        <p className="text-slate-500">Проєктів не знайдено.</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {shown.map((p) => {
          const s = stats(p.id);
          return (
            <Link
              key={p.id}
              href={`/projects/${p.id}`}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-xl text-lg font-bold text-white ${avatarColor(
                    p.name
                  )}`}
                >
                  {initial(p.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="truncate text-sm text-slate-500">
                    {p.description || "Без опису"}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="rounded bg-slate-100 px-2 py-1 text-xs">
                  {p.team_id ? teamName(p.team_id) : "Особистий"}
                </span>
                <span className="text-slate-500">
                  {s.count} перевірок • середній score {s.avg ?? "—"}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
