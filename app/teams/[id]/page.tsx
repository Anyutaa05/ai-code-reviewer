"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

const roles = ["admin", "developer", "reviewer", "viewer"];
const roleStyle: Record<string, string> = {
  admin: "bg-purple-100 text-purple-700",
  developer: "bg-blue-100 text-blue-700",
  reviewer: "bg-amber-100 text-amber-700",
  viewer: "bg-slate-100 text-slate-600",
};
const inputCls =
  "rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

type Tab = "members" | "chat" | "reviews";

function TeamDetails() {
  const supabase = createClient();
  const router = useRouter();
  const { id: teamId } = useParams<{ id: string }>();

  const [team, setTeam] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [myId, setMyId] = useState("");
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("members");
  const [error, setError] = useState("");
  const [unread, setUnread] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("developer");
  const [copied, setCopied] = useState("");
  const [text, setText] = useState("");
  const chatEnd = useRef<HTMLDivElement>(null);

  async function load() {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) {
      router.push("/login");
      return;
    }
    setMyId(u.user.id);

    const { data: teamData } = await supabase
      .from("teams")
      .select("*")
      .eq("id", teamId)
      .single();
    if (!teamData) {
      setTeam(null);
      setLoading(false);
      return;
    }
    setTeam(teamData);

    const { data: m } = await supabase.rpc("get_team_members", { t: teamId });
    setMembers(m ?? []);

    const { data: r } = await supabase
      .from("reviews")
      .select("id, title, language, score, created_at")
      .eq("team_id", teamId)
      .order("created_at", { ascending: false });
    setReviews(r ?? []);
    setLoading(false);
  }

  async function loadMessages() {
    const { data } = await supabase.rpc("get_team_messages", { t: teamId });
    setMessages(data ?? []);
    await supabase.rpc("mark_team_read", { t: teamId });
    setUnread(0);
  }

  async function loadUnread() {
    const { data } = await supabase.rpc("get_unread_counts");
    const row = (data ?? []).find((r: any) => r.team_id === teamId);
    setUnread(Number(row?.unread ?? 0));
  }

  useEffect(() => {
    load();
  }, [teamId]);

  useEffect(() => {
    if (tab !== "chat") return;
    loadMessages();
    const timer = setInterval(loadMessages, 5000);
    return () => clearInterval(timer);
  }, [tab, teamId]);

  useEffect(() => {
    if (tab === "chat") return;
    loadUnread();
    const timer = setInterval(loadUnread, 10000);
    return () => clearInterval(timer);
  }, [tab, teamId]);

  useEffect(() => {
    chatEnd.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, tab]);

  const myRole = members.find((m) => m.user_id === myId)?.role;
  const isAdmin = myRole === "admin";
  const inviteLink =
    typeof window !== "undefined" && team?.invite_code
      ? `${window.location.origin}/join/${team.invite_code}`
      : "";

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(""), 1500);
    } catch {
      setError("Не вдалося скопіювати.");
    }
  }

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Приєднуйся до команди ${team.name}`,
          text: `Код запрошення: ${team.invite_code}`,
          url: inviteLink,
        });
        return;
      } catch {
        /* скасовано */
      }
    }
    copy(inviteLink, "link");
  }

  async function regenerate() {
    if (!confirm("Старий код і посилання перестануть працювати. Продовжити?"))
      return;
    const { error } = await supabase.rpc("regenerate_invite_code", {
      t: teamId,
    });
    if (error) setError(error.message);
    load();
  }

  async function handleAdd() {
    setError("");
    const { error } = await supabase.rpc("add_team_member", {
      t: teamId,
      member_email: email.trim(),
      member_role: role,
    });
    if (error) setError(error.message);
    else {
      setEmail("");
      load();
    }
  }

  async function changeRole(userId: string, newRole: string) {
    setError("");
    const { error } = await supabase
      .from("team_members")
      .update({ role: newRole })
      .eq("team_id", teamId)
      .eq("user_id", userId);
    if (error) setError(error.message);
    load();
  }

  async function removeMember(userId: string) {
    if (!confirm("Видалити учасника з команди?")) return;
    setError("");
    const { error } = await supabase
      .from("team_members")
      .delete()
      .eq("team_id", teamId)
      .eq("user_id", userId);
    if (error) setError(error.message);
    load();
  }

  async function sendMessage() {
    const content = text.trim();
    if (!content) return;
    setText("");
    const { error } = await supabase
      .from("team_messages")
      .insert({ team_id: teamId, content });
    if (error) setError(error.message);
    loadMessages();
  }

  async function deleteMessage(id: string) {
    await supabase.from("team_messages").delete().eq("id", id);
    loadMessages();
  }

  function writeTo(m: any) {
    setTab("chat");
    setText(`@${m.full_name || m.email}, `);
  }

  if (loading) return <main className="p-8">Завантаження...</main>;
  if (!team)
    return (
      <main className="p-8">
        <p>Команду не знайдено або в тебе немає доступу.</p>
        <a href="/teams" className="underline">← До команд</a>
      </main>
    );

  const filtered = members.filter((m) => {
    const q = search.toLowerCase();
    const matches =
      !q ||
      (m.full_name ?? "").toLowerCase().includes(q) ||
      (m.email ?? "").toLowerCase().includes(q) ||
      (m.job_title ?? "").toLowerCase().includes(q);
    return matches && (roleFilter === "all" || m.role === roleFilter);
  });

  const tabs: { id: Tab; label: string }[] = [
    { id: "members", label: `Учасники (${members.length})` },
    { id: "chat", label: "Чат" },
    { id: "reviews", label: `Перевірки (${reviews.length})` },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-5 p-6">
      <a href="/teams" className="text-sm text-slate-500 underline">
        ← До команд
      </a>

      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div
          className={`flex h-16 w-16 items-center justify-center rounded-xl text-2xl font-bold text-white ${avatarColor(
            team.name
          )}`}
        >
          {initial(team.name)}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{team.name}</h1>
          {team.description && (
            <p className="text-slate-500">{team.description}</p>
          )}
        </div>
        <span
          className={`rounded px-2 py-1 text-xs font-medium ${
            roleStyle[myRole] ?? roleStyle.viewer
          }`}
        >
          ти: {myRole}
        </span>
      </div>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
      )}

      {isAdmin && team.invite_code && (
        <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-5">
          <h2 className="font-bold">Запросити людей</h2>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-white px-4 py-2 font-mono text-lg tracking-widest">
              {team.invite_code}
            </span>
            <button
              onClick={() => copy(team.invite_code, "code")}
              className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm"
            >
              {copied === "code" ? "Скопійовано ✓" : "Копіювати код"}
            </button>
            <button
              onClick={() => copy(inviteLink, "link")}
              className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm"
            >
              {copied === "link" ? "Скопійовано ✓" : "Копіювати посилання"}
            </button>
            <button
              onClick={share}
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white"
            >
              Поділитись
            </button>
            <button
              onClick={regenerate}
              className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-white"
            >
              Оновити код
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Нові учасники приєднуються з роллю developer. Роль можна змінити
            нижче.
          </p>
        </div>
      )}

      <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex-1 rounded-lg py-2 text-sm font-semibold transition ${
              tab === t.id
                ? "bg-white text-indigo-700 shadow"
                : "text-slate-500 hover:text-slate-700"
            }`}
          >
            {t.label}
            {t.id === "chat" && unread > 0 && (
              <span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {unread}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "members" && (
        <section className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Пошук за ім'ям, поштою, посадою"
              className={`${inputCls} flex-1`}
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className={inputCls}
            >
              <option value="all">Усі ролі</option>
              {roles.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {filtered.map((m) => {
              const name = m.full_name || m.email;
              const open = expanded === m.user_id;
              return (
                <div
                  key={m.user_id}
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full text-lg font-bold text-white ${avatarColor(
                        m.email
                      )}`}
                    >
                      {initial(name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">
                        {name}
                        {m.user_id === myId && (
                          <span className="text-xs font-normal text-slate-400">
                            {" "}(ти)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-sm text-slate-500">
                        {m.job_title || "Посада не вказана"}
                      </p>
                    </div>
                    <span
                      className={`rounded px-2 py-1 text-xs font-medium ${
                        roleStyle[m.role] ?? roleStyle.viewer
                      }`}
                    >
                      {m.role}
                    </span>
                  </div>

                  <p className="text-xs text-slate-400">
                    Перевірок у команді: {m.review_count}
                  </p>

                  {open && (
                    <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-sm">
                      <p className="text-slate-700">
                        {m.bio || "Користувач ще не додав опис."}
                      </p>
                      <p className="text-xs text-slate-400">{m.email}</p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => setExpanded(open ? null : m.user_id)}
                      className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
                    >
                      {open ? "Сховати" : "Профіль"}
                    </button>
                    {m.user_id !== myId && (
                      <>
                        <button
                          onClick={() => writeTo(m)}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white"
                        >
                          Написати в чат
                        </button>
                        <a
                          href={`mailto:${m.email}`}
                          className="rounded-lg border px-3 py-1.5 text-sm hover:bg-slate-50"
                        >
                          Email
                        </a>
                      </>
                    )}
                  </div>

                  {isAdmin && m.user_id !== myId && (
                    <div className="flex gap-2 border-t pt-3">
                      <select
                        value={m.role}
                        onChange={(e) => changeRole(m.user_id, e.target.value)}
                        className="flex-1 rounded-lg border p-2 text-sm"
                      >
                        {roles.map((r) => (
                          <option key={r} value={r}>{r}</option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeMember(m.user_id)}
                        className="rounded-lg border px-3 py-2 text-sm text-red-600"
                      >
                        Видалити
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {filtered.length === 0 && (
            <p className="text-slate-500">Нікого не знайдено.</p>
          )}

          {isAdmin && (
            <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4">
              <h3 className="font-semibold">Додати за email</h3>
              <p className="text-xs text-slate-500">
                Людина має вже бути зареєстрована в системі.
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email"
                  className={`${inputCls} flex-1`}
                />
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className={inputCls}
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <button
                  onClick={handleAdd}
                  className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white"
                >
                  Додати
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {tab === "chat" && (
        <section className="flex h-[520px] flex-col rounded-2xl border border-slate-200 bg-white">
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.length === 0 && (
              <p className="text-center text-slate-400">
                Повідомлень ще немає. Напиши першим 👋
              </p>
            )}
            {messages.map((msg) => {
              const mine = msg.user_id === myId;
              const name = msg.full_name || "Учасник";
              return (
                <div
                  key={msg.id}
                  className={`flex items-end gap-2 ${
                    mine ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white ${avatarColor(
                      msg.user_id
                    )}`}
                  >
                    {initial(name)}
                  </div>
                  <div
                    className={`group max-w-[75%] rounded-2xl px-4 py-2 ${
                      mine
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {!mine && (
                      <p className="text-xs font-semibold opacity-70">{name}</p>
                    )}
                    <p className="whitespace-pre-wrap break-words text-sm">
                      {msg.content}
                    </p>
                    <p className="mt-1 flex items-center gap-2 text-[10px] opacity-60">
                      {new Date(msg.created_at).toLocaleTimeString("uk-UA", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                      {(mine || isAdmin) && (
                        <button
                          onClick={() => deleteMessage(msg.id)}
                          className="hidden underline group-hover:inline"
                        >
                          видалити
                        </button>
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={chatEnd} />
          </div>
          <div className="flex gap-2 border-t p-3">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && sendMessage()}
              placeholder="Напиши повідомлення..."
              className={`${inputCls} flex-1`}
            />
            <button
              onClick={sendMessage}
              className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
            >
              Надіслати
            </button>
          </div>
        </section>
      )}

      {tab === "reviews" && (
        <section className="space-y-3">
          {reviews.length === 0 && (
            <p className="text-slate-500">Поки що немає перевірок.</p>
          )}
          {reviews.map((r) => (
            <a
              key={r.id}
              href={`/history/${r.id}`}
              className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 hover:shadow-md"
            >
              <div className="text-2xl font-bold">{r.score ?? "—"}</div>
              <div>
                <p className="font-semibold">
                  {r.title}{" "}
                  <span className="text-sm font-normal text-slate-500">
                    • {r.language}
                  </span>
                </p>
                <p className="text-xs text-slate-400">
                  {new Date(r.created_at).toLocaleString("uk-UA")}
                </p>
              </div>
            </a>
          ))}
        </section>
      )}
    </main>
  );
}

export default function TeamDetailsPage() {
  return (
    <Suspense fallback={<main className="p-8">Завантаження...</main>}>
      <TeamDetails />
    </Suspense>
  );
}
