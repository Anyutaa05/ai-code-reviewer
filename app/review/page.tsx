"use client";

import { useEffect, useState } from "react";
import Editor from "@monaco-editor/react";
import { createClient } from "@/lib/supabase/client";

const severityColors: Record<string, string> = {
  Critical: "bg-red-100 text-red-700",
  High: "bg-orange-100 text-orange-700",
  Medium: "bg-yellow-100 text-yellow-700",
  Low: "bg-blue-100 text-blue-700",
  Info: "bg-gray-100 text-gray-700",
};

const MAX_CHARS = 20000;
const extToLang: Record<string, string> = {
  py: "python",
  js: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",
};

export default function ReviewPage() {
  const supabase = createClient();
  const [code, setCode] = useState("# Встав свій код тут\n");
  const [language, setLanguage] = useState("python");
  const [fileName, setFileName] = useState("");
  const [teams, setTeams] = useState<any[]>([]);
  const [teamId, setTeamId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadTeams() {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return;
      const { data } = await supabase
        .from("team_members")
        .select("role, teams(id, name)")
        .eq("user_id", u.user.id)
        .in("role", ["admin", "developer"]);
      setTeams((data ?? []).map((m: any) => m.teams).filter(Boolean));
    }
    loadTeams();
  }, []);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!extToLang[ext]) {
      setError("Підтримуються файли: .py, .js, .jsx, .ts, .tsx");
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
    setFileName(file.name);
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
        title: fileName || `${language} review`,
        language,
        code,
        score: data.score,
        summary: data.summary,
        team_id: teamId || null,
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
    setLoading(true);
    setError("");
    setResult(null);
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
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-8">
      <h1 className="text-3xl font-bold">New Code Review</h1>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value)}
          className="rounded-lg border p-3"
        >
          <option value="python">Python</option>
          <option value="javascript">JavaScript</option>
          <option value="typescript">TypeScript</option>
        </select>

        <label className="cursor-pointer rounded-lg border p-3">
          Завантажити файл
          <input
            type="file"
            accept=".py,.js,.jsx,.ts,.tsx"
            onChange={handleFile}
            className="hidden"
          />
        </label>

        {teams.length > 0 && (
          <select
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="rounded-lg border p-3"
          >
            <option value="">Особиста перевірка</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                Команда: {t.name}
              </option>
            ))}
          </select>
        )}
      </div>

      {fileName && (
        <p className="text-sm text-gray-500">Файл: {fileName}</p>
      )}

      <div className="overflow-hidden rounded-xl border">
        <Editor
          height="400px"
          language={language}
          value={code}
          onChange={(value) => setCode(value ?? "")}
          theme="vs-dark"
        />
      </div>

      <button
        onClick={handleReview}
        disabled={loading}
        className="rounded-lg bg-black px-6 py-3 text-white disabled:opacity-50"
      >
        {loading ? "Аналізую..." : "Review"}
      </button>

      {error && <p className="text-red-600">{error}</p>}

      {result && (
        <section className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl border p-4">
            <div className="text-5xl font-bold">{result.score}</div>
            <div>
              <p className="text-sm text-gray-500">Overall Score / 100</p>
              <p>{result.summary}</p>
            </div>
          </div>

          <h2 className="text-xl font-bold">
            Знайдено проблем: {result.issues?.length ?? 0}
          </h2>

          {result.issues?.map((issue: any, i: number) => (
            <div key={i} className="space-y-2 rounded-xl border p-4">
              <div className="flex gap-2">
                <span
                  className={`rounded px-2 py-1 text-xs font-semibold ${
                    severityColors[issue.severity] ?? severityColors.Info
                  }`}
                >
                  {issue.severity}
                </span>
                <span className="rounded bg-gray-100 px-2 py-1 text-xs">
                  {issue.category}
                </span>
              </div>
              <h3 className="text-lg font-semibold">{issue.title}</h3>
              <p className="text-gray-700">{issue.explanation}</p>
              <p className="text-sm font-semibold">Suggested fix:</p>
              <pre className="overflow-auto whitespace-pre-wrap rounded-lg bg-gray-900 p-3 text-sm text-gray-100">
                {issue.suggestedFix}
              </pre>
            </div>
          ))}
        </section>
      )}

      <a href="/history" className="block text-sm text-gray-500 underline">
        Історія перевірок →
      </a>
    </main>
  );
}
