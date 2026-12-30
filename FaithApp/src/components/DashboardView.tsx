import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Play,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO, MOTIVATIONAL_QUOTES } from '../data/initialState';
import { requestCheckInPlan } from '../lib/geminiClient';
import type { DailyCheckIn, PlatformKey } from '../types';

function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatReadableDate(): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
}

function buildLocalRealisticPlan(
  mood: DailyCheckIn['mood'],
  timeAvailable: DailyCheckIn['timeAvailable'],
  biggestPriority: string,
  hasUrgentExam: boolean,
): { headline: string; steps: { block: string; action: string }[]; guardrailNote: string } {
  const priorityLabel = biggestPriority.trim() || 'your single most important task';
  const lowEnergy = mood === 'Tired' || mood === 'Stretched Thin';

  if (timeAvailable === '30 min') {
    return {
      headline: lowEnergy ? 'Gentle 30-minute win.' : 'Focused 30-minute sprint.',
      steps: [
        { block: '20 min', action: `Work on: ${priorityLabel}` },
        { block: '10 min', action: 'Quick German speaking check-in or wrap-up notes' },
      ],
      guardrailNote: hasUrgentExam
        ? 'Exams are close — keep studies and sleep first.'
        : 'Thirty honest minutes is enough to move forward today.',
    };
  }

  return {
    headline: lowEnergy ? 'Calm, paced plan for today.' : 'Clear plan — start with what matters most.',
    steps: [
      { block: '35 min', action: `Focus on: ${priorityLabel}` },
      { block: '15 min', action: hasUrgentExam ? 'Revision / past questions' : 'Move one video idea or script forward' },
      { block: '10 min', action: 'German speaking or Duolingo check-in' },
    ],
    guardrailNote: hasUrgentExam
      ? 'Academic exam window is coming up — keep studies first.'
      : 'Stop when your work block ends — rest matters too.',
  };
}

export const DashboardView: React.FC = () => {
  const {
    state,
    metrics,
    setActiveSection,
    openFocusMode,
    setProcrastinationOpen,
    recordDailyCheckIn,
    toggleTaskComplete,
    addTask,
    completeWeeklyReview,
    restartStreakGently,
    buildCompanionContext,
  } = useWorkspace();

  const today = getTodayISO();
  const todayCheckIn = state.checkIns.find((c) => c.date === today) ?? null;

  const [newPriorityTitle, setNewPriorityTitle] = useState('');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [showAchievements, setShowAchievements] = useState(false);

  // Check-in inputs
  const [mood, setMood] = useState<DailyCheckIn['mood']>(todayCheckIn?.mood ?? 'Steady');
  const [timeAvailable, setTimeAvailable] = useState<DailyCheckIn['timeAvailable']>(
    todayCheckIn?.timeAvailable ?? '1 hour',
  );
  const [biggestPriority, setBiggestPriority] = useState(todayCheckIn?.biggestPriority ?? '');
  const [planLoading, setPlanLoading] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const dailyQuote = MOTIVATIONAL_QUOTES[new Date().getDate() % MOTIVATIONAL_QUOTES.length];
  const urgentExam = Boolean(metrics.nearestExam && metrics.nearestExam.daysUntil <= 21);

  const topPriorities = useMemo(() => {
    const flagged = state.tasks.filter((t) => t.isTopPriority && !t.completed);
    const completedToday = state.tasks.filter(
      (t) => t.isTopPriority && t.completed && t.completedAt?.startsWith(today),
    );
    const combined = [...flagged, ...completedToday].slice(0, 3);
    if (combined.length > 0) return combined;
    return state.tasks.filter((t) => !t.completed).slice(0, 3);
  }, [state.tasks, today]);

  const nextVideo = useMemo(
    () =>
      [...state.calendarVideos]
        .filter((v) => v.stage !== 'PUBLISHED')
        .sort((a, b) => a.publishDate.localeCompare(b.publishDate))[0] ?? null,
    [state.calendarVideos],
  );

  const handleQuickAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPriorityTitle.trim();
    if (!trimmed) return;
    addTask({
      title: trimmed,
      description: '',
      dueDate: today,
      priority: 'High',
      category: urgentExam ? 'Academics' : 'Content',
      recurrence: 'None',
      completed: false,
      subtasks: [],
      isTopPriority: true,
    });
    setNewPriorityTitle('');
  };

  const handleSaveCheckIn = async (useAI: boolean) => {
    setPlanError(null);
    const fallback = buildLocalRealisticPlan(mood, timeAvailable, biggestPriority, urgentExam);

    if (!useAI) {
      recordDailyCheckIn({
        date: today,
        mood,
        timeAvailable,
        biggestPriority: biggestPriority.trim() || 'Steady progress today',
        planHeadline: fallback.headline,
        planSteps: fallback.steps,
        guardrailNote: fallback.guardrailNote,
      });
      setCheckInOpen(false);
      return;
    }

    setPlanLoading(true);
    try {
      const aiPlan = await requestCheckInPlan({
        mood,
        timeAvailable,
        topPriority: biggestPriority.trim() || 'Make meaningful progress without burnout',
        context: buildCompanionContext(),
      });
      recordDailyCheckIn({
        date: today,
        mood,
        timeAvailable,
        biggestPriority: biggestPriority.trim() || 'Steady progress today',
        planHeadline: aiPlan.headline || fallback.headline,
        planSteps: Array.isArray(aiPlan.steps) && aiPlan.steps.length > 0 ? aiPlan.steps : fallback.steps,
        guardrailNote: aiPlan.guardrailNote || fallback.guardrailNote,
      });
      setCheckInOpen(false);
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Saved your quick local plan instead.');
      recordDailyCheckIn({
        date: today,
        mood,
        timeAvailable,
        biggestPriority: biggestPriority.trim() || 'Steady progress today',
        planHeadline: fallback.headline,
        planSteps: fallback.steps,
        guardrailNote: fallback.guardrailNote,
      });
      setCheckInOpen(false);
    } finally {
      setPlanLoading(false);
    }
  };

  const unlockedCount = Object.keys(state.gamification.unlockedAchievements).length;
  const platforms: { key: PlatformKey; label: string }[] = [
    { key: 'tiktok', label: 'TikTok' },
    { key: 'instagram', label: 'Instagram' },
    { key: 'linkedin', label: 'LinkedIn' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* 1. Calm Personal Greeting & ONE Primary Action */}
      <section className="space-y-5">
        <div>
          <p className="text-xs text-zinc-500">
            {formatReadableDate()} · {state.profile.tagline}
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-zinc-900 mt-1">
            {getTimeGreeting()}, Faith.
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 mt-2 leading-relaxed">
            {dailyQuote}
          </p>
        </div>

        {/* Single Focal Action + Procrastination Rescue */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            onClick={() => openFocusMode()}
            className="inline-flex items-center gap-2.5 rounded-xl bg-[#6D28D9] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>LET&apos;S GET TO WORK</span>
          </button>

          <button
            type="button"
            onClick={() => setProcrastinationOpen(true)}
            className="text-sm font-medium text-zinc-600 hover:text-[#5B21B6] transition-colors whitespace-nowrap cursor-pointer"
          >
            I&apos;m procrastinating
          </button>
        </div>

        {/* Quiet Academic or Streak Note (only when relevant) */}
        {urgentExam && metrics.nearestExam && (
          <p className="text-xs text-amber-900 bg-amber-50/80 border border-amber-200/80 rounded-xl px-4 py-2.5">
            <strong>{metrics.nearestExam.period.title}</strong>{' '}
            {metrics.nearestExam.isActive
              ? 'is happening now.'
              : `starts in ${metrics.nearestExam.daysUntil} days.`}{' '}
            Academics, faith, and rest come first.
          </p>
        )}

        {metrics.streakNeedsGentleRestart && (
          <div className="flex items-center justify-between gap-3 text-xs text-[#4C1D95] bg-[#F5F3FF] rounded-xl px-4 py-2.5">
            <span>Missed a day? No shame — ready to restart cleanly today?</span>
            <button
              type="button"
              onClick={restartStreakGently}
              className="font-semibold hover:underline whitespace-nowrap cursor-pointer"
            >
              Restart
            </button>
          </div>
        )}
      </section>

      {/* 2. Today's 3 Priorities — The Heart of Getting Work Done */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-zinc-900">Today&apos;s Top 3</h2>
          <button
            type="button"
            onClick={() => setActiveSection('todo')}
            className="text-xs font-medium text-zinc-500 hover:text-[#6D28D9] cursor-pointer"
          >
            All tasks
          </button>
        </div>

        <div className="divide-y divide-zinc-100">
          {topPriorities.length === 0 ? (
            <p className="py-5 text-sm text-zinc-500">
              Write one small priority below to start your day.
            </p>
          ) : (
            topPriorities.map((task) => (
              <div key={task.id} className="py-3.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => toggleTaskComplete(task.id)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer group"
                >
                  {task.completed ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-zinc-300 group-hover:text-[#6D28D9] shrink-0 mt-0.5 transition-colors" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-sm sm:text-[15px] font-medium ${
                        task.completed ? 'line-through text-zinc-400' : 'text-zinc-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="text-xs text-zinc-400 mt-0.5">{task.category}</p>
                  </div>
                </button>
                {!task.completed && (
                  <button
                    type="button"
                    onClick={() => openFocusMode(task.id)}
                    className="text-xs font-medium text-[#6D28D9] hover:bg-[#F5F3FF] px-2.5 py-1.5 rounded-lg shrink-0 transition-colors cursor-pointer"
                  >
                    Start
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={handleQuickAddPriority} className="pt-2 flex gap-2">
          <input
            type="text"
            value={newPriorityTitle}
            onChange={(e) => setNewPriorityTitle(e.target.value)}
            placeholder="Add a priority and press Enter..."
            className="flex-1 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#6D28D9] focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 transition-colors shrink-0 cursor-pointer"
          >
            Add
          </button>
        </form>
      </section>

      {/* 3. Simple Quick Links Row (4 quiet text actions) */}
      <section className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-sm">
        <button
          type="button"
          onClick={() => setActiveSection('ideas')}
          className="text-zinc-600 hover:text-[#6D28D9] font-medium transition-colors cursor-pointer"
        >
          + Capture an idea
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('writing')}
          className="text-zinc-600 hover:text-[#6D28D9] font-medium transition-colors cursor-pointer"
        >
          Write a script
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('calendar')}
          className="text-zinc-600 hover:text-[#6D28D9] font-medium transition-colors cursor-pointer"
        >
          Plan content
        </button>
        <button
          type="button"
          onClick={() => setActiveSection('german')}
          className="text-zinc-600 hover:text-[#6D28D9] font-medium transition-colors cursor-pointer"
        >
          Practise German
        </button>
      </section>

      {/* 4. Collapsible Daily Check-In (Clean when closed, helpful when opened) */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setCheckInOpen((o) => !o)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#FAFAFC] transition-colors cursor-pointer"
        >
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              {todayCheckIn ? `Today's Plan: ${todayCheckIn.planHeadline}` : 'Daily Check-In'}
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {todayCheckIn
                ? `Feeling ${todayCheckIn.mood} · ${todayCheckIn.timeAvailable} available`
                : 'Tell me how you feel and how much time you have — I will keep today realistic.'}
            </p>
          </div>
          {checkInOpen ? (
            <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
          )}
        </button>

        {todayCheckIn && !checkInOpen && (
          <div className="px-6 pb-5 pt-1 border-t border-zinc-100 space-y-2">
            {todayCheckIn.planSteps.map((step, idx) => (
              <div key={idx} className="flex items-baseline gap-3 text-sm">
                <span className="font-mono text-xs text-[#6D28D9] w-14 shrink-0 tabular-nums">
                  {step.block}
                </span>
                <span className="text-zinc-700">{step.action}</span>
              </div>
            ))}
          </div>
        )}

        {checkInOpen && (
          <div className="px-6 pb-6 pt-4 border-t border-zinc-100 space-y-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-2">
                How are you feeling today?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['Energized', 'Steady', 'Tired', 'Stretched Thin'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setMood(option)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      mood === option
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-[#F5F3FF]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 mb-2">
                How much time do you have?
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['30 min', '1 hour', '2 hours', '3+ hours'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setTimeAvailable(option)}
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      timeAvailable === option
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-[#F5F3FF]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="simple-checkin-priority" className="block text-xs font-medium text-zinc-600 mb-1.5">
                Biggest priority today
              </label>
              <input
                id="simple-checkin-priority"
                type="text"
                value={biggestPriority}
                onChange={(e) => setBiggestPriority(e.target.value)}
                placeholder="One clear thing that would make today a win..."
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            {planError && <p className="text-xs text-amber-700">{planError}</p>}

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={planLoading}
                onClick={() => void handleSaveCheckIn(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{planLoading ? 'Planning...' : 'Plan with Gemini'}</span>
              </button>
              <button
                type="button"
                disabled={planLoading}
                onClick={() => void handleSaveCheckIn(false)}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
              >
                Save Simple Plan
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 5. Quiet Collapsible 2027 Snapshot (Out of the way until Faith wants to check it) */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden">
        <button
          type="button"
          onClick={() => setGoalsOpen((o) => !o)}
          className="w-full px-6 py-4 flex items-center justify-between text-left hover:bg-[#FAFAFC] transition-colors cursor-pointer"
        >
          <div className="text-xs sm:text-sm text-zinc-600 tabular-nums">
            <span className="font-semibold text-zinc-900">2027 Progress</span>
            <span className="mx-2 text-zinc-300">·</span>
            <span>{metrics.publishedVideos2027}/{state.profile.videoGoalMin}+ videos</span>
            <span className="mx-2 text-zinc-300">·</span>
            <span>{metrics.publishedThisWeek}/{state.profile.weeklyVideoTarget} this week</span>
            <span className="mx-2 text-zinc-300">·</span>
            <span>{state.gamification.currentStreak}d streak</span>
          </div>
          {goalsOpen ? (
            <ChevronUp className="w-4 h-4 text-zinc-400 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-zinc-400 shrink-0" />
          )}
        </button>

        {goalsOpen && (
          <div className="px-6 pb-6 pt-4 border-t border-zinc-100 space-y-6">
            {/* Followers */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {platforms.map(({ key, label }) => {
                const stats = state.profile.followerTargets[key];
                const pct = Math.min(100, Math.round((stats.current / Math.max(1, stats.target)) * 100));
                return (
                  <div key={key} className="space-y-1.5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-zinc-800">{label}</span>
                      <span className="font-mono tabular-nums text-zinc-600">
                        {stats.current.toLocaleString()} / {stats.target.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-zinc-100 overflow-hidden">
                      <div className="h-full rounded-full bg-[#6D28D9]" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Next Video, German, Academics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-zinc-100 text-xs">
              <div>
                <p className="text-zinc-400">Next Video</p>
                <p className="font-medium text-zinc-900 mt-1">
                  {nextVideo ? nextVideo.title : 'Nothing scheduled yet'}
                </p>
                {nextVideo && <p className="text-zinc-500 font-mono mt-0.5">{nextVideo.publishDate}</p>}
              </div>
              <div>
                <p className="text-zinc-400">German</p>
                <p className="font-medium text-zinc-900 mt-1 tabular-nums">
                  {metrics.germanSpeakingMinutes}m speaking · {metrics.germanListeningMinutes}m listening
                </p>
                <p className="text-zinc-500 mt-0.5 tabular-nums">
                  {metrics.germanCompletedMilestones}/{metrics.germanTotalMilestones} roadmap milestones
                </p>
              </div>
              <div>
                <p className="text-zinc-400">Next Academic Period</p>
                <p className="font-medium text-zinc-900 mt-1">
                  {metrics.nearestExam ? metrics.nearestExam.period.title : 'None set'}
                </p>
                {metrics.nearestExam && (
                  <p className="text-zinc-500 font-mono mt-0.5">{metrics.nearestExam.period.startDate}</p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-zinc-100 text-xs">
              <span className="text-zinc-500 tabular-nums">
                Level {metrics.level} ({state.gamification.xp} XP) · {unlockedCount}/{ACHIEVEMENTS.length} achievements
              </span>
              <button
                type="button"
                onClick={() => setShowAchievements(true)}
                className="font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                View achievements &amp; weekly review
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Achievements & Weekly Review Modal */}
      {showAchievements && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <div>
                <h2 className="text-lg font-bold text-zinc-900">Milestones &amp; Weekly Review</h2>
                <p className="text-xs text-zinc-500 tabular-nums">
                  Level {metrics.level} · {state.gamification.xp} XP · Longest streak {state.gamification.longestStreak} days
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAchievements(false)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F5F3FF] p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#4C1D95]">Weekly Review (+40 XP)</p>
                <p className="text-xs text-zinc-600 mt-0.5">
                  Reflect honestly and set up next week&apos;s pace.
                </p>
              </div>
              <button
                type="button"
                onClick={completeWeeklyReview}
                className="px-3.5 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#5B21B6] whitespace-nowrap cursor-pointer"
              >
                Complete
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {ACHIEVEMENTS.map((ach) => {
                const unlockedDate = state.gamification.unlockedAchievements[ach.id];
                return (
                  <div
                    key={ach.id}
                    className={`rounded-xl border p-3.5 flex items-start gap-3 ${
                      unlockedDate ? 'border-[#C4B5FD] bg-[#F5F3FF]/50' : 'border-zinc-200/70 opacity-70'
                    }`}
                  >
                    {unlockedDate ? (
                      <Award className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    ) : (
                      <Target className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="text-sm font-semibold text-zinc-900">{ach.title}</p>
                      <p className="text-xs text-zinc-600 mt-0.5">{ach.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
