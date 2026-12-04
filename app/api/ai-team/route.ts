import { NextRequest, NextResponse } from "next/server";

interface WorkerResult {
  role: string;
  title: string;
  output: string;
}

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";

async function callGemini(systemPrompt: string, userPrompt: string, apiKey: string): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2048,
      },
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
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }
  return text.trim();
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in environment variables (.env.local or Vercel Settings)." },
        { status: 500 }
      );
    }

    const body = await req.json();
    const task = typeof body?.task === "string" ? body.task.trim() : "";
    const niche = typeof body?.niche === "string" ? body.niche.trim() : "Global Digital Service";

    if (!task) {
      return NextResponse.json({ error: "Please enter a task for your 786AI team." }, { status: 400 });
    }

    const researchOutput = await callGemini(
      "You are 786AI Researcher, a sharp market and client research worker. Provide concise, actionable research: target audience pain points, key selling angles, keywords, and structure needed to complete the Boss's task. Keep it structured in clean bullet points.",
      `Boss Task: ${task}\nNiche/Market: ${niche}`,
      apiKey
    );

    const creatorOutput = await callGemini(
      "You are 786AI Creator, an expert copywriter, developer, and digital asset builder. Using the Researcher's brief, produce the complete, ready-to-deliver client work (no placeholders, ready to copy-paste and sell).",
      `Boss Task: ${task}\nNiche: ${niche}\n\nResearcher Brief:\n${researchOutput}`,
      apiKey
    );

    const qaOutput = await callGemini(
      "You are 786AI QA Reviewer reporting directly to the Boss. Review the Creator's output for quality, highlight any improvements, suggest a realistic price range (USD & PKR) to charge a client, and recommend the best delivery/payout method (Payoneer, Wise, or local bank/Easypaisa).",
      `Boss Task: ${task}\n\nCreator Deliverable:\n${creatorOutput}`,
      apiKey
    );

    const workers: WorkerResult[] = [
      { role: "researcher", title: "1. 786AI Researcher", output: researchOutput },
      { role: "creator", title: "2. 786AI Creator (Deliverable)", output: creatorOutput },
      { role: "qa", title: "3. 786AI QA & Pricing Check", output: qaOutput },
    ];

    return NextResponse.json({
      success: true,
      model: GEMINI_MODEL,
      workers,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to run 786AI Team.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
