import React, { useState } from 'react';
import { RefreshCw, Send, Sparkles } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO } from '../data/initialState';
import { requestCompanionReply } from '../lib/geminiClient';

const QUICK_PROMPTS = [
  { label: 'Plan my day', prompt: 'Help me plan my day realistically based on my actual open tasks, energy, and upcoming academic deadlines.' },
  { label: 'Give me a content idea', prompt: 'Look at my content series and existing ideas, and suggest 2 fresh, practical video ideas (keeping January book-inspired direction and my natural voice in mind).' },
  { label: 'Help me stop procrastinating', prompt: 'I am dragging my feet right now. Look at my overdue or unfinished tasks, challenge me honestly without shaming me, and give me the smallest 5-minute action to start.' },
  { label: 'Review my week', prompt: 'Give me an honest weekly review based strictly on my actual saved progress (videos published, tasks completed, German speaking/listening, and streak). Point out any consistency gaps.' },
  { label: 'Practise German with me', prompt: 'Let us do a quick 3-line beginner German warm-up aligned with my current German roadmap, with simple English explanations.' },
  { label: 'Help me finish this draft', prompt: 'Look at my active unfinished drafts in Writing Studio and help me pick one to finish with clear next steps.' },
  { label: 'What should I work on next?', prompt: 'Based on my real tasks, exam dates, and content schedule, tell me the single highest-value thing I should work on next.' },
];

export const AICompanionView: React.FC = () => {
  const {
    state,
    metrics,
    appendCompanionMessages,
    clearCompanionHistory,
    buildCompanionContext,
  } = useWorkspace();

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = getTodayISO();
  const overdueCount = state.tasks.filter((t) => !t.completed && t.dueDate < today).length;
  const openTasksCount = state.tasks.filter((t) => !t.completed).length;
  const unfinishedDraftsCount = state.writingDocs.filter((d) => d.status !== 'Final').length;

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    setError(null);
    setLoading(true);
    const historySnapshot = state.companionHistory.slice(-10).map((m) => ({
      role: m.role,
      text: m.text,
    }));

    appendCompanionMessages([
      {
        id: `cmp-u-${Date.now()}`,
        role: 'user',
        text,
        timestamp: new Date().toISOString(),
      },
    ]);
    if (!textOverride) setInput('');

    try {
      const res = await requestCompanionReply({
        message: text,
        history: historySnapshot,
        context: buildCompanionContext(),
      });
      appendCompanionMessages([
        {
          id: `cmp-a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach Gemini AI Companion right now.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">AI Companion</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Warm, playful, honest, and firm accountability — grounded strictly in your real saved workspace data.
          </p>
        </div>
        {state.companionHistory.length > 0 && (
          <button
            type="button"
            onClick={clearCompanionHistory}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 whitespace-nowrap cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Start Fresh Thread</span>
          </button>
        )}
      </div>

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q.label}
            type="button"
            disabled={loading}
            onClick={() => void sendMessage(q.prompt)}
            className="rounded-xl border border-zinc-200/80 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:border-[#C4B5FD] hover:bg-[#F5F3FF] hover:text-[#5B21B6] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {q.label}
          </button>
        ))}
      </div>

      {/* Main Split: Chat + Live Grounding Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Chat Panel */}
        <div className="lg:col-span-8 rounded-2xl border border-zinc-200/80 bg-white flex flex-col h-[580px]">
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {state.companionHistory.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-3">
                <div className="w-11 h-11 rounded-2xl bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center">
                  <Sparkles className="w-5 h-5" />
                </div>
                <h2 className="text-lg font-bold text-zinc-900">
                  Hey Faith — ready to figure out the next honest move?
                </h2>
                <p className="text-sm text-zinc-500 max-w-md">
                  Pick any quick action above or ask me directly. I look at your real tasks, drafts, exam dates, German progress, and video goals — never invented numbers.
                </p>
              </div>
            ) : (
              state.companionHistory.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl px-4 py-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#6D28D9] text-white ml-8 sm:ml-20'
                      : 'bg-[#FAFAFC] border border-zinc-200/80 text-zinc-800 mr-4 sm:mr-14'
                  }`}
                >
                  {msg.text}
                </div>
              ))
            )}

            {loading && (
              <div className="rounded-2xl bg-[#F5F3FF] px-4 py-3 text-xs font-medium text-[#5B21B6] w-fit">
                Reviewing your workspace and thinking...
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-4 border-t border-zinc-100 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask for a realistic plan, a nudge, a script check, or a weekly review..."
              className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#6D28D9] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Send</span>
            </button>
          </form>
        </div>

        {/* Live Context Sidebar */}
        <aside className="lg:col-span-4 rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-4">
          <div className="pb-3 border-b border-zinc-100">
            <h2 className="text-sm font-semibold text-zinc-900">Live Context Grounding</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Real saved numbers your companion sees right now (My Journey stays private).
            </p>
          </div>

          <dl className="space-y-3 text-xs tabular-nums">
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">2027 Videos Published</dt>
              <dd className="font-mono font-semibold text-zinc-900">
                {metrics.publishedVideos2027} / {state.profile.videoGoalMin}+
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Open Tasks</dt>
              <dd className="font-mono font-semibold text-zinc-900">{openTasksCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Overdue Tasks</dt>
              <dd className={`font-mono font-semibold ${overdueCount > 0 ? 'text-rose-600' : 'text-zinc-900'}`}>
                {overdueCount}
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Active Drafts</dt>
              <dd className="font-mono font-semibold text-zinc-900">{unfinishedDraftsCount}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">German Speaking / Listening</dt>
              <dd className="font-mono font-semibold text-zinc-900">
                {metrics.germanSpeakingMinutes}m / {metrics.germanListeningMinutes}m
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-zinc-500">Current Streak</dt>
              <dd className="font-mono font-semibold text-zinc-900">
                {state.gamification.currentStreak} days
              </dd>
            </div>
            {metrics.nearestExam && (
              <div className="pt-3 border-t border-zinc-100">
                <dt className="text-zinc-500">Next Academic Period</dt>
                <dd className="font-medium text-amber-900 mt-0.5">
                  {metrics.nearestExam.period.title} ({metrics.nearestExam.period.startDate})
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
};
