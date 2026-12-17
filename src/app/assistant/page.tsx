"use client";

import React, { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  CheckCircle2,
  FilePlus2,
  KeyRound,
  ListPlus,
  Send,
  Sparkles,
} from "lucide-react";
import { useAppData } from "@/components/providers/AppDataProvider";
import { Badge, Button, PageHeader, Surface } from "@/components/ui/primitives";
import { computeDashboardAndAnalytics } from "@/lib/analytics/metrics";
import { cn } from "@/lib/cn";
import { DEFAULT_SUBJECT } from "@/lib/storage/defaults";
import type { TaskPriority } from "@/lib/types";

type AssistantAction = "chat" | "plan_goal" | "quiz" | "summarize";

interface PlannedTaskDraft {
  title: string;
  description: string;
  subject: string;
  priority: TaskPriority;
  estimatedMinutes: number;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

const QUICK_PROMPTS = [
  "Analyze my study patterns and suggest a realistic daily goal",
  "What should I study next based on my open tasks?",
  "Help me organize a calm study schedule for today",
  "Explain spaced repetition vs. active recall clearly",
];

export default function AssistantPage() {
  const { workspace, createTask, createNote } = useAppData();

  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [action, setAction] = useState<AssistantAction>("chat");
  const [prompt, setPrompt] = useState("");
  const [material, setMaterial] = useState("");
  const [shareContext, setShareContext] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markdownResponse, setMarkdownResponse] = useState<string | null>(null);
  const [planResult, setPlanResult] = useState<{
    summary: string;
    tasks: PlannedTaskDraft[];
  } | null>(null);
  const [quizResult, setQuizResult] = useState<{
    topic: string;
    questions: QuizQuestion[];
  } | null>(null);
  const [quizSelections, setQuizSelections] = useState<Record<number, number>>({});
  const [importedNotice, setImportedNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d: { geminiConfigured?: boolean }) =>
        setGeminiConfigured(Boolean(d.geminiConfigured))
      )
      .catch(() => setGeminiConfigured(false));
  }, []);

  const stats = useMemo(
    () =>
      computeDashboardAndAnalytics(
        workspace.sessions,
        workspace.tasks,
        workspace.dailyGoals,
        workspace.settings,
        "7d"
      ),
    [workspace.sessions, workspace.tasks, workspace.dailyGoals, workspace.settings]
  );

  const runAssistant = async (overridePrompt?: string) => {
    const activePrompt = (overridePrompt ?? prompt).trim();
    if (!activePrompt && !material.trim()) return;

    setLoading(true);
    setError(null);
    setImportedNotice(null);
    setMarkdownResponse(null);
    setPlanResult(null);
    setQuizResult(null);
    setQuizSelections({});

    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          prompt: activePrompt,
          material: material.trim() || undefined,
          context: shareContext
            ? {
                dailyGoalMinutes: stats.todayGoalMinutes,
                todayMinutes: stats.todayMinutes,
                weeklyMinutes: stats.weeklyMinutes,
                currentStreak: stats.streaks.currentStreak,
                averageSessionMinutes: stats.averageSessionMinutes,
                openTasks: workspace.tasks
                  .filter((t) => t.status !== "completed")
                  .map((t) => ({
                    title: t.title,
                    subject: t.subject,
                    priority: t.priority,
                    estimatedMinutes: t.estimatedMinutes,
                    deadline: t.deadline,
                  })),
              }
            : undefined,
        }),
      });

      const data = (await res.json()) as {
        configured?: boolean;
        error?: string;
        text?: string;
        data?: unknown;
      };

      if (data.configured === false) {
        setGeminiConfigured(false);
        return;
      }

      if (!res.ok || data.error) {
        setError(data.error || "Assistant request failed.");
        return;
      }

      if (action === "plan_goal" && data.data && typeof data.data === "object") {
        const parsed = data.data as { summary?: string; tasks?: PlannedTaskDraft[] };
        if (Array.isArray(parsed.tasks)) {
          setPlanResult({
            summary: parsed.summary || "",
            tasks: parsed.tasks,
          });
          return;
        }
      }

      if (action === "quiz" && data.data && typeof data.data === "object") {
        const parsed = data.data as { topic?: string; questions?: QuizQuestion[] };
        if (Array.isArray(parsed.questions)) {
          setQuizResult({
            topic: parsed.topic || "Practice Quiz",
            questions: parsed.questions,
          });
          return;
        }
      }

      if (data.text) {
        setMarkdownResponse(data.text);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error contacting assistant.");
    } finally {
      setLoading(false);
    }
  };

  const handleImportTasks = () => {
    if (!planResult) return;
    planResult.tasks.forEach((t) => {
      createTask({
        title: t.title,
        description: t.description,
        subject: t.subject || DEFAULT_SUBJECT,
        priority: t.priority || "medium",
        estimatedMinutes: t.estimatedMinutes || 25,
      });
    });
    setImportedNotice(`Added ${planResult.tasks.length} tasks to your workspace.`);
  };

  const handleSaveSummaryToNotes = () => {
    if (!markdownResponse) return;
    createNote({
      title: prompt.trim() ? `Study Summary: ${prompt.slice(0, 48)}` : "AI Study Summary",
      content: markdownResponse,
      tags: ["ai-summary"],
    });
    setImportedNotice("Saved summary to Notes.");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Study Assistant"
        subtitle="Server-side Gemini coaching integrated with your real tasks and focus metrics."
      />

      {geminiConfigured === false ? (
        <Surface className="p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-400">
            <KeyRound className="h-5 w-5" />
            <h2 className="text-sm font-semibold">Gemini API Key Required</h2>
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">
            The AI Study Assistant runs exclusively through a secure server-side API route (<code className="font-mono">/api/ai/assistant</code>) so API keys are never exposed in client code.
          </p>
          <div className="rounded-xl bg-elevated p-4 text-xs text-text-secondary space-y-1.5">
            <p className="font-medium text-text-primary">Setup instructions:</p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>Obtain a Gemini API key from Google AI Studio.</li>
              <li>Add <code className="font-mono">GEMINI_API_KEY=your_key_here</code> to <code className="font-mono">.env.local</code>.</li>
              <li>Restart the Next.js server and refresh this page.</li>
            </ol>
          </div>
        </Surface>
      ) : (
        <>
          {/* Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex max-w-full overflow-x-auto no-scrollbar rounded-full border border-border-subtle bg-surface p-1">
              {(
                [
                  { id: "chat", label: "Study Coach" },
                  { id: "plan_goal", label: "Goal → Tasks" },
                  { id: "quiz", label: "Practice Quiz" },
                  { id: "summarize", label: "Summarize Material" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setAction(tab.id)}
                  className={cn(
                    "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition cursor-pointer",
                    action === tab.id
                      ? "bg-elevated text-text-primary shadow-sm"
                      : "text-text-secondary hover:text-text-primary"
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 text-xs text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={shareContext}
                onChange={(e) => setShareContext(e.target.checked)}
                className="rounded"
              />
              Share my tasks & study stats
            </label>
          </div>

          {/* Prompt Composer */}
          <Surface className="p-5 space-y-4">
            {action === "chat" ? (
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => {
                      setPrompt(qp);
                      void runAssistant(qp);
                    }}
                    className="rounded-full border border-border-subtle bg-elevated/70 px-3.5 py-1.5 text-xs text-text-secondary hover:text-text-primary cursor-pointer text-left"
                  >
                    {qp}
                  </button>
                ))}
              </div>
            ) : null}

            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder={
                action === "plan_goal"
                  ? "Describe a large goal (e.g., Prepare for Calculus II Midterm in 5 days)..."
                  : action === "quiz"
                  ? "Topic or question focus (e.g., Operating Systems Deadlocks)..."
                  : action === "summarize"
                  ? "Optional focus prompt (e.g., Focus on key formulas and definitions)..."
                  : "Ask a concept question, request a study plan, or analyze your study habits..."
              }
              className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
            />

            {(action === "quiz" || action === "summarize") && (
              <textarea
                value={material}
                onChange={(e) => setMaterial(e.target.value)}
                rows={5}
                placeholder="Paste lecture notes, textbook excerpts, or study material here..."
                className="w-full rounded-2xl border border-border-subtle bg-elevated px-4 py-3 text-xs font-mono text-text-primary placeholder:text-text-tertiary focus:border-border-strong focus:outline-none"
              />
            )}

            <div className="flex items-center justify-between">
              <span className="text-[11px] text-text-tertiary">
                {shareContext
                  ? `Context: ${workspace.tasks.filter((t) => t.status !== "completed").length} open tasks · ${stats.todayMinutes}m focused today`
                  : "Workspace context disabled"}
              </span>
              <Button onClick={() => void runAssistant()} disabled={loading}>
                <Send className="h-3.5 w-3.5" />
                {loading ? "Thinking..." : "Run Assistant"}
              </Button>
            </div>
          </Surface>

          {error ? (
            <Surface className="border-rose-500/30 bg-rose-500/10 p-4 text-xs text-rose-400">
              {error}
            </Surface>
          ) : null}

          {importedNotice ? (
            <Surface className="border-emerald-500/30 bg-emerald-500/10 p-4 text-xs text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              {importedNotice}
            </Surface>
          ) : null}

          {/* Markdown Result (Chat / Summarize) */}
          {markdownResponse ? (
            <Surface className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
                  <Sparkles className="h-3.5 w-3.5" />
                  Assistant Response
                </div>
                <Button size="sm" variant="secondary" onClick={handleSaveSummaryToNotes}>
                  <FilePlus2 className="h-3.5 w-3.5" />
                  Save to Notes
                </Button>
              </div>
              <div className="text-sm leading-relaxed text-text-primary [&_h1]:text-lg [&_h1]:font-semibold [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_code]:rounded [&_code]:bg-elevated [&_code]:px-1 [&_code]:font-mono [&_code]:text-xs">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdownResponse}</ReactMarkdown>
              </div>
            </Surface>
          ) : null}

          {/* Structured Goal -> Tasks Result */}
          {planResult ? (
            <Surface className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Suggested Task Breakdown</h3>
                  <p className="text-xs text-text-secondary">{planResult.summary}</p>
                </div>
                <Button size="sm" onClick={handleImportTasks}>
                  <ListPlus className="h-3.5 w-3.5" />
                  Add All to Tasks
                </Button>
              </div>
              <ul className="space-y-2.5">
                {planResult.tasks.map((t, i) => (
                  <li
                    key={i}
                    className="rounded-xl border border-border-subtle bg-elevated/60 p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-text-primary">{t.title}</p>
                      <div className="flex items-center gap-1.5">
                        <Badge>{t.subject}</Badge>
                        <Badge>{t.estimatedMinutes}m</Badge>
                      </div>
                    </div>
                    {t.description ? (
                      <p className="mt-1 text-xs text-text-secondary">{t.description}</p>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Surface>
          ) : null}

          {/* Interactive Quiz Result */}
          {quizResult ? (
            <Surface className="p-6 space-y-5">
              <h3 className="text-sm font-semibold">Practice Quiz: {quizResult.topic}</h3>
              <div className="space-y-5">
                {quizResult.questions.map((q, qIdx) => {
                  const chosen = quizSelections[qIdx];
                  const answered = chosen !== undefined;
                  return (
                    <div
                      key={qIdx}
                      className="rounded-xl border border-border-subtle bg-elevated/40 p-4 space-y-3"
                    >
                      <p className="text-sm font-medium text-text-primary">
                        {qIdx + 1}. {q.question}
                      </p>
                      <div className="grid gap-2">
                        {q.options.map((opt, oIdx) => {
                          const isCorrect = oIdx === q.correctIndex;
                          const isChosen = chosen === oIdx;
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() =>
                                setQuizSelections((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={cn(
                                "rounded-xl border px-3.5 py-2 text-left text-xs transition cursor-pointer",
                                !answered &&
                                  "border-border-subtle bg-surface hover:bg-elevated",
                                answered &&
                                  isCorrect &&
                                  "border-emerald-500/40 bg-emerald-500/12 text-emerald-300",
                                answered &&
                                  isChosen &&
                                  !isCorrect &&
                                  "border-rose-500/40 bg-rose-500/12 text-rose-300",
                                answered &&
                                  !isChosen &&
                                  !isCorrect &&
                                  "border-border-subtle opacity-60"
                              )}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {answered ? (
                        <p className="text-xs text-text-secondary">{q.explanation}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </Surface>
          ) : null}
        </>
      )}
    </div>
  );
}
