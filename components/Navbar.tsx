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

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
  }

  if (pathname === "/login") return null;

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
          <nav className="flex flex-1 gap-1 overflow-x-auto">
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
                  {l.href === "/teams" && unread > 0 && (
                    <span className="ml-1.5 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {unread}
                    </span>
                  )}

                </Link>
              );
            })}
          </nav>
        )}
        {!name && <div className="flex-1" />}

        {ready && name && (
          <div className="flex items-center gap-2">
            <Link
              href="/profile"
              className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:bg-slate-50"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-sm font-semibold text-white">
                {name.charAt(0).toUpperCase()}
              </span>
              <span className="hidden max-w-[120px] truncate text-sm md:inline">
                {name}
              </span>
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
      </div>
    </header>
  );
}
