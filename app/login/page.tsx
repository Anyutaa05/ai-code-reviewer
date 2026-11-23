"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "register";
type Plan = "solo" | "create" | "join";

const inputCls =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

const plans: { id: Plan; title: string; desc: string }[] = [
  { id: "solo", title: "Індивідуально", desc: "Працюю сам" },
  { id: "create", title: "Створити команду", desc: "Я власник" },
  { id: "join", title: "Приєднатись", desc: "Маю код" },
];

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [mode, setMode] = useState<Mode>("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [plan, setPlan] = useState<Plan>("solo");
  const [teamName, setTeamName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

    async function handleForgot() {
    setError("");
    setMessage("");
    if (!email.trim())
      return setError("Введи email, на який надіслати лист.");
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) setError(error.message);
    else
      setMessage(
        "Якщо такий акаунт існує, ми надіслали лист із посиланням для скидання пароля."
      );
  }

    async function handleOAuth(provider: "github" | "google") {
    setError("");
    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/dashboard` },
    });
    if (error) setError(error.message);
  }


  async function handleSubmit() {
    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("Введи email і пароль.");
      return;
    }
    if (mode === "register") {
      if (!fullName.trim()) return setError("Введи своє ім'я.");
      if (plan === "create" && !teamName.trim())
        return setError("Введи назву команди.");
      if (plan === "join" && !inviteCode.trim())
        return setError("Введи код запрошення.");
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.push("/dashboard");
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
                options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },

      });
      if (error) throw error;

      if (!data.session) {
        setMessage(
          "Перевір пошту й підтверди email, потім увійди. Команду можна створити або приєднатись до неї на сторінці «Команди»."
        );
        return;
      }

      if (plan === "create") {
        const { error } = await supabase.rpc("create_team", {
          team_name: teamName.trim(),
          team_description: null,
        });
        if (error) throw error;
      } else if (plan === "join") {
        const { error } = await supabase.rpc("join_team_by_code", {
          code: inviteCode,
        });
        if (error) {
          throw new Error(
            "Акаунт створено, але не вдалося приєднатись: " +
              error.message +
              ". Спробуй ще раз на сторінці «Команди»."
          );
        }
      }
      router.push("/dashboard");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 p-12 text-white lg:flex">
        <a href="/" className="flex items-center gap-2 text-lg font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/20">
            AI
          </span>
          Code Reviewer
        </a>
        <div className="space-y-6">
          <h2 className="text-4xl font-bold leading-tight">
            Код-рев'ю за секунди, а не за години
          </h2>
          <ul className="space-y-3 text-indigo-100">
            <li>✓ Помилки, безпека й якість коду в одному звіті</li>
            <li>✓ Історія перевірок і порівняння версій</li>
            <li>✓ Команди, ролі та спільні проєкти</li>
          </ul>
        </div>
        <p className="text-sm text-indigo-200">© AI Code Reviewer</p>
      </aside>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6">
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            {(["login", "register"] as Mode[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setMode(m);
                  setError("");
                  setMessage("");
                }}
                className={`rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === m
                    ? "bg-white text-indigo-700 shadow"
                    : "text-slate-500 hover:text-slate-700"
                }`}
              >
                {m === "login" ? "Вхід" : "Реєстрація"}
              </button>
            ))}
          </div>

          <div>
            <h1 className="text-2xl font-bold">
              {mode === "login" ? "З поверненням 👋" : "Створи акаунт"}
            </h1>
            <p className="text-sm text-slate-500">
              {mode === "login"
                ? "Увійди, щоб продовжити роботу."
                : "Це займе хвилину."}
            </p>
          </div>

          <div className="space-y-3">
                      <button
            onClick={() => handleOAuth("github")}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 text-sm font-semibold hover:bg-slate-50"
          >
            Продовжити з GitHub
          </button>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <div className="h-px flex-1 bg-slate-200" />
            або
            <div className="h-px flex-1 bg-slate-200" />
          </div>
            {mode === "register" && (
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ім'я"
                className={inputCls}
              />
            )}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className={inputCls}
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Пароль (мін. 6 символів)"
              className={inputCls}
              onKeyDown={(e) =>
                e.key === "Enter" && mode === "login" && handleSubmit()
              }
            />
          </div>

          {mode === "register" && (
            <div className="space-y-3">
              <p className="text-sm font-semibold">Як ти будеш працювати?</p>
              <div className="grid grid-cols-3 gap-2">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPlan(p.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      plan === p.id
                        ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-100"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <p className="text-sm font-semibold">{p.title}</p>
                    <p className="text-xs text-slate-500">{p.desc}</p>
                  </button>
                ))}
              </div>

              {plan === "create" && (
                <input
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                  placeholder="Назва команди"
                  className={inputCls}
                />
              )}
              {plan === "join" && (
                <input
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  placeholder="Код запрошення, напр. A1B2C3D4"
                  className={`${inputCls} font-mono tracking-widest`}
                />
              )}
            </div>
          )}

                    {mode === "login" && (
            <button
              onClick={handleForgot}
              className="text-sm text-indigo-600 hover:underline"
            >
              Забули пароль?
            </button>
          )}


          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {message && (
            <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
              {message}
            </p>
          )}

          <button
            onClick={handleSubmit}
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading
              ? "Зачекай..."
              : mode === "login"
              ? "Увійти"
              : "Створити акаунт"}
          </button>

          <p className="text-center text-sm text-slate-500">
            {mode === "login" ? "Ще немає акаунта? " : "Вже є акаунт? "}
            <button
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              className="font-semibold text-indigo-600 hover:underline"
            >
              {mode === "login" ? "Зареєструйся" : "Увійди"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
