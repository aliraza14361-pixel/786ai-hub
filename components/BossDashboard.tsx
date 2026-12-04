"use client";

import React, { useState } from "react";

interface WorkerResult {
  role: string;
  title: string;
  output: string;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

const CHAT_STARTERS = [
  "Hi team, aaj $50 client lane ke liye kya karein?",
  "US dentist ke liye 3-line WhatsApp pitch likho",
  "786ai-hub ke liye 30s Reels script banao",
];

const QUICK_PRESETS = [
  {
    label: "Client Cold Outreach Pack",
    niche: "US/UK Small Businesses",
    task: "Write 3 high-converting WhatsApp & email outreach messages offering a $50 AI website + automation setup.",
  },
  {
    label: "786AI Affiliate Blog Post",
    niche: "Global AI Tools",
    task: "Write a 600-word SEO guide comparing Make.com and n8n for small businesses with a clear call-to-action.",
  },
  {
    label: "Fiverr / Upwork Gig Copy",
    niche: "Freelance Marketplace",
    task: "Create an SEO-optimized Fiverr gig title, 3 pricing packages ($15/$35/$75), and description for Next.js + AI chatbot integration.",
  },
];

export default function BossDashboard() {
  const [mode, setMode] = useState<"chat" | "team">("chat");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: "Assalam-o-Alaikum Boss! Main aapka 786AI Team Manager hoon. Aap mujh se Roman Urdu ya English mein baat kar sakte hain—bataiye aaj kaunsa kaam shuru karein?",
    },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [task, setTask] = useState("");
  const [niche, setNiche] = useState("Global Digital Service");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workers, setWorkers] = useState<WorkerResult[]>([]);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function handleSendChat(e?: React.FormEvent, overrideText?: string) {
    if (e) e.preventDefault();
    const text = (overrideText ?? chatInput).trim();
    if (!text || loading) return;

    const updatedMessages: ChatMessage[] = [...messages, { role: "user", text }];
    setMessages(updatedMessages);
    setChatInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/ai-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "chat", messages: updatedMessages }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong.");
      setMessages([...updatedMessages, { role: "assistant", text: data.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to chat with 786AI Team.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRunTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!task.trim() || loading) return;

    setLoading(true);
    setError(null);
    setWorkers([]);

    try {
      const res = await fetch("/api/ai-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "team", task, niche }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Something went wrong.");
      setWorkers(data.workers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run 786AI Team.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  return (
    <section className="mt-8 space-y-5 rounded-2xl border border-slate-800 bg-slate-950 p-5 text-slate-100 shadow-xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            786AI Boss Command Center
          </h2>
          <p className="text-xs text-slate-400">
            Admin Protected • Mobile-First AI Manager & 3 Workers ($0)
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-800 bg-slate-900 p-1 text-xs">
          <button
            type="button"
            onClick={() => setMode("chat")}
            className={`rounded-lg px-3 py-1.5 font-medium transition ${
              mode === "chat" ? "bg-sky-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Live Chat
          </button>
          <button
            type="button"
            onClick={() => setMode("team")}
            className={`rounded-lg px-3 py-1.5 font-medium transition ${
              mode === "team" ? "bg-sky-600 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            3-Worker Task
          </button>
        </div>
      </header>

      {mode === "chat" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CHAT_STARTERS.map((starter) => (
              <button
                key={starter}
                type="button"
                onClick={() => handleSendChat(undefined, starter)}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-500 hover:text-white"
              >
                {starter}
              </button>
            ))}
          </div>

          <div className="max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-800 bg-slate-900/60 p-4">
            {messages.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-sky-600 text-white"
                      : "border border-slate-800 bg-slate-950 text-slate-200"
                  }`}
                >
                  <pre className="whitespace-pre-wrap font-sans">{msg.text}</pre>
                </div>
                {msg.role === "assistant" && (
                  <button
                    type="button"
                    onClick={() => handleCopy(msg.text, `chat-${idx}`)}
                    className="mt-1 text-[11px] text-slate-400 hover:text-sky-400"
                  >
                    {copiedKey === `chat-${idx}` ? "Copied!" : "Copy reply"}
                  </button>
                )}
              </div>
            ))}
            {loading && (
              <div className="text-xs text-sky-400">786AI Manager soch raha hai...</div>
            )}
          </div>

          <form onSubmit={(e) => handleSendChat(e)} className="flex gap-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Apni AI team se baat karein (Roman Urdu ya English)..."
              className="flex-1 rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !chatInput.trim()}
              className="rounded-xl bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
            >
              Send
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setTask(preset.task);
                  setNiche(preset.niche);
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-300 transition hover:border-sky-500 hover:text-white"
              >
                + {preset.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleRunTeam} className="space-y-4">
            <input
              type="text"
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              placeholder="Target Market / Niche"
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <textarea
              rows={3}
              value={task}
              onChange={(e) => setTask(e.target.value)}
              placeholder="Workers ko poora task order likhein..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !task.trim()}
              className="w-full rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:opacity-50"
            >
              {loading ? "786AI Workers Kaam Kar Rahe Hain..." : "Assign Task to 3 Workers"}
            </button>
          </form>

          {workers.length > 0 && (
            <div className="space-y-4 pt-2">
              {workers.map((worker, index) => (
                <article
                  key={worker.role}
                  className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-sky-400">{worker.title}</h3>
                    <button
                      type="button"
                      onClick={() => handleCopy(worker.output, `worker-${index}`)}
                      className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700"
                    >
                      {copiedKey === `worker-${index}` ? "Copied!" : "Copy"}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
                    {worker.output}
                  </pre>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}
    </section>
  );
}
