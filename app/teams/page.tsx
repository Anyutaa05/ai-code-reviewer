"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

const roleStyle: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700",
  developer: "bg-blue-100 text-blue-700",
  reviewer: "bg-amber-100 text-amber-700",
  viewer: "bg-slate-100 text-slate-600",
};

export default function TeamsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [teams, setTeams] = useState<any[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  async function loadUnread() {
    const { data } = await supabase.rpc("get_unread_counts");
    const map: Record<string, number> = {};
    (data ?? []).forEach((r: any) => (map[r.team_id] = Number(r.unread)));
    setUnread(map);
  }

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }
      const { data } = await supabase
        .from("team_members")
        .select("role, teams(id, name, description)")
        .eq("user_id", u.user.id);
      setTeams((data ?? []).filter((m: any) => m.teams));
      await loadUnread();
      setLoading(false);
    }
    load();
    const timer = setInterval(loadUnread, 10000);
    return () => clearInterval(timer);
  }, []);

  async function handleCreate() {
    if (!name.trim()) return setError("Введи назву команди.");
    setError("");
    const { data, error } = await supabase.rpc("create_team", {
      team_name: name.trim(),
      team_description: description.trim() || null,
    });
    if (error) setError(error.message);
    else router.push(`/teams/${data}`);
  }

  async function handleJoin() {
    if (!code.trim()) return setError("Введи код запрошення.");
    setError("");
    const { data, error } = await supabase.rpc("join_team_by_code", { code });
    if (error) setError(error.message);
    else router.push(`/teams/${data}`);
  }

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Команди</h1>
        <p className="text-slate-500">
          Працюйте разом: спільні перевірки, ролі та чат.
        </p>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Створити команду</h2>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Назва команди"
            className={inputCls}
          />
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Короткий опис (необов'язково)"
            className={inputCls}
          />
          <button
            onClick={handleCreate}
            className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
          >
            Створити
          </button>
        </div>

        <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Приєднатись за кодом</h2>
          <p className="text-sm text-slate-500">
            Попроси власника команди надіслати код або посилання.
          </p>
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Напр. A1B2C3D4"
            className={`${inputCls} font-mono tracking-widest`}
          />
          <button
            onClick={handleJoin}
            className="rounded-xl border border-slate-300 px-5 py-3 font-semibold hover:bg-slate-50"
          >
            Приєднатись
          </button>
        </div>
      </div>

      <h2 className="text-xl font-bold">Мої команди</h2>
      {teams.length === 0 && (
        <p className="text-slate-500">Ти ще не в жодній команді.</p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {teams.map((m: any) => (
          <Link
            key={m.teams.id}
            href={`/teams/${m.teams.id}`}
            className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 transition hover:shadow-md"
          >
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-xl text-xl font-bold text-white ${avatarColor(
                m.teams.name
              )}`}
            >
              {initial(m.teams.name)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{m.teams.name}</p>
              {m.teams.description && (
                <p className="truncate text-sm text-slate-500">
                  {m.teams.description}
                </p>
              )}
            </div>
            {unread[m.teams.id] > 0 && (
              <span className="rounded-full bg-red-500 px-2 py-1 text-xs font-bold text-white">
                {unread[m.teams.id]}
              </span>
            )}
            <span
              className={`rounded px-2 py-1 text-xs font-medium ${
                roleStyle[m.role] ?? roleStyle.viewer
              }`}
            >
              {m.role}
            </span>
          </Link>
        ))}
      </div>
    </main>
  );
}
