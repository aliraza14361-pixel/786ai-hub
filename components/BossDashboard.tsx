"use client";

import React, { useState } from "react";

interface WorkerResult {
  role: string;
  title: string;
  output: string;
}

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
  const [task, setTask] = useState("");
  const [niche, setNiche] = useState("Global Digital Service");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [workers, setWorkers] = useState<WorkerResult[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  async function handleRunTeam(e: React.FormEvent) {
    e.preventDefault();
    if (!task.trim()) return;

    setLoading(true);
    setError(null);
    setWorkers([]);

    try {
      const res = await fetch("/api/ai-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, niche }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Something went wrong.");
      }
      setWorkers(data.workers || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run 786AI Team.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy(text: string, index: number) {
    await navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  }

  return (
    <section className="mx-auto max-w-4xl space-y-6 rounded-2xl border border-slate-800 bg-slate-950 p-6 text-slate-100 shadow-xl">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            786AI Boss Dashboard
          </h2>
          <p className="text-sm text-slate-400">
            Apne 3 AI Workers (Researcher, Creator, QA) ko ek click mein task assign karein.
          </p>
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
          Free Gemini API Mode ($0)
        </span>
      </header>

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
        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Target Market / Niche
          </label>
          <input
            type="text"
            value={niche}
            onChange={(e) => setNiche(e.target.value)}
            placeholder="e.g., Pakistani Real Estate, US E-commerce, Fiverr"
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
            Boss Order (Workers Ko Kya Kaam Dena Hai?)
          </label>
          <textarea
            rows={3}
            value={task}
            onChange={(e) => setTask(e.target.value)}
            placeholder="Describe the exact deliverable you want your 786AI workers to produce..."
            className="w-full rounded-xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !task.trim()}
          className="w-full rounded-xl bg-sky-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "786AI Workers Kaam Kar Rahe Hain..." : "Assign Task to 786AI Team"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-300">
          {error}
        </div>
      )}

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
                  onClick={() => handleCopy(worker.output, index)}
                  className="rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs text-slate-300 hover:bg-slate-700"
                >
                  {copiedIndex === index ? "Copied!" : "Copy"}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-slate-200">
                {worker.output}
              </pre>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
