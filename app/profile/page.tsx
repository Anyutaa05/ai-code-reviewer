"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export default function ProfilePage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [uid, setUid] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [jobTitle, setJobTitle] = useState("");
  const [bio, setBio] = useState("");
  const [reviewCount, setReviewCount] = useState(0);
  const [teamCount, setTeamCount] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        router.push("/login");
        return;
      }
      setUid(u.user.id);
      setEmail(u.user.email ?? "");

      const { data: p } = await supabase
        .from("profiles")
        .select("full_name, job_title, bio")
        .eq("id", u.user.id)
        .maybeSingle();
      setFullName(p?.full_name ?? "");
      setJobTitle(p?.job_title ?? "");
      setBio(p?.bio ?? "");

      const { count: rc } = await supabase
        .from("reviews")
        .select("id", { count: "exact", head: true })
        .eq("user_id", u.user.id);
      setReviewCount(rc ?? 0);

      const { count: tc } = await supabase
        .from("team_members")
        .select("team_id", { count: "exact", head: true })
        .eq("user_id", u.user.id);
      setTeamCount(tc ?? 0);

      setLoading(false);
    }
    load();
  }, []);

  async function handleSave() {
    setSaving(true);
    setError("");
    setMessage("");
    const { error } = await supabase.from("profiles").upsert({
      id: uid,
      full_name: fullName.trim(),
      job_title: jobTitle.trim() || null,
      bio: bio.trim() || null,
    });
    if (error) setError(error.message);
    else {
      await supabase.auth.updateUser({ data: { full_name: fullName.trim() } });
      setMessage("Збережено ✓");
    }
    setSaving(false);
  }

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div
          className={`flex h-20 w-20 items-center justify-center rounded-full text-3xl font-bold text-white ${avatarColor(
            email
          )}`}
        >
          {initial(fullName || email)}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{fullName || "Без імені"}</h1>
          <p className="text-slate-500">{jobTitle || "Посада не вказана"}</p>
          <p className="text-sm text-slate-400">{email}</p>
        </div>
        <div className="hidden gap-3 sm:flex">
          <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
            <p className="text-2xl font-bold">{reviewCount}</p>
            <p className="text-xs text-slate-500">перевірок</p>
          </div>
          <div className="rounded-xl bg-slate-50 px-4 py-3 text-center">
            <p className="text-2xl font-bold">{teamCount}</p>
            <p className="text-xs text-slate-500">команд</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-bold">Редагувати профіль</h2>
        <div>
          <label className="mb-1 block text-sm text-slate-500">Ім'я</label>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-500">Посада</label>
          <input
            value={jobTitle}
            onChange={(e) => setJobTitle(e.target.value)}
            placeholder="Напр. Frontend developer"
            className={inputCls}
          />
        </div>
        <div>
          <label className="mb-1 block text-sm text-slate-500">Про мене</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={4}
            placeholder="Коротко про себе, стек, інтереси"
            className={inputCls}
          />
        </div>
        {error && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}
        {message && (
          <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
            {message}
          </p>
        )}
        <button
          onClick={handleSave}
          disabled={saving}
          className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          {saving ? "Зберігаю..." : "Зберегти"}
        </button>
      </div>
    </main>
  );
}
