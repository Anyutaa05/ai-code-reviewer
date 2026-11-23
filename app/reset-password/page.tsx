"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export default function ResetPasswordPage() {
  const supabase = createClient();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [waited, setWaited] = useState(false);
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || event === "SIGNED_IN") setReady(true);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setReady(true);
    });
    const t = setTimeout(() => setWaited(true), 3000);
    return () => {
      sub.subscription.unsubscribe();
      clearTimeout(t);
    };
  }, []);

  async function handleSave() {
    setError("");
    if (password.length < 6) return setError("Пароль має бути мінімум 6 символів.");
    if (password !== password2) return setError("Паролі не збігаються.");
    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) return setError(error.message);
    setDone(true);
    setTimeout(() => router.push("/dashboard"), 1500);
  }

  return (
    <main className="flex min-h-[80vh] items-center justify-center p-6">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-6">
        <h1 className="text-2xl font-bold">Новий пароль</h1>

        {done ? (
          <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
            Пароль змінено ✓ Перенаправляю...
          </p>
        ) : !ready ? (
          <div className="space-y-3 text-sm text-slate-500">
            <p>Перевіряю посилання...</p>
            {waited && (
              <p>
                Якщо нічого не відбувається, посилання недійсне або застаріло.
                Відкрий його в тому ж браузері, де запитувала скидання, або{" "}
                <Link href="/login" className="text-indigo-600 underline">
                  запроси новий лист
                </Link>
                .
              </p>
            )}
          </div>
        ) : (
          <>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Новий пароль"
              className={fieldCls}
            />
            <input
              type="password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              placeholder="Повтори пароль"
              className={fieldCls}
            />
            {error && (
              <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
            )}
            <button
              onClick={handleSave}
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {loading ? "Зберігаю..." : "Зберегти пароль"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
