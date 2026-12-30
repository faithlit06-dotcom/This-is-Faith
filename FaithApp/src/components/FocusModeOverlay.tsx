import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO } from '../data/initialState';
import {
  requestProcrastinationCoach,
  type ProcrastinationCoachResponse,
} from '../lib/geminiClient';

export const FocusModeOverlay: React.FC = () => {
  const {
    state,
    focusTaskId,
    closeFocusMode,
    openFocusMode,
    toggleTaskComplete,
    updateTask,
    logFocusSession,
  } = useWorkspace();

  const [durationMinutes, setDurationMinutes] = useState(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [completedSession, setCompletedSession] = useState(false);

  const selectedTask = state.tasks.find((t) => t.id === focusTaskId) ?? null;

  useEffect(() => {
    if (!focusTaskId) return;
    setRunning(false);
    setCompletedSession(false);
    setSecondsLeft(durationMinutes * 60);
  }, [focusTaskId, durationMinutes]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          setCompletedSession(true);
          logFocusSession(
            durationMinutes,
            selectedTask?.id,
            selectedTask?.title || 'Focused Work Session',
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, durationMinutes, selectedTask, logFocusSession]);

  if (!focusTaskId) return null;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progress = Math.round(((durationMinutes * 60 - secondsLeft) / (durationMinutes * 60)) * 100);

  const openTasks = state.tasks.filter((t) => !t.completed);

  const handleFinishEarly = () => {
    const elapsedMins = Math.max(1, Math.round((durationMinutes * 60 - secondsLeft) / 60));
    setRunning(false);
    setCompletedSession(true);
    logFocusSession(
      elapsedMins,
      selectedTask?.id,
      selectedTask?.title || 'Focused Work Session',
    );
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#FAFAFC] flex flex-col">
      {/* Minimal Distraction-Free Top Bar */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-zinc-200/80 bg-white">
        <div className="flex items-center gap-3">
          <span className="font-display font-bold text-base text-[#5B21B6]">Focus Mode</span>
          <span className="text-xs text-zinc-400">·</span>
          <span className="text-xs text-zinc-500">One task. Zero noise.</span>
        </div>
        <button
          type="button"
          onClick={closeFocusMode}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          <span>Exit Focus</span>
        </button>
      </header>

      <main className="flex-1 flex items-center justify-center p-6 overflow-y-auto">
        <div className="w-full max-w-xl rounded-2xl border border-zinc-200/80 bg-white p-8 text-center space-y-6">
          {/* Task Picker */}
          <div className="space-y-2">
            <label htmlFor="focus-task-select" className="text-xs text-zinc-500">
              Currently working on
            </label>
            <select
              id="focus-task-select"
              value={selectedTask?.id ?? '__free_focus__'}
              onChange={(e) => openFocusMode(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-[#FAFAFC] px-4 py-2.5 text-sm font-medium text-zinc-900 focus:border-[#6D28D9] focus:outline-none text-center"
            >
              {openTasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title} ({t.category})
                </option>
              ))}
              <option value="__free_focus__">Open Focus Session (No linked task)</option>
            </select>
          </div>

          {completedSession ? (
            <div className="py-6 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-2xl font-bold font-display text-zinc-900">
                Session Complete!
              </h2>
              <p className="text-sm text-zinc-600">
                You showed up and stayed with it. That is how 2027 gets built.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                {selectedTask && !selectedTask.completed && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleTaskComplete(selectedTask.id);
                      closeFocusMode();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    Mark Task Complete &amp; Exit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setCompletedSession(false);
                    setSecondsLeft(durationMinutes * 60);
                  }}
                  className="px-5 py-2.5 rounded-xl bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#5B21B6] cursor-pointer"
                >
                  Start Another Session
                </button>
                <button
                  type="button"
                  onClick={closeFocusMode}
                  className="px-4 py-2.5 rounded-xl border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Return to Workspace
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Timer Readout */}
              <div className="py-4">
                <div className="font-mono text-6xl sm:text-7xl font-semibold tracking-tight text-zinc-900 tabular-nums">
                  {mins}:{secs}
                </div>
                <div className="mt-5 h-2 w-full rounded-full bg-zinc-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#6D28D9] transition-all duration-300"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>

              {/* Duration Presets */}
              <div className="flex items-center justify-center gap-2 flex-wrap">
                {[5, 10, 15, 25, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    disabled={running}
                    onClick={() => {
                      setDurationMinutes(m);
                      setSecondsLeft(m * 60);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      durationMinutes === m
                        ? 'bg-[#EDE9FE] text-[#4C1D95]'
                        : 'text-zinc-600 hover:bg-zinc-100'
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setRunning((r) => !r)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-7 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
                >
                  {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                  <span>{running ? 'Pause' : 'Start Timer'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setRunning(false);
                    setSecondsLeft(durationMinutes * 60);
                  }}
                  className="p-3 rounded-xl border border-zinc-200 text-zinc-600 hover:bg-zinc-50 cursor-pointer"
                  aria-label="Reset timer"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                {secondsLeft < durationMinutes * 60 && (
                  <button
                    type="button"
                    onClick={handleFinishEarly}
                    className="px-4 py-3 rounded-xl border border-emerald-200 bg-emerald-50 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                  >
                    Log &amp; Finish
                  </button>
                )}
              </div>

              {/* Linked Task Subtasks */}
              {selectedTask && selectedTask.subtasks.length > 0 && (
                <div className="pt-5 border-t border-zinc-100 text-left space-y-2">
                  <p className="text-xs font-medium text-zinc-500">Steps for this task</p>
                  {selectedTask.subtasks.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() =>
                        updateTask(selectedTask.id, {
                          subtasks: selectedTask.subtasks.map((s) =>
                            s.id === st.id ? { ...s, completed: !s.completed } : s,
                          ),
                        })
                      }
                      className="w-full flex items-center gap-2.5 text-sm text-left py-1 cursor-pointer"
                    >
                      {st.completed ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-300 shrink-0" />
                      )}
                      <span className={st.completed ? 'line-through text-zinc-400' : 'text-zinc-800'}>
                        {st.title}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export const ProcrastinationModal: React.FC = () => {
  const {
    state,
    procrastinationOpen,
    setProcrastinationOpen,
    addTask,
    updateTask,
    openFocusMode,
  } = useWorkspace();

  const [selectedTaskId, setSelectedTaskId] = useState<string>('');
  const [avoidingText, setAvoidingText] = useState('');
  const [whyStuck, setWhyStuck] = useState('');
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<ProcrastinationCoachResponse | null>(null);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);

  if (!procrastinationOpen) return null;

  const openTasks = state.tasks.filter((t) => !t.completed);
  const linkedTask = openTasks.find((t) => t.id === selectedTaskId) ?? null;
  const effectiveTopic = linkedTask ? linkedTask.title : avoidingText.trim();

  const buildLocalBreakdown = (topic: string): ProcrastinationCoachResponse => ({
    honestNote:
      'You are not lazy — the task just feels too big or vague in your head right now. Waiting for motivation only makes it heavier.',
    smallestFirstAction: `Open the document, notebook, or folder for "${topic}" and write just 2 messy lines or bullet points.`,
    steps: [
      `Set up your workspace for "${topic}" (2 minutes)`,
      'Draft the rough, imperfect version without editing yourself',
      'Review what you finished and decide the next small move',
    ],
    suggestedMinutes: 10,
    encouragement: 'Give this just 10 honest minutes. You can stop after that if you truly want to — let’s begin.',
  });

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveTopic) return;
    setLoading(true);
    setFallbackNotice(null);
    try {
      const res = await requestProcrastinationCoach({
        avoiding: effectiveTopic,
        whyStuck: whyStuck.trim() || undefined,
      });
      setPlan(res);
    } catch (err) {
      setFallbackNotice(
        err instanceof Error ? `${err.message} Using your quick reset breakdown below.` : 'Using quick reset breakdown.',
      );
      setPlan(buildLocalBreakdown(effectiveTopic));
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStepsAndFocus = () => {
    if (!plan) return;
    let targetTaskId = linkedTask?.id;
    const newSubtasks = plan.steps.map((step, idx) => ({
      id: `st-anti-${Date.now()}-${idx}`,
      title: step,
      completed: false,
    }));

    if (linkedTask) {
      updateTask(linkedTask.id, {
        subtasks: [...linkedTask.subtasks, ...newSubtasks],
      });
    } else if (effectiveTopic) {
      const created = addTask({
        title: effectiveTopic,
        description: `Smallest first step: ${plan.smallestFirstAction}`,
        dueDate: getTodayISO(),
        priority: 'High',
        category: 'Content',
        recurrence: 'None',
        completed: false,
        subtasks: newSubtasks,
        isTopPriority: true,
      });
      targetTaskId = created.id;
    }

    setProcrastinationOpen(false);
    setPlan(null);
    openFocusMode(targetTaskId);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/45 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-100">
          <div>
            <h2 className="text-xl font-bold text-zinc-900">Honest Reset — Let&apos;s Break the Stall</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              No shame, no lectures. Just the smallest real first move.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setProcrastinationOpen(false);
              setPlan(null);
            }}
            className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!plan ? (
          <form onSubmit={handleAnalyze} className="space-y-4">
            {openTasks.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  1. Pick a task you&apos;re avoiding (or type your own below)
                </label>
                <select
                  value={selectedTaskId}
                  onChange={(e) => setSelectedTaskId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-800 focus:border-[#6D28D9] focus:outline-none"
                >
                  <option value="">Type something else...</option>
                  {openTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {!selectedTaskId && (
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  What are you avoiding right now? *
                </label>
                <input
                  type="text"
                  required={!selectedTaskId}
                  value={avoidingText}
                  onChange={(e) => setAvoidingText(e.target.value)}
                  placeholder="e.g., Recording my Tech Radar video, or revising past questions"
                  className="w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#6D28D9] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                What makes it feel heavy? (optional)
              </label>
              <input
                type="text"
                value={whyStuck}
                onChange={(e) => setWhyStuck(e.target.value)}
                placeholder="e.g., Perfectionism, unsure where to start, low energy..."
                className="w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm text-zinc-900 focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !effectiveTopic}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>{loading ? 'Breaking this down...' : 'Help Me Start Right Now'}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            {fallbackNotice && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                {fallbackNotice}
              </p>
            )}

            <p className="text-sm text-zinc-800 leading-relaxed">{plan.honestNote}</p>

            <div className="rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] p-4">
              <p className="text-xs font-semibold text-[#5B21B6]">Smallest 2-Minute First Action</p>
              <p className="text-sm font-medium text-zinc-900 mt-1">{plan.smallestFirstAction}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-zinc-700 mb-2">Manageable Steps</p>
              <ol className="space-y-1.5 text-sm text-zinc-700 list-decimal list-inside">
                {plan.steps.map((st, idx) => (
                  <li key={idx}>{st}</li>
                ))}
              </ol>
            </div>

            <p className="text-sm font-medium text-zinc-900 pt-1">{plan.encouragement}</p>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleSaveStepsAndFocus}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-3 text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Add Steps &amp; Start {plan.suggestedMinutes || 10}-Min Focus</span>
              </button>
              <button
                type="button"
                onClick={() => setPlan(null)}
                className="px-4 py-3 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Try Another
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
