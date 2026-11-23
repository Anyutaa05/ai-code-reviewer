"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const features = [
  {
    icon: "🛡️",
    title: "Безпека",
    text: "Знаходить хардкод паролів, вразливості та небезпечні практики.",
  },
  {
    icon: "🐞",
    title: "Помилки",
    text: "Ловить баги й крайні випадки до того, як вони потраплять у прод.",
  },
  {
    icon: "⚡",
    title: "Продуктивність",
    text: "Підказує, де код працює повільніше, ніж міг би.",
  },
  {
    icon: "📈",
    title: "Історія й порівняння",
    text: "Зберігає кожну перевірку й показує, що виправлено, а що ні.",
  },
  {
    icon: "📁",
    title: "Проєкти",
    text: "Групуй перевірки за проєктами й стеж за динамікою якості.",
  },
  {
    icon: "👥",
    title: "Команди",
    text: "Ролі, код запрошення, спільні перевірки та чат команди.",
  },
];

const steps = [
  { n: "1", title: "Встав код", text: "Або завантаж файл .py, .js, .ts та інші." },
  { n: "2", title: "Запусти Review", text: "AI аналізує код за кілька секунд." },
  { n: "3", title: "Виправ і порівняй", text: "Отримай виправлення й побач, як виріс score." },
];

export default function Home() {
  const supabase = createClient();
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setLoggedIn(!!data.user));
  }, []);

  return (
    <main>
      <section className="bg-gradient-to-b from-indigo-50 to-slate-50 px-6 py-20 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <span className="inline-block rounded-full bg-indigo-100 px-4 py-1 text-sm font-medium text-indigo-700">
            AI-аналіз коду
          </span>
          <h1 className="text-5xl font-bold leading-tight md:text-6xl">
            Код-рев'ю за секунди, а не за години
          </h1>
          <p className="mx-auto max-w-xl text-lg text-slate-600">
            Встав свій код і отримай аналіз помилок, безпеки та якості з готовими
            виправленнями.
          </p>

          <div className="flex h-12 justify-center gap-3">
            {loggedIn === true && (
              <>
                <Link
                  href="/dashboard"
                  className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
                >
                  Перейти в Dashboard
                </Link>
                <Link
                  href="/review"
                  className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold hover:bg-slate-50"
                >
                  Нова перевірка
                </Link>
              </>
            )}
            {loggedIn === false && (
              <>
                <Link
                  href="/login"
                  className="rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
                >
                  Почати безкоштовно
                </Link>
                <Link
                  href="/login"
                  className="rounded-xl border border-slate-300 bg-white px-6 py-3 font-semibold hover:bg-slate-50"
                >
                  Увійти
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mx-auto mt-14 max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xl">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2">
            <span className="h-3 w-3 rounded-full bg-red-400" />
            <span className="h-3 w-3 rounded-full bg-yellow-400" />
            <span className="h-3 w-3 rounded-full bg-green-400" />
            <span className="ml-3 text-sm text-slate-500">login.py</span>
          </div>
          <div className="grid md:grid-cols-2">
            <pre className="overflow-auto bg-slate-900 p-4 text-sm text-slate-100">
{`password = "12345"

def divide(a, b):
    return a / b`}
            </pre>
            <div className="space-y-3 p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-14 w-14 items-center justify-center rounded-full border-4 border-red-500 text-xl font-bold text-red-600">
                  35
                </div>
                <p className="text-sm text-slate-600">Знайдено 2 проблеми</p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <span className="rounded bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700">
                  Critical
                </span>
                <p className="mt-1 text-sm font-semibold">
                  Жорстко закодований пароль
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 p-3">
                <span className="rounded bg-orange-100 px-2 py-0.5 text-xs font-semibold text-orange-700">
                  High
                </span>
                <p className="mt-1 text-sm font-semibold">
                  Ділення на нуль не перевіряється
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl space-y-8 px-6 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-bold">Усе, що потрібно для рев'ю</h2>
          <p className="text-slate-500">Від одного файлу до роботи цілою командою.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="text-3xl">{f.icon}</div>
              <h3 className="font-bold">{f.title}</h3>
              <p className="text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white px-6 py-16">
        <div className="mx-auto max-w-5xl space-y-8">
          <h2 className="text-center text-3xl font-bold">Як це працює</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.n} className="space-y-2 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">
                  {s.n}
                </div>
                <h3 className="font-bold">{s.title}</h3>
                <p className="text-sm text-slate-600">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="px-6 py-16 text-center">
        <div className="mx-auto max-w-2xl space-y-4 rounded-3xl bg-gradient-to-br from-indigo-600 to-indigo-800 p-10 text-white">
          <h2 className="text-3xl font-bold">Готова перевірити свій код?</h2>
          <p className="text-indigo-100">Реєстрація займає хвилину.</p>
          <Link
            href={loggedIn ? "/review" : "/login"}
            className="inline-block rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700 hover:bg-indigo-50"
          >
            {loggedIn ? "Нова перевірка" : "Створити акаунт"}
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-200 px-6 py-6 text-center text-sm text-slate-400">
        © AI Code Reviewer
      </footer>
    </main>
  );
}
