"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Editor from "@monaco-editor/react";
import { createClient } from "@/lib/supabase/client";

const severityColors: Record<string, string> = {
  Critical: "bg-red-100 text-red-700",
  High: "bg-orange-100 text-orange-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Low: "bg-blue-100 text-blue-700",
  Info: "bg-slate-100 text-slate-700",
};
const severities = ["Critical", "High", "Medium", "Low", "Info"];

const MAX_CHARS = 20000;
const extToLang: Record<string, string> = {
  py: "python",
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
  java: "java",
  cs: "csharp",
  go: "go",
};
const languages = [
  ["python", "Python"],
  ["javascript", "JavaScript"],
  ["typescript", "TypeScript"],
  ["java", "Java"],
  ["csharp", "C#"],
  ["go", "Go"],
];

const fieldCls =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

function scoreColor(score: number) {
  if (score >= 80) return "text-emerald-600 border-emerald-500";
  if (score >= 50) return "text-amber-600 border-amber-500";
  return "text-red-600 border-red-500";
}

function ReviewPageInner() {
  const supabase = createClient();
  const searchParams = useSearchParams();
  const presetProject = searchParams.get("project");

  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [title, setTitle] = useState("");
  const [teams, setTeams] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [teamId, setTeamId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    async function load() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data: t } = await supabase
        .from("team_members")
        .select("role, teams(id, name)")
        .eq("user_id", u.user.id)
        .in("role", ["admin", "developer"]);
      setTeams((t ?? []).map((m: any) => m.teams).filter(Boolean));

      const { data: p } = await supabase
        .from("projects")
        .select("id, name, team_id, user_id")
        .order("created_at", { ascending: false });
      setProjects(p ?? []);

      if (presetProject) {
        const found = (p ?? []).find((x: any) => x.id === presetProject);
        if (found) {
          setProjectId(found.id);
          setTeamId(found.team_id ?? "");
        }
      }
    }
    load();
  }, []);

  const availableProjects = projects.filter((p) =>
    teamId ? p.team_id === teamId : !p.team_id
  );

  function onTeamChange(value: string) {
    setTeamId(value);
    setProjectId("");
  }

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!extToLang[ext]) {
      setError("Підтримуються файли: .py, .js, .jsx, .ts, .tsx, .java, .cs, .go");
      e.target.value = "";
      return;
    }
    if (file.size > 100_000) {
      setError("Файл завеликий.");
      e.target.value = "";
      return;
    }
    const text = await file.text();
    if (text.length > MAX_CHARS) {
      setError(`Файл завеликий (максимум ${MAX_CHARS} символів).`);
      e.target.value = "";
      return;
    }
    setCode(text);
    setLanguage(extToLang[ext]);
    if (!title) setTitle(file.name);
    setResult(null);
    e.target.value = "";
  }

  async function saveReview(data: any) {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      throw new Error("Ти не залогінена. Увійди на /login і спробуй ще раз.");
    }

    const { data: review, error } = await supabase
      .from("reviews")
      .insert({
        title: title.trim() || `${language} review`,
        language,
        code,
        score: data.score,
        summary: data.summary,
        team_id: teamId || null,
        project_id: projectId || null,
      })
      .select("id")
      .single();

    if (error || !review) {
      throw new Error("Не вдалося зберегти: " + (error?.message ?? ""));
    }

    const issues = (data.issues ?? []).map((i: any) => ({
      review_id: review.id,
      severity: i.severity,
      category: i.category,
      title: i.title,
      explanation: i.explanation,
      suggested_fix: i.suggestedFix,
    }));

    if (issues.length > 0) {
      const { error: issuesError } = await supabase
        .from("issues")
        .insert(issues);
      if (issuesError) throw new Error(issuesError.message);
    }
  }

  async function handleReview() {
    if (code.trim().length < 5) {
      setError("Встав код або завантаж файл.");
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setSaved(false);
    setFilter("All");
    try {
      const res = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Помилка");
      setResult(data);
      await saveReview(data);
      setSaved(true);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const issues: any[] = result?.issues ?? [];
  const shown = issues.filter((i) => filter === "All" || i.severity === filter);

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">Нова перевірка</h1>
        <p className="text-slate-500">
          Встав код або завантаж файл, обери проєкт і запусти аналіз.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-red-400" />
              <span className="h-3 w-3 rounded-full bg-yellow-400" />
              <span className="h-3 w-3 rounded-full bg-green-400" />
              <span className="ml-3 text-sm text-slate-500">
                {title || "untitled"}
              </span>
            </div>
            <div className="flex gap-2">
              <label className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm hover:bg-slate-50">
                Завантажити файл
                <input
                  type="file"
                  accept=".py,.js,.jsx,.ts,.tsx,.java,.cs,.go"
                  onChange={handleFile}
                  className="hidden"
                />
              </label>
              <button
                onClick={() => {
                  setCode("");
                  setResult(null);
                }}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm hover:bg-slate-50"
              >
                Очистити
              </button>
            </div>
          </div>
          <Editor
            height="520px"
            language={language}
            value={code}
            onChange={(value) => setCode(value ?? "")}
            theme="vs-dark"
            options={{
              fontSize: 14,
              minimap: { enabled: false },
              padding: { top: 12 },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              wordWrap: "on",
            }}
          />
          <div className="flex justify-between border-t border-slate-200 bg-slate-50 px-4 py-2 text-xs text-slate-500">
            <span>{code.split("\n").length} рядків</span>
            <span
              className={code.length > MAX_CHARS ? "font-semibold text-red-600" : ""}
            >
              {code.length} / {MAX_CHARS} символів
            </span>
          </div>
        </section>

        <aside className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="font-bold">Налаштування</h2>

          <div>
            <label className="mb-1 block text-sm text-slate-500">Назва</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Напр. login.py"
              className={fieldCls}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-500">Мова</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className={fieldCls}
            >
              {languages.map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-500">Команда</label>
            <select
              value={teamId}
              onChange={(e) => onTeamChange(e.target.value)}
              className={fieldCls}
            >
              <option value="">Особиста перевірка</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm text-slate-500">Проєкт</label>
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              className={fieldCls}
            >
              <option value="">Без проєкту</option>
              {availableProjects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <a
              href="/projects"
              className="mt-1 inline-block text-xs text-indigo-600 hover:underline"
            >
              + Створити проєкт
            </a>
          </div>

          <button
            onClick={handleReview}
            disabled={loading}
            className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Аналізую..." : "Запустити Review"}
          </button>

          {error && (
            <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {error}
            </p>
          )}
          {saved && (
            <p className="rounded-xl bg-green-50 p-3 text-sm text-green-700">
              Збережено в історію ✓
            </p>
          )}
        </aside>
      </div>

      {result && (
        <section className="space-y-4">
          <div className="flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5">
            <div
              className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-8 text-3xl font-bold ${scoreColor(
                result.score ?? 0
              )}`}
            >
              {result.score}
            </div>
            <div>
              <p className="text-sm text-slate-500">Загальна оцінка / 100</p>
              <p className="text-slate-800">{result.summary}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setFilter("All")}
              className={`rounded-full border px-3 py-1 text-sm ${
                filter === "All"
                  ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                  : "border-slate-200 bg-white"
              }`}
            >
              Усі ({issues.length})
            </button>
            {severities.map((s) => {
              const n = issues.filter((i) => i.severity === s).length;
              if (n === 0) return null;
              return (
                <button
                  key={s}
                  onClick={() => setFilter(s)}
                  className={`rounded-full border px-3 py-1 text-sm ${
                    filter === s
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  {s} ({n})
                </button>
              );
            })}
          </div>

          {shown.map((issue, i) => (
            <div
              key={i}
              className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex gap-2">
                <span
                  className={`rounded px-2 py-1 text-xs font-semibold ${
                    severityColors[issue.severity] ?? severityColors.Info
                  }`}
                >
                  {issue.severity}
                </span>
                <span className="rounded bg-slate-100 px-2 py-1 text-xs">
                  {issue.category}
                </span>
              </div>
              <h3 className="text-lg font-semibold">{issue.title}</h3>
              <p className="text-slate-700">{issue.explanation}</p>
              <p className="text-sm font-semibold">Suggested fix:</p>
              <pre className="overflow-auto whitespace-pre-wrap rounded-xl bg-slate-900 p-3 text-sm text-slate-100">
                {issue.suggestedFix}
              </pre>
            </div>
          ))}
        </section>
      )}
    </main>
  );
}

export default function ReviewPage() {
  return (
    <Suspense fallback={<main className="p-8">Завантаження...</main>}>
      <ReviewPageInner />
    </Suspense>
  );
}
