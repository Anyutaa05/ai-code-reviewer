import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
  try {
    const { code, language } = await req.json();

    if (!code || code.trim().length < 5) {
      return NextResponse.json({ error: "Код порожній" }, { status: 400 });
    }
    if (code.length > 20000) {
      return NextResponse.json({ error: "Код завеликий" }, { status: 400 });
    }

    const prompt = `Ти досвідчений code reviewer. Проаналізуй код мовою ${language}.
Відповідай українською. Поверни ТІЛЬКИ JSON такого вигляду:
{
  "score": число 0-100,
  "summary": "короткий підсумок",
  "issues": [
    {
      "severity": "Critical | High | Medium | Low | Info",
      "category": "Bugs | Security | Performance | Code Quality | Readability | Best Practices",
      "title": "коротка назва",
      "explanation": "в чому проблема і чому це важливо",
      "suggestedFix": "виправлений код або порада"
    }
  ]
}

Код:
${code}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const result = JSON.parse(response.text ?? "{}");
    return NextResponse.json(result);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Не вдалося виконати аналіз. Спробуй ще раз." },
      { status: 500 }
    );
  }
}
