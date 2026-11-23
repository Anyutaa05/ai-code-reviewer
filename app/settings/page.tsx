"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

export default function SettingsPage() {
  const supabase = createClient();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");
  const [confirmText, setConfirmText] = useState("");
  const [delErr, setDelErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) router.push("/login");
      else {
        setEmail(data.user.email ?? "");
        setLoading(false);
      }
    });
  }, []);

  async function changePassword() {
    setPwErr("");
    setPwMsg("");
    if (password.length < 6) return setPwErr("Пароль має бути мінімум 6 символів.");
    if (password !== password2) return setPwErr("Паролі не збігаються.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) return setPwErr(error.message);
    setPassword("");
    setPassword2("");
    setPwMsg("Пароль змінено ✓");
  }

  async function deleteAccount() {
    setDelErr("");
    setBusy(true);
    const { error } = await supabase.rpc("delete_my_account");
    if (error) {
      setBusy(false);
      return setDelErr(error.message);
    }
    await supabase.auth.signOut();
    router.push("/");
  }

  if (loading) return <main className="p-8">Завантаження...</main>;

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-3xl font-bold">Налаштування</h1>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Акаунт</h2>
        <p className="text-sm text-slate-500">Email: {email}</p>
      </section>

      <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Змінити пароль</h2>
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
        {pwErr && (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{pwErr}</p>
        )}
        {pwMsg && (
          <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">{pwMsg}</p>
        )}
        <button
          onClick={changePassword}
          disabled={busy}
          className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
        >
          Зберегти пароль
        </button>
      </section>

      <section className="space-y-3 rounded-2xl border border-red-200 bg-red-50/50 p-5">
        <h2 className="font-bold text-red-700">Небезпечна зона</h2>
        <p className="text-sm text-slate-600">
          Видалення акаунта незворотне: зникнуть твій профіль, проєкти,
          перевірки й повідомлення. Щоб підтвердити, введи слово{" "}
          <b>ВИДАЛИТИ</b>.
        </p>
        <input
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="ВИДАЛИТИ"
          className={fieldCls}
        />
        {delErr && (
          <p className="rounded-xl bg-red-100 p-3 text-sm text-red-700">{delErr}</p>
        )}
        <button
          onClick={deleteAccount}
          disabled={confirmText !== "ВИДАЛИТИ" || busy}
          className="rounded-xl bg-red-600 px-5 py-3 font-semibold text-white hover:bg-red-700 disabled:opacity-40"
        >
          Видалити акаунт
        </button>
      </section>
    </main>
  );
}
