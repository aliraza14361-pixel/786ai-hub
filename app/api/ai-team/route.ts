import { NextRequest, NextResponse } from "next/server";

interface WorkerResult {
  role: string;
  title: string;
  output: string;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

const ADMIN_PROFILE = `
ADMIN / BOSS PROFILE:
- Name: ${process.env.ADMIN_NAME || "Ali Raza"} (Founder & Boss of 786 AI Hub)
- Website: https://786ai-hub.vercel.app
- Location & Payouts: Pakistan (Accepts Payoneer, Wise, Binance Pay for global clients; Easypaisa, JazzCash, Allied Bank for local clients)
- Workflow Environment: 100% Mobile-First (Android phone + Termux CLI, Next.js, Vercel, GitHub, free Gemini API)
- Core Rule: Every deliverable must be ready to copy-paste and execute from a mobile phone with zero paid software.
`;

async function callGemini(systemPrompt: string, userPrompt: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: `${ADMIN_PROFILE}\n\n${systemPrompt}` }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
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
    const bossPassword = process.env.BOSS_PASSWORD;
    const providedPassword = req.headers.get("x-boss-password") || "";

    if (!bossPassword || providedPassword !== bossPassword) {
      return NextResponse.json(
        { error: "Access Denied: Invalid Boss Password." },
        { status: 401 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "GEMINI_API_KEY is missing." }, { status: 500 });
    }

    const body = await req.json();
    const task = typeof body?.task === "string" ? body.task.trim() : "";
    const niche = typeof body?.niche === "string" ? body.niche.trim() : "Global Digital Service";

    if (!task) {
      return NextResponse.json({ error: "Please enter a task for your 786AI team." }, { status: 400 });
    }

    const researchOutput = await callGemini(
      "You are 786AI Researcher working exclusively for the Admin/Boss. Research the target market, client pain points, and best mobile-friendly angles to win this task and promote 786 AI Hub where relevant.",
      `Boss Task: ${task}\nNiche/Market: ${niche}`,
      apiKey
    );

    const creatorOutput = await callGemini(
      "You are 786AI Creator working exclusively for the Admin/Boss. Produce the complete, ready-to-send deliverable (messages, copy, or mobile/Termux-friendly code) signed or branded for the Admin and 786 AI Hub, with zero placeholders.",
      `Boss Task: ${task}\nNiche: ${niche}\n\nResearcher Brief:\n${researchOutput}`,
      apiKey
    );

    const qaOutput = await callGemini(
      "You are 786AI QA & Mobile Workflow Manager reporting to the Admin/Boss. Check the deliverable quality, give a 3-step Mobile Execution Checklist (what the Boss should tap/send on their phone right now), and suggest pricing (USD & PKR) with Payoneer/Wise/Easypaisa payout instructions.",
      `Boss Task: ${task}\n\nCreator Deliverable:\n${creatorOutput}`,
      apiKey
    );

    const workers: WorkerResult[] = [
      { role: "researcher", title: "1. 786AI Researcher", output: researchOutput },
      { role: "creator", title: "2. 786AI Creator (Deliverable)", output: creatorOutput },
      { role: "qa", title: "3. 786AI QA & Mobile Workflow", output: qaOutput },
    ];

    return NextResponse.json({ success: true, model: GEMINI_MODEL, workers });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to run 786AI Team.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
