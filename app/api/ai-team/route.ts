import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";

export const maxDuration = 60;

interface WorkerResult {
  role: string;
  title: string;
  output: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const COOKIE_NAME = "786ai_admin_session";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const ADMIN_PROFILE = `
ADMIN / BOSS PROFILE:
- Name: ${process.env.ADMIN_NAME || "Ali Raza"} (Founder & Boss of 786 AI Hub)
- Website: https://786ai-hub.vercel.app
- Location & Payouts: Pakistan (Payoneer, Wise, Binance Pay for global clients; Easypaisa, JazzCash, Allied Bank for local clients)
- Workflow: 100% Mobile-First (Android + Termux CLI, Next.js, Vercel, GitHub, free Gemini API)
`;

function getSecret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || "";
}

function safeEqual(a: string, b: string) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifySessionToken(token: string, secret: string) {
  if (!token || !secret || !token.includes(".")) return false;
  const [payload, sig] = token.split(".");
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (!safeEqual(sig, expectedSig)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data.role === "admin" && Number(data.exp) > Date.now();
  } catch {
    return false;
  }
}

async function callGeminiContents(
  systemPrompt: string,
  contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }>,
  apiKey: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `${ADMIN_PROFILE}\n\n${systemPrompt}` }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    if (response.status === 429) {
      throw new Error("Free Gemini API rate limit reached. Please wait 30 seconds and try again.");
    }
    throw new Error(`Gemini API error (${response.status}): ${errorText}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("Gemini returned an empty response.");
  return text.trim();
}

export async function POST(req: NextRequest) {
  try {
    const secret = getSecret();
    const token = req.cookies.get(COOKIE_NAME)?.value || "";
    if (!verifySessionToken(token, secret)) {
      return NextResponse.json(
        { error: "Unauthorized: Please log in to Admin Panel first." },
        { status: 401 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is missing." }, { status: 500 });
    }

    const body = await req.json();
    const mode = body?.mode === "team" ? "team" : "chat";

    if (mode === "chat") {
      const rawMessages: ChatMessage[] = Array.isArray(body?.messages) ? body.messages : [];
      const cleanMessages = rawMessages
        .filter((m) => m && typeof m.text === "string" && m.text.trim().length > 0)
        .slice(-16)
        .map((m) => ({
          role: (m.role === "assistant" ? "model" : "user") as "user" | "model",
          parts: [{ text: m.text.trim() }],
        }));

      if (cleanMessages.length === 0) {
        return NextResponse.json({ error: "Please write a message first." }, { status: 400 });
      }

      const reply = await callGeminiContents(
        "You are 786AI Team Manager, reporting directly to the Admin/Boss. Reply in the same language the Boss uses (Roman Urdu, Urdu, or English). Be concise, practical, and mobile-first. You coordinate Researcher, Creator, and QA workers to help the Boss win clients, write code/copy, grow 786ai-hub.vercel.app, and earn online via Payoneer, Wise, or Easypaisa/JazzCash.",
        cleanMessages,
        apiKey
      );

      return NextResponse.json({ success: true, mode: "chat", reply });
    }

    const task = typeof body?.task === "string" ? body.task.trim() : "";
    const niche = typeof body?.niche === "string" ? body.niche.trim() : "Global Digital Service";

    if (!task) {
      return NextResponse.json({ error: "Please enter a task for your 786AI team." }, { status: 400 });
    }

    const researchOutput = await callGeminiContents(
      "You are 786AI Researcher working exclusively for the Admin/Boss. Research the target market, client pain points, and best mobile-friendly angles to win this task.",
      [{ role: "user", parts: [{ text: `Boss Task: ${task}\nNiche/Market: ${niche}` }] }],
      apiKey
    );

    const creatorOutput = await callGeminiContents(
      "You are 786AI Creator working exclusively for the Admin/Boss. Produce the complete, ready-to-send deliverable branded for the Admin and 786 AI Hub, with zero placeholders.",
      [{ role: "user", parts: [{ text: `Boss Task: ${task}\nNiche: ${niche}\n\nResearcher Brief:\n${researchOutput}` }] }],
      apiKey
    );

    const qaOutput = await callGeminiContents(
      "You are 786AI QA & Mobile Workflow Manager reporting to the Admin/Boss. Check quality, give a 3-step Mobile Execution Checklist, and suggest pricing (USD & PKR) with Payoneer/Wise/Easypaisa payout instructions.",
      [{ role: "user", parts: [{ text: `Boss Task: ${task}\n\nCreator Deliverable:\n${creatorOutput}` }] }],
      apiKey
    );

    const workers: WorkerResult[] = [
      { role: "researcher", title: "1. 786AI Researcher", output: researchOutput },
      { role: "creator", title: "2. 786AI Creator (Deliverable)", output: creatorOutput },
      { role: "qa", title: "3. 786AI QA & Mobile Workflow", output: qaOutput },
    ];

    return NextResponse.json({ success: true, mode: "team", model: GEMINI_MODEL, workers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to run 786AI Team.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
