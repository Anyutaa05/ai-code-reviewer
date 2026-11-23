"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/review", label: "Review" },
  { href: "/projects", label: "Проєкти" },
  { href: "/history", label: "Історія" },
  { href: "/teams", label: "Команди" },
];

export default function Navbar() {
  const supabase = createClient();
  const pathname = usePathname();
  const router = useRouter();
  const [name, setName] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    async function load() {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        setName(null);
      } else {
        const { data: profile } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", data.user.id)
          .maybeSingle();
        setName(profile?.full_name || data.user.email || "Профіль");
      }
      setReady(true);
    }
    load();
    const { data: sub } = supabase.auth.onAuthStateChange(() => load());
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!name) {
      setUnread(0);
      return;
    }
    async function loadUnread() {
      const { data } = await supabase.rpc("get_unread_counts");
      setUnread(
        (data ?? []).reduce((s: number, r: any) => s + Number(r.unread), 0)
      );
    }
    loadUnread();
    const timer = setInterval(loadUnread, 10000);
    return () => clearInterval(timer);
  }, [name, pathname]);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (pathname === "/login") return null;

  const badge = (href: string) =>
    href === "/teams" && unread > 0 ? (
      <span className="ml-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
        {unread}
      </span>
    ) : null;

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 backdrop-blur print:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-sm text-white">
            AI
          </span>
          <span className="hidden sm:inline">Code Reviewer</span>
        </Link>

        {name && (
          <nav className="hidden flex-1 gap-1 md:flex">
            {links.map((l) => {
              const active = pathname.startsWith(l.href);
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                    active
                      ? "bg-indigo-50 text-indigo-700"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {l.label}
                  {badge(l.href)}
                </Link>
              );
            })}
          </nav>
        )}
        <div className="flex-1 md:hidden" />
        {!name && <div className="hidden flex-1 md:block" />}

        {ready && name && (
          <div className="hidden items-center gap-2 md:flex">
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:bg-slate-50"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
                {name.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[120px] truncate text-sm">{name}</span>
            </Link>
            <Link
              href="/settings"
              className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
            >
              Налаштування
            </Link>
            <button
              onClick={handleLogout}
              className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
            >
              Вийти
            </button>
          </div>
        )}

        {ready && !name && (
          <Link
            href="/login"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Увійти
          </Link>
        )}

        {ready && name && (
          <button
            onClick={() => setOpen(!open)}
            aria-label="Меню"
            className="relative rounded-lg border border-slate-200 p-2 md:hidden"
          >
            <span className="block h-0.5 w-5 bg-slate-700" />
            <span className="my-1 block h-0.5 w-5 bg-slate-700" />
            <span className="block h-0.5 w-5 bg-slate-700" />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-red-500" />
            )}
          </button>
        )}
      </div>

      {open && name && (
        <div className="space-y-1 border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`block rounded-lg px-3 py-3 text-sm font-medium ${
                pathname.startsWith(l.href)
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-slate-700"
              }`}
            >
              {l.label}
              {badge(l.href)}
            </Link>
          ))}
          <div className="my-2 border-t border-slate-100" />
          <Link href="/profile" className="block rounded-lg px-3 py-3 text-sm">
            Профіль ({name})
          </Link>
          <Link href="/settings" className="block rounded-lg px-3 py-3 text-sm">
            Налаштування
          </Link>
          <button
            onClick={handleLogout}
            className="block w-full rounded-lg px-3 py-3 text-left text-sm text-red-600"
          >
            Вийти
          </button>
        </div>
      )}
    </header>
  );
}
