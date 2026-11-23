"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { avatarColor, initial } from "@/lib/ui";

function JoinTeam() {
  const supabase = createClient();
  const router = useRouter();
  const params = useParams<{ code: string }>();
  const code = decodeURIComponent(params.code);

  const [loading, setLoading] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState("");
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        setLoggedIn(false);
        setLoading(false);
        return;
      }
      setLoggedIn(true);
      const { data } = await supabase.rpc("get_team_preview", { code });
      setPreview(data?.[0] ?? null);
      setLoading(false);
    }
    load();
  }, [code]);

  async function handleJoin() {
    setJoining(true);
    setError("");
    const { data, error } = await supabase.rpc("join_team_by_code", { code });
    if (error) {
      setError(error.message);
      setJoining(false);
    } else router.push(`/teams/${data}`);
  }

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md items-center p-6">
      <div className="w-full space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-center">
        {!loggedIn ? (
          <>
            <h1 className="text-xl font-bold">Тебе запросили в команду</h1>
            <p className="text-sm text-slate-500">
              Спочатку увійди або зареєструйся, а потім відкрий це посилання ще
              раз. Код запрошення: <b className="font-mono">{code}</b>
            </p>
            <Link
              href="/login"
              className="inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white"
            >
              Увійти / Зареєструватись
            </Link>
          </>
        ) : !preview ? (
          <>
            <h1 className="text-xl font-bold">Код не знайдено</h1>
            <p className="text-sm text-slate-500">
              Можливо, власник оновив код. Попроси нове посилання.
            </p>
            <Link href="/teams" className="underline">До команд</Link>
          </>
        ) : (
          <>
            <div
              className={`mx-auto flex h-20 w-20 items-center justify-center rounded-2xl text-3xl font-bold text-white ${avatarColor(
                preview.name
              )}`}
            >
              {initial(preview.name)}
            </div>
            <h1 className="text-2xl font-bold">{preview.name}</h1>
            {preview.description && (
              <p className="text-slate-500">{preview.description}</p>
            )}
            <p className="text-sm text-slate-400">
              Учасників: {preview.member_count}
            </p>
            {error && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <button
              onClick={handleJoin}
              disabled={joining}
              className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {joining ? "Приєднуюсь..." : "Приєднатись до команди"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<main className="p-8">Завантаження...</main>}>
      <JoinTeam />
    </Suspense>
  );
}
