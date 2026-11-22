"use client";

import { useState } from "react";
import Editor from "@monaco-editor/react";

export default function ReviewPage() {
  const [code, setCode] = useState("# Встав свій код тут\n");
  const [language, setLanguage] = useState("python");
  const [loading, setLoading] = useState(false);

  function handleReview() {
    setLoading(true);
    // Тут пізніше буде запит до AI
    setTimeout(() => setLoading(false), 1500);
  }

  return (
    <main className="mx-auto max-w-5xl space-y-4 p-8">
      <h1 className="text-3xl font-bold">New Code Review</h1>

      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value)}
        className="rounded-lg border p-3"
      >
        <option value="python">Python</option>
        <option value="javascript">JavaScript</option>
      </select>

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
    </main>
  );
}
