"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

const severities = ["Critical", "High", "Medium", "Low", "Info"];
const severityBar: Record<string, string> = {
  Critical: "bg-red-500",
  High: "bg-orange-500",
  Medium: "bg-yellow-500",
  Low: "bg-blue-500",
  Info: "bg-slate-400",
};

function barColor(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 50) return "bg-amber-500";
  return "bg-red-500";
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}
    >
      {children}
    </div>
  );
}

export default function DashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [reviews, setReviews] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", u.user.id)
        .maybeSingle();
      setName(profile?.full_name || u.user.email || "");

      const { data: r } = await supabase
        .from("reviews")
        .select("id, title, language, score, created_at, project_id, team_id")
        .order("created_at", { ascending: false });
      setReviews(r ?? []);

      const { data: i } = await supabase
        .from("issues")
        .select("severity, category")
        .limit(5000);
      setIssues(i ?? []);

      const { data: p } = await supabase
        .from("projects")
        .select("id, name, team_id")
        .order("created_at", { ascending: false });
      setProjects(p ?? []);

      const { data: t } = await supabase
        .from("team_members")
        .select("role, teams(id, name)")
        .eq("user_id", u.user.id);
      setTeams((t ?? []).filter((m: any) => m.teams));

      const { data: un } = await supabase.rpc("get_unread_counts");
      const map: Record<string, number> = {};
      (un ?? []).forEach((x: any) => (map[x.team_id] = Number(x.unread)));
      setUnread(map);

      setLoading(false);
    }
    load();
  }, []);

  if (loading) return <main className="p-8">Завантаження...</main>;

  const scores = reviews
    .map((r) => r.score)
    .filter((s): s is number => typeof s === "number");
  const avg = scores.length
    ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
    : null;

  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const weekCount = reviews.filter(
    (r) => +new Date(r.created_at) > weekAgo
  ).length;

  const critical = issues.filter((x) => x.severity === "Critical").length;
  const trend = [...reviews]
    .sort((a, b) => +new Date(a.created_at) - +new Date(b.created_at))
    .slice(-10);

  const sevCounts = severities.map((s) => ({
    s,
    n: issues.filter((x) => x.severity === s).length,
  }));
  const maxSev = Math.max(1, ...sevCounts.map((x) => x.n));

  const catMap: Record<string, number> = {};
  issues.forEach((x) => (catMap[x.category] = (catMap[x.category] ?? 0) + 1));
  const cats = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxCat = Math.max(1, ...cats.map((c) => c[1]));

  const projectStats = projects
    .map((p) => ({
      ...p,
      count: reviews.filter((r) => r.project_id === p.id).length,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const totalUnread = Object.values(unread).reduce((a, b) => a + b, 0);
  const recent = reviews.slice(0, 5);
  const hour = new Date().getHours();
  const greeting =
    hour < 6 ? "Доброї ночі" : hour < 12 ? "Доброго ранку" : hour < 18 ? "Добрий день" : "Добрий вечір";

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">
            {greeting}, {name.split(" ")[0]} 👋
          </h1>
          <p className="text-slate-500">Ось що відбувається з твоїм кодом.</p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/review"
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            + Нова перевірка
          </Link>
          <Link
            href="/projects"
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold hover:bg-slate-50"
          >
            Проєкти
          </Link>
                    <Link
            href="/compare"
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold hover:bg-slate-50"
          >
            Порівняти
          </Link>

        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card>
          <p className="text-sm text-slate-500">Перевірок</p>
          <p className="text-3xl font-bold">{reviews.length}</p>
          <p className="text-xs text-slate-400">+{weekCount} за 7 днів</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Середній score</p>
          <p className="text-3xl font-bold">{avg ?? "—"}</p>
          <p className="text-xs text-slate-400">із 100</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Critical проблем</p>
          <p
            className={`text-3xl font-bold ${
              critical > 0 ? "text-red-600" : ""
            }`}
          >
            {critical}
          </p>
          <p className="text-xs text-slate-400">усього знайдено</p>
        </Card>
        <Card>
          <p className="text-sm text-slate-500">Проєктів / команд</p>
          <p className="text-3xl font-bold">
            {projects.length} / {teams.length}
          </p>
          <p className="text-xs text-slate-400">
            {totalUnread > 0
              ? `${totalUnread} нових повідомлень`
              : "нових повідомлень немає"}
          </p>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 font-bold">Динаміка score</h2>
          {trend.length < 2 ? (
            <p className="text-sm text-slate-500">
              Зроби щонайменше дві перевірки, щоб побачити графік.
            </p>
          ) : (
                       <div className="flex h-44 items-end gap-2">
              {trend.map((r) => (
                <Link
                  key={r.id}
                  href={`/history/${r.id}`}
                  title={`${r.title}: ${r.score ?? "—"}`}
                  className="flex flex-1 flex-col items-center justify-end gap-1"
                >
                  <span className="text-xs text-slate-500">
                    {r.score ?? "—"}
                  </span>
                  <div
                    className={`w-full rounded-t ${barColor(r.score ?? 0)}`}
                    style={{
                      height: `${Math.max(((r.score ?? 0) / 100) * 130, 4)}px`,
                    }}
                  />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 font-bold">Проблеми за severity</h2>
          {issues.length === 0 ? (
            <p className="text-sm text-slate-500">Поки що немає даних.</p>
          ) : (
            <div className="space-y-3">
              {sevCounts.map(({ s, n }) => (
                <div key={s}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span>{s}</span>
                    <span className="text-slate-500">{n}</span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100">
                    <div
                      className={`h-2 rounded-full ${severityBar[s]}`}
                      style={{ width: `${(n / maxSev) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold">Останні перевірки</h2>
            <Link href="/history" className="text-sm text-indigo-600 hover:underline">
              Уся історія →
            </Link>
          </div>
          {recent.length === 0 && (
            <p className="text-sm text-slate-500">Поки що немає перевірок.</p>
          )}
          <div className="space-y-2">
            {recent.map((r) => (
              <Link
                key={r.id}
                href={`/history/${r.id}`}
                className="flex items-center gap-4 rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
              >
                <div className="w-10 text-center text-xl font-bold">
                  {r.score ?? "—"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.title}</p>
                  <p className="text-xs text-slate-400">
                    {r.language} •{" "}
                    {new Date(r.created_at).toLocaleString("uk-UA")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-bold">Типи проблем</h2>
            {cats.length === 0 ? (
              <p className="text-sm text-slate-500">Поки що немає даних.</p>
            ) : (
              <div className="space-y-3">
                {cats.map(([c, n]) => (
                  <div key={c}>
                    <div className="mb-1 flex justify-between text-sm">
                      <span>{c}</span>
                      <span className="text-slate-500">{n}</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div
                        className="h-2 rounded-full bg-indigo-500"
                        style={{ width: `${(n / maxCat) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 font-bold">Активні проєкти</h2>
            {projectStats.length === 0 && (
              <p className="text-sm text-slate-500">
                Проєктів немає.{" "}
                <Link href="/projects" className="text-indigo-600 underline">
                  Створити
                </Link>
              </p>
            )}
            <div className="space-y-2">
              {projectStats.map((p) => (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50"
                >
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-bold text-white ${avatarColor(
                      p.name
                    )}`}
                  >
                    {initial(p.name)}
                  </div>
                  <span className="flex-1 truncate text-sm font-medium">
                    {p.name}
                  </span>
                  <span className="text-xs text-slate-400">{p.count}</span>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">Мої команди</h2>
          <Link href="/teams" className="text-sm text-indigo-600 hover:underline">
            Усі команди →
          </Link>
        </div>
        {teams.length === 0 && (
          <p className="text-sm text-slate-500">
            Ти ще не в жодній команді.{" "}
            <Link href="/teams" className="text-indigo-600 underline">
              Створити або приєднатись
            </Link>
          </p>
        )}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {teams.map((m: any) => (
            <Link
              key={m.teams.id}
              href={`/teams/${m.teams.id}`}
              className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
            >
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-lg font-bold text-white ${avatarColor(
                  m.teams.name
                )}`}
              >
                {initial(m.teams.name)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{m.teams.name}</p>
                <p className="text-xs text-slate-400">{m.role}</p>
              </div>
              {unread[m.teams.id] > 0 && (
                <span className="rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
                  {unread[m.teams.id]}
                </span>
              )}
            </Link>
          ))}
        </div>
      </Card>
    </main>
  );
}
