import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  addDaysISO,
  createInitialWorkspaceState,
  getTodayISO,
} from '../data/initialState';
import type {
  AcademicPeriod,
  CalendarVideo,
  CelebrationEvent,
  CompanionMessage,
  ContentStage,
  DailyCheckIn,
  GermanPracticeLog,
  GermanTutorTurn,
  GermanVocabEntry,
  IdeaItem,
  JourneyEntry,
  MonthlyGrowthReport,
  PlatformKey,
  PlatformMetricEntry,
  ProfileSettings,
  ReminderSetting,
  SectionId,
  TaskItem,
  WorkspaceState,
  WritingDoc,
} from '../types';

const STORAGE_KEY = 'this_is_faith_creator_os_v1';

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  check: (state: WorkspaceState, metrics: DerivedMetrics) => boolean;
}

export interface DerivedMetrics {
  level: number;
  xpInLevel: number;
  xpForNextLevel: number;
  levelTitle: string;
  publishedVideos2027: number;
  publishedThisWeek: number;
  germanListeningMinutes: number;
  germanSpeakingMinutes: number;
  germanCompletedMilestones: number;
  germanTotalMilestones: number;
  nearestExam: { period: AcademicPeriod; daysUntil: number; isActive: boolean } | null;
  streakNeedsGentleRestart: boolean;
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-idea',
    title: 'First Spark',
    description: 'Capture your first original content idea.',
    check: (s) => s.ideas.some((i) => !i.isSample),
  },
  {
    id: 'first-video',
    title: 'First 2027 Video Live',
    description: 'Publish your first original video in 2027.',
    check: (_s, m) => m.publishedVideos2027 >= 1,
  },
  {
    id: 'seven-day-streak',
    title: 'Seven-Day Rhythm',
    description: 'Show up 7 days in a row.',
    check: (s) => s.gamification.longestStreak >= 7,
  },
  {
    id: 'ten-videos',
    title: 'Ten Videos Published',
    description: 'Publish 10 original videos in 2027.',
    check: (_s, m) => m.publishedVideos2027 >= 10,
  },
  {
    id: 'fifty-videos',
    title: 'Halfway to 100',
    description: 'Publish 50 original videos in 2027.',
    check: (_s, m) => m.publishedVideos2027 >= 50,
  },
  {
    id: 'hundred-videos',
    title: 'Century Creator (100+)',
    description: 'Hit your 100 original videos milestone for 2027!',
    check: (_s, m) => m.publishedVideos2027 >= 100,
  },
  {
    id: 'german-milestone',
    title: 'Hallo Deutsch!',
    description: 'Complete at least 3 German roadmap milestones or 3 speaking/listening sessions.',
    check: (s, m) => m.germanCompletedMilestones >= 3 || s.german.practiceLogs.length >= 3,
  },
  {
    id: 'tiktok-5k',
    title: 'TikTok 5,000 Club',
    description: 'Reach 5,000 followers on TikTok.',
    check: (s) => s.profile.followerTargets.tiktok.current >= 5000,
  },
  {
    id: 'instagram-5k',
    title: 'Instagram 5,000 Club',
    description: 'Reach 5,000 followers on Instagram.',
    check: (s) => s.profile.followerTargets.instagram.current >= 5000,
  },
  {
    id: 'linkedin-5k',
    title: 'LinkedIn 5,000 Club',
    description: 'Reach 5,000 followers on LinkedIn.',
    check: (s) => s.profile.followerTargets.linkedin.current >= 5000,
  },
];

const LEVEL_TITLES = [
  'Rising Creator',
  'Consistent Builder',
  'Storyteller in Motion',
  'Visible Technologist',
  'Momentum Architect',
  '2027 Trailblazer',
  'Master of Craft',
];

function getWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((dt.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function daysBetween(isoA: string, isoB: string): number {
  const [ya, ma, da] = isoA.split('-').map(Number);
  const [yb, mb, db] = isoB.split('-').map(Number);
  const a = Date.UTC(ya, ma - 1, da);
  const b = Date.UTC(yb, mb - 1, db);
  return Math.round((b - a) / 86400000);
}

export function computeDerivedMetrics(state: WorkspaceState): DerivedMetrics {
  const xp = state.gamification.xp;
  const level = Math.floor(xp / 150) + 1;
  const xpInLevel = xp % 150;
  const xpForNextLevel = 150;
  const levelTitle = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  const today = getTodayISO();
  const currentWeek = getWeekKey(today);

  const publishedCalendarVideos = state.calendarVideos.filter(
    (v) =>
      !v.isSample &&
      (v.stage === 'PUBLISHED' ||
        Object.values(v.platforms).some((p) => p.status === 'Published')),
  );
  const publishedIdeaOnly = state.ideas.filter(
    (idea) =>
      !idea.isSample &&
      idea.status === 'PUBLISHED' &&
      !publishedCalendarVideos.some((v) => v.linkedIdeaId === idea.id),
  );
  const publishedVideos2027 = publishedCalendarVideos.length + publishedIdeaOnly.length;

  const publishedThisWeek = publishedCalendarVideos.filter(
    (v) => getWeekKey(v.publishDate) === currentWeek,
  ).length;

  const germanListeningMinutes = state.german.practiceLogs
    .filter((l) => l.type === 'Listening')
    .reduce((sum, l) => sum + l.minutes, 0);
  const germanSpeakingMinutes = state.german.practiceLogs
    .filter((l) => l.type === 'Speaking')
    .reduce((sum, l) => sum + l.minutes, 0);

  const germanTotalMilestones = state.german.roadmap.reduce((s, r) => s + r.milestones.length, 0);
  const germanCompletedMilestones = state.german.roadmap.reduce(
    (s, r) => s + r.milestones.filter((m) => m.completed).length,
    0,
  );

  let nearestExam: DerivedMetrics['nearestExam'] = null;
  for (const period of state.academicPeriods) {
    const startDelta = daysBetween(today, period.startDate);
    const endDelta = daysBetween(today, period.endDate);
    if (endDelta < 0) continue;
    const isActive = startDelta <= 0 && endDelta >= 0;
    const daysUntil = isActive ? 0 : startDelta;
    if (!nearestExam || daysUntil < nearestExam.daysUntil) {
      nearestExam = { period, daysUntil, isActive };
    }
  }

  const lastActive = state.gamification.lastActiveDate;
  const streakNeedsGentleRestart = Boolean(
    lastActive && daysBetween(lastActive, today) > 1 && state.gamification.currentStreak > 0,
  );

  return {
    level,
    xpInLevel,
    xpForNextLevel,
    levelTitle,
    publishedVideos2027,
    publishedThisWeek,
    germanListeningMinutes,
    germanSpeakingMinutes,
    germanCompletedMilestones,
    germanTotalMilestones,
    nearestExam,
    streakNeedsGentleRestart,
  };
}

function loadState(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialWorkspaceState();
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const initial = createInitialWorkspaceState();
    return {
      ...initial,
      ...parsed,
      profile: {
        ...initial.profile,
        ...(parsed.profile ?? {}),
        followerTargets: {
          ...initial.profile.followerTargets,
          ...(parsed.profile?.followerTargets ?? {}),
        },
      },
      german: {
        ...initial.german,
        ...(parsed.german ?? {}),
      },
      gamification: {
        ...initial.gamification,
        ...(parsed.gamification ?? {}),
      },
    };
  } catch {
    return createInitialWorkspaceState();
  }
}

interface WorkspaceContextValue {
  state: WorkspaceState;
  metrics: DerivedMetrics;
  activeSection: SectionId;
  setActiveSection: (section: SectionId) => void;
  focusTaskId: string | null;
  openFocusMode: (taskId?: string) => void;
  closeFocusMode: () => void;
  procrastinationOpen: boolean;
  setProcrastinationOpen: (open: boolean) => void;
  selectedWritingDocId: string | null;
  setSelectedWritingDocId: (id: string | null) => void;
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  triggerCelebration: (title: string, subtitle: string, xpDelta?: number) => void;
  // Actions
  awardXpOnce: (key: string, amount: number, reasonTitle: string, reasonSub?: string) => boolean;
  recordDailyCheckIn: (checkIn: DailyCheckIn) => void;
  addIdea: (idea: Omit<IdeaItem, 'id' | 'createdAt'>) => IdeaItem;
  updateIdea: (id: string, patch: Partial<IdeaItem>) => void;
  deleteIdea: (id: string) => void;
  convertIdeaToScript: (ideaId: string) => WritingDoc | null;
  scheduleIdeaToCalendar: (ideaId: string, date?: string) => CalendarVideo | null;
  addWritingDoc: (doc: Omit<WritingDoc, 'id' | 'createdAt' | 'updatedAt'>) => WritingDoc;
  updateWritingDoc: (id: string, patch: Partial<WritingDoc>) => void;
  deleteWritingDoc: (id: string) => void;
  addCalendarVideo: (video: Omit<CalendarVideo, 'id'>) => CalendarVideo;
  updateCalendarVideo: (id: string, patch: Partial<CalendarVideo>) => void;
  deleteCalendarVideo: (id: string) => void;
  addTask: (task: Omit<TaskItem, 'id' | 'createdAt'>) => TaskItem;
  updateTask: (id: string, patch: Partial<TaskItem>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  logFocusSession: (minutes: number, taskId?: string, taskTitle?: string) => void;
  addGrowthEntry: (entry: Omit<PlatformMetricEntry, 'id'>) => void;
  deleteGrowthEntry: (id: string) => void;
  saveMonthlyReport: (monthKey: string, report: Omit<MonthlyGrowthReport, 'monthKey' | 'updatedAt'>) => void;
  toggleDuolingoToday: () => void;
  addGermanVocab: (entry: Omit<GermanVocabEntry, 'id' | 'createdAt'>) => void;
  updateGermanVocab: (id: string, patch: Partial<GermanVocabEntry>) => void;
  deleteGermanVocab: (id: string) => void;
  addGermanPracticeLog: (log: Omit<GermanPracticeLog, 'id'>) => void;
  toggleGermanMilestone: (monthIndex: number, milestoneId: string) => void;
  updateGermanMonthReview: (monthIndex: number, review: string) => void;
  toggleGermanChallenge: (challengeId: string) => void;
  addGermanChallenge: (title: string) => void;
  appendGermanTutorTurns: (turns: GermanTutorTurn[]) => void;
  clearGermanTutorHistory: () => void;
  addJourneyEntry: (entry: Omit<JourneyEntry, 'id' | 'createdAt'>) => void;
  updateJourneyEntry: (id: string, patch: Partial<JourneyEntry>) => void;
  deleteJourneyEntry: (id: string) => void;
  appendCompanionMessages: (msgs: CompanionMessage[]) => void;
  clearCompanionHistory: () => void;
  completeWeeklyReview: () => void;
  restartStreakGently: () => void;
  updateProfile: (patch: Partial<ProfileSettings>) => void;
  setContentSeries: (series: string[]) => void;
  setAcademicPeriods: (periods: AcademicPeriod[]) => void;
  updateReminder: (id: string, patch: Partial<ReminderSetting>) => void;
  clearSampleData: () => void;
  exportWorkspaceJSON: () => string;
  importWorkspaceJSON: (json: string) => { ok: boolean; error?: string };
  resetAllData: () => void;
  buildCompanionContext: () => Record<string, unknown>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<WorkspaceState>(loadState);
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [focusTaskId, setFocusTaskId] = useState<string | null>(null);
  const [procrastinationOpen, setProcrastinationOpen] = useState(false);
  const [selectedWritingDocId, setSelectedWritingDocId] = useState<string | null>(
    () => state.writingDocs[0]?.id ?? null,
  );
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  const metrics = useMemo(() => computeDerivedMetrics(state), [state]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error('Could not save workspace state to localStorage:', e);
    }
  }, [state]);

  // Evaluate newly unlocked achievements automatically
  useEffect(() => {
    const newlyUnlocked: AchievementDefinition[] = [];
    for (const ach of ACHIEVEMENTS) {
      if (!state.gamification.unlockedAchievements[ach.id] && ach.check(state, metrics)) {
        newlyUnlocked.push(ach);
      }
    }
    if (newlyUnlocked.length > 0) {
      const nowIso = new Date().toISOString();
      setState((prev) => {
        const updated = { ...prev.gamification.unlockedAchievements };
        for (const a of newlyUnlocked) {
          updated[a.id] = nowIso;
        }
        return {
          ...prev,
          gamification: {
            ...prev.gamification,
            unlockedAchievements: updated,
          },
        };
      });
      const first = newlyUnlocked[0];
      setCelebration({
        id: uid('ach'),
        title: `Achievement Unlocked: ${first.title}`,
        subtitle: first.description,
      });
    }
  }, [state, metrics]);

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => setCelebration(null), 4200);
    return () => window.clearTimeout(timer);
  }, [celebration]);

  const triggerCelebration = (title: string, subtitle: string, xpDelta?: number) => {
    setCelebration({ id: uid('cel'), title, subtitle, xpDelta });
  };

  const applyActivityAndXp = (
    prev: WorkspaceState,
    xpKey: string,
    amount: number,
  ): { next: WorkspaceState; awarded: boolean } => {
    const today = getTodayISO();
    const g = prev.gamification;
    let currentStreak = g.currentStreak;
    let longestStreak = g.longestStreak;

    if (g.lastActiveDate !== today) {
      if (g.lastActiveDate && daysBetween(g.lastActiveDate, today) === 1) {
        currentStreak = g.currentStreak + 1;
      } else {
        currentStreak = 1;
      }
      longestStreak = Math.max(longestStreak, currentStreak);
    }

    const alreadyAwarded = Boolean(g.awardedXpKeys[xpKey]);
    const nextXp = alreadyAwarded ? g.xp : g.xp + amount;
    const nextKeys = alreadyAwarded ? g.awardedXpKeys : { ...g.awardedXpKeys, [xpKey]: true as const };

    return {
      awarded: !alreadyAwarded,
      next: {
        ...prev,
        gamification: {
          ...g,
          xp: nextXp,
          currentStreak,
          longestStreak,
          lastActiveDate: today,
          awardedXpKeys: nextKeys,
        },
      },
    };
  };

  const awardXpOnce = (key: string, amount: number, reasonTitle: string, reasonSub = ''): boolean => {
    let wasAwarded = false;
    setState((prev) => {
      const { next, awarded } = applyActivityAndXp(prev, key, amount);
      wasAwarded = awarded;
      return next;
    });
    if (wasAwarded) {
      triggerCelebration(reasonTitle, reasonSub || 'Consistency builds momentum.', amount);
    }
    return wasAwarded;
  };

  const recordDailyCheckIn = (checkIn: DailyCheckIn) => {
    setState((prev) => {
      const filtered = prev.checkIns.filter((c) => c.date !== checkIn.date);
      const withCheckIn = { ...prev, checkIns: [checkIn, ...filtered] };
      return applyActivityAndXp(withCheckIn, `checkin:${checkIn.date}`, 10).next;
    });
    triggerCelebration('Daily Check-In Saved', 'Your realistic plan for today is ready.', 10);
  };

  const addIdea = (ideaInput: Omit<IdeaItem, 'id' | 'createdAt'>): IdeaItem => {
    const newIdea: IdeaItem = {
      ...ideaInput,
      id: uid('idea'),
      createdAt: getTodayISO(),
      isSample: false,
    };
    setState((prev) => {
      const withIdea = { ...prev, ideas: [newIdea, ...prev.ideas] };
      return applyActivityAndXp(withIdea, `idea:created:${newIdea.id}`, 5).next;
    });
    triggerCelebration('Idea Captured', `"${newIdea.title}" added to Idea Bank.`, 5);
    return newIdea;
  };

  const stageXpMap: Partial<Record<ContentStage, { xp: number; label: string }>> = {
    RESEARCHING: { xp: 10, label: 'Topic Researched' },
    DRAFTING: { xp: 15, label: 'Drafting Started' },
    RECORDED: { xp: 20, label: 'Video Recorded!' },
    EDITING: { xp: 15, label: 'Editing Milestone' },
    PUBLISHED: { xp: 30, label: 'Video Published!' },
  };

  const updateIdea = (id: string, patch: Partial<IdeaItem>) => {
    let celebrateInfo: { title: string; xp: number } | null = null;
    setState((prev) => {
      const existing = prev.ideas.find((i) => i.id === id);
      const updatedIdeas = prev.ideas.map((i) => (i.id === id ? { ...i, ...patch, isSample: false } : i));
      let nextState: WorkspaceState = { ...prev, ideas: updatedIdeas };
      if (patch.status && existing && patch.status !== existing.status) {
        const reward = stageXpMap[patch.status];
        if (reward) {
          const res = applyActivityAndXp(nextState, `idea:stage:${id}:${patch.status}`, reward.xp);
          nextState = res.next;
          if (res.awarded) celebrateInfo = { title: reward.label, xp: reward.xp };
        }
      }
      return nextState;
    });
    if (celebrateInfo) {
      const info = celebrateInfo as { title: string; xp: number };
      triggerCelebration(info.title, 'Great progress through your creator pipeline.', info.xp);
    }
  };

  const deleteIdea = (id: string) => {
    setState((prev) => ({ ...prev, ideas: prev.ideas.filter((i) => i.id !== id) }));
  };

  const convertIdeaToScript = (ideaId: string): WritingDoc | null => {
    const idea = state.ideas.find((i) => i.id === ideaId);
    if (!idea) return null;

    const existingDoc = state.writingDocs.find((d) => d.linkedIdeaId === ideaId);
    if (existingDoc) {
      setSelectedWritingDocId(existingDoc.id);
      setActiveSection('writing');
      return existingDoc;
    }

    const doc: WritingDoc = {
      id: uid('doc'),
      title: idea.title,
      category: 'Video Script',
      series: idea.series,
      status: 'Outline',
      linkedIdeaId: idea.id,
      content: `Hook:\n\nIntro:\nHey, this is Faith!\n\nCore Idea:\n${idea.description}\n\nNotes:\n${idea.notes || ''}\n\nPractical Takeaway:\n`,
      createdAt: getTodayISO(),
      updatedAt: new Date().toISOString(),
      isSample: false,
    };

    setState((prev) => {
      const next: WorkspaceState = {
        ...prev,
        writingDocs: [doc, ...prev.writingDocs],
        ideas: prev.ideas.map((i) =>
          i.id === ideaId && i.status === 'IDEA' ? { ...i, status: 'DRAFTING', isSample: false } : i,
        ),
      };
      return applyActivityAndXp(next, `script:created:${doc.id}`, 10).next;
    });
    setSelectedWritingDocId(doc.id);
    setActiveSection('writing');
    triggerCelebration('Script Created', 'Opened in Writing Studio.', 10);
    return doc;
  };

  const scheduleIdeaToCalendar = (ideaId: string, date?: string): CalendarVideo | null => {
    const idea = state.ideas.find((i) => i.id === ideaId);
    if (!idea) return null;

    const existing = state.calendarVideos.find((v) => v.linkedIdeaId === ideaId);
    if (existing) {
      setActiveSection('calendar');
      return existing;
    }

    const publishDate = date || addDaysISO(getTodayISO(), 2);
    const linkedDoc = state.writingDocs.find((d) => d.linkedIdeaId === ideaId);
    const video: CalendarVideo = {
      id: uid('cal'),
      title: idea.title,
      publishDate,
      series: idea.series,
      pillar: idea.pillar,
      stage: idea.status === 'IDEA' ? 'SCHEDULED' : idea.status,
      linkedIdeaId: idea.id,
      linkedDocId: linkedDoc?.id,
      notes: idea.notes,
      platforms: {
        tiktok: { status: 'Scheduled', scheduledDate: publishDate },
        instagram: { status: 'Draft', scheduledDate: publishDate },
        linkedin: { status: 'Not Planned' },
      },
      isSample: false,
    };

    setState((prev) => ({
      ...prev,
      calendarVideos: [video, ...prev.calendarVideos],
      ideas: prev.ideas.map((i) =>
        i.id === ideaId ? { ...i, status: i.status === 'PUBLISHED' ? 'PUBLISHED' : 'SCHEDULED', isSample: false } : i,
      ),
    }));
    setActiveSection('calendar');
    triggerCelebration('Scheduled on Calendar', `"${video.title}" planned for ${publishDate}.`);
    return video;
  };

  const addWritingDoc = (docInput: Omit<WritingDoc, 'id' | 'createdAt' | 'updatedAt'>): WritingDoc => {
    const doc: WritingDoc = {
      ...docInput,
      id: uid('doc'),
      createdAt: getTodayISO(),
      updatedAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) => ({ ...prev, writingDocs: [doc, ...prev.writingDocs] }));
    setSelectedWritingDocId(doc.id);
    return doc;
  };

  const updateWritingDoc = (id: string, patch: Partial<WritingDoc>) => {
    let rewardedDraft = false;
    setState((prev) => {
      const existing = prev.writingDocs.find((d) => d.id === id);
      const updated = prev.writingDocs.map((d) =>
        d.id === id ? { ...d, ...patch, updatedAt: new Date().toISOString(), isSample: false } : d,
      );
      let next: WorkspaceState = { ...prev, writingDocs: updated };
      if (
        patch.status &&
        (patch.status === 'Ready to Record' || patch.status === 'Final') &&
        existing?.status !== patch.status
      ) {
        const res = applyActivityAndXp(next, `draft:complete:${id}`, 15);
        next = res.next;
        rewardedDraft = res.awarded;
      }
      return next;
    });
    if (rewardedDraft) {
      triggerCelebration('Draft Completed!', 'Your script is ready for the camera.', 15);
    }
  };

  const deleteWritingDoc = (id: string) => {
    setState((prev) => {
      const remaining = prev.writingDocs.filter((d) => d.id !== id);
      if (selectedWritingDocId === id) {
        setSelectedWritingDocId(remaining[0]?.id ?? null);
      }
      return { ...prev, writingDocs: remaining };
    });
  };

  const addCalendarVideo = (videoInput: Omit<CalendarVideo, 'id'>): CalendarVideo => {
    const video: CalendarVideo = { ...videoInput, id: uid('cal'), isSample: false };
    let publishedAward = false;
    setState((prev) => {
      let next: WorkspaceState = { ...prev, calendarVideos: [video, ...prev.calendarVideos] };
      const isPub =
        video.stage === 'PUBLISHED' ||
        Object.values(video.platforms).some((p) => p.status === 'Published');
      if (isPub) {
        const res = applyActivityAndXp(next, `video:published:${video.id}`, 30);
        next = res.next;
        publishedAward = res.awarded;
      }
      return next;
    });
    if (publishedAward) {
      triggerCelebration('Original Video Published!', 'Another milestone toward 100+ videos in 2027!', 30);
    }
    return video;
  };

  const updateCalendarVideo = (id: string, patch: Partial<CalendarVideo>) => {
    let cel: { title: string; sub: string; xp: number } | null = null;
    setState((prev) => {
      const updated = prev.calendarVideos.map((v) =>
        v.id === id ? { ...v, ...patch, isSample: false } : v,
      );
      const current = updated.find((v) => v.id === id);
      let next: WorkspaceState = { ...prev, calendarVideos: updated };

      if (current) {
        const isNowPublished =
          current.stage === 'PUBLISHED' ||
          Object.values(current.platforms).some((p) => p.status === 'Published');
        if (isNowPublished) {
          const res = applyActivityAndXp(next, `video:published:${id}`, 30);
          next = res.next;
          if (res.awarded) {
            cel = {
              title: 'Video Published!',
              sub: `"${current.title}" counts toward your 2027 goal!`,
              xp: 30,
            };
          }
        } else if (patch.stage === 'RECORDED') {
          const res = applyActivityAndXp(next, `video:recorded:${id}`, 20);
          next = res.next;
          if (res.awarded) cel = { title: 'Video Recorded!', sub: 'Time to polish in editing.', xp: 20 };
        } else if (patch.stage === 'EDITING') {
          const res = applyActivityAndXp(next, `video:edited:${id}`, 15);
          next = res.next;
          if (res.awarded) cel = { title: 'Editing Started', sub: 'Almost ready to ship.', xp: 15 };
        }
      }
      return next;
    });
    if (cel) {
      const info = cel as { title: string; sub: string; xp: number };
      triggerCelebration(info.title, info.sub, info.xp);
    }
  };

  const deleteCalendarVideo = (id: string) => {
    setState((prev) => ({
      ...prev,
      calendarVideos: prev.calendarVideos.filter((v) => v.id !== id),
    }));
  };

  const addTask = (taskInput: Omit<TaskItem, 'id' | 'createdAt'>): TaskItem => {
    const task: TaskItem = {
      ...taskInput,
      id: uid('task'),
      createdAt: getTodayISO(),
      isSample: false,
    };
    setState((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
    return task;
  };

  const updateTask = (id: string, patch: Partial<TaskItem>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch, isSample: false } : t)),
    }));
  };

  const toggleTaskComplete = (id: string) => {
    let celInfo: { title: string; xp: number } | null = null;
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const becomingDone = !target.completed;
      const updatedTasks: TaskItem[] = prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: becomingDone,
              completedAt: becomingDone ? new Date().toISOString() : undefined,
              isSample: false,
            }
          : t,
      );

      // If recurring task is marked completed, schedule next occurrence cleanly
      if (becomingDone && target.recurrence !== 'None') {
        const delta =
          target.recurrence === 'Daily' ? 1 : target.recurrence === 'Weekly' ? 7 : 30;
        const nextDue = addDaysISO(target.dueDate || getTodayISO(), delta);
        const alreadyExists = prev.tasks.some(
          (t) => t.title === target.title && t.dueDate === nextDue && !t.completed,
        );
        if (!alreadyExists) {
          updatedTasks.unshift({
            ...target,
            id: uid('task'),
            dueDate: nextDue,
            completed: false,
            completedAt: undefined,
            subtasks: target.subtasks.map((st) => ({ ...st, id: uid('st'), completed: false })),
            createdAt: getTodayISO(),
            isSample: false,
          });
        }
      }

      let next: WorkspaceState = { ...prev, tasks: updatedTasks };
      if (becomingDone) {
        const xpVal = target.priority === 'High' || target.isTopPriority ? 20 : 10;
        const res = applyActivityAndXp(next, `task:done:${id}`, xpVal);
        next = res.next;
        if (res.awarded) {
          celInfo = { title: 'Task Completed', xp: xpVal };
        }
      }
      return next;
    });
    if (celInfo) {
      const info = celInfo as { title: string; xp: number };
      triggerCelebration(info.title, 'Nice work checking that off.', info.xp);
    }
  };

  const deleteTask = (id: string) => {
    setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== id) }));
  };

  const logFocusSession = (minutes: number, taskId?: string, taskTitle = 'Focused Work Session') => {
    const session = {
      id: uid('focus'),
      taskId,
      taskTitle,
      minutes,
      completedAt: new Date().toISOString(),
    };
    setState((prev) => {
      const next: WorkspaceState = { ...prev, focusSessions: [session, ...prev.focusSessions] };
      return applyActivityAndXp(next, `focus:${session.id}`, 15).next;
    });
    triggerCelebration(
      'Focus Session Complete!',
      `${minutes} minutes of uninterrupted progress on "${taskTitle}".`,
      15,
    );
  };

  const addGrowthEntry = (entryInput: Omit<PlatformMetricEntry, 'id'>) => {
    const entry: PlatformMetricEntry = { ...entryInput, id: uid('growth') };
    setState((prev) => {
      const nextEntries = [...prev.growthEntries, entry].sort((a, b) => a.date.localeCompare(b.date));
      const latestForPlatform = nextEntries
        .filter((e) => e.platform === entry.platform)
        .slice(-1)[0];
      const nextTargets = { ...prev.profile.followerTargets };
      if (latestForPlatform) {
        nextTargets[entry.platform] = {
          ...nextTargets[entry.platform],
          current: latestForPlatform.followers,
        };
      }
      return {
        ...prev,
        growthEntries: nextEntries,
        profile: {
          ...prev.profile,
          followerTargets: nextTargets,
        },
      };
    });
    triggerCelebration('Metrics Logged', `Updated ${entryInput.platform} snapshot.`);
  };

  const deleteGrowthEntry = (id: string) => {
    setState((prev) => {
      const remaining = prev.growthEntries.filter((e) => e.id !== id);
      const nextTargets = { ...prev.profile.followerTargets };
      (['tiktok', 'instagram', 'linkedin'] as PlatformKey[]).forEach((plat) => {
        const platEntries = remaining.filter((e) => e.platform === plat);
        const latest = platEntries[platEntries.length - 1];
        nextTargets[plat] = {
          ...nextTargets[plat],
          current: latest ? latest.followers : nextTargets[plat].starting,
        };
      });
      return {
        ...prev,
        growthEntries: remaining,
        profile: { ...prev.profile, followerTargets: nextTargets },
      };
    });
  };

  const saveMonthlyReport = (
    monthKey: string,
    report: Omit<MonthlyGrowthReport, 'monthKey' | 'updatedAt'>,
  ) => {
    setState((prev) => ({
      ...prev,
      monthlyReports: {
        ...prev.monthlyReports,
        [monthKey]: {
          monthKey,
          ...report,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
    triggerCelebration('Monthly Report Saved', `Saved your ${monthKey} growth review.`);
  };

  const toggleDuolingoToday = () => {
    const today = getTodayISO();
    let awardedNow = false;
    setState((prev) => {
      const exists = prev.german.duolingoDates.includes(today);
      const nextDates = exists
        ? prev.german.duolingoDates.filter((d) => d !== today)
        : [...prev.german.duolingoDates, today];
      let next: WorkspaceState = {
        ...prev,
        german: { ...prev.german, duolingoDates: nextDates },
      };
      if (!exists) {
        const res = applyActivityAndXp(next, `german:duolingo:${today}`, 10);
        next = res.next;
        awardedNow = res.awarded;
      }
      return next;
    });
    if (awardedNow) {
      triggerCelebration('Duolingo Checked In!', 'Sehr gut! Keep practising speaking too.', 10);
    }
  };

  const addGermanVocab = (entryInput: Omit<GermanVocabEntry, 'id' | 'createdAt'>) => {
    const entry: GermanVocabEntry = {
      ...entryInput,
      id: uid('vocab'),
      createdAt: getTodayISO(),
      isSample: false,
    };
    setState((prev) => ({
      ...prev,
      german: { ...prev.german, vocab: [entry, ...prev.german.vocab] },
    }));
  };

  const updateGermanVocab = (id: string, patch: Partial<GermanVocabEntry>) => {
    setState((prev) => ({
      ...prev,
      german: {
        ...prev.german,
        vocab: prev.german.vocab.map((v) => (v.id === id ? { ...v, ...patch, isSample: false } : v)),
      },
    }));
  };

  const deleteGermanVocab = (id: string) => {
    setState((prev) => ({
      ...prev,
      german: { ...prev.german, vocab: prev.german.vocab.filter((v) => v.id !== id) },
    }));
  };

  const addGermanPracticeLog = (logInput: Omit<GermanPracticeLog, 'id'>) => {
    const log: GermanPracticeLog = { ...logInput, id: uid('glog') };
    setState((prev) => {
      const next: WorkspaceState = {
        ...prev,
        german: { ...prev.german, practiceLogs: [log, ...prev.german.practiceLogs] },
      };
      return applyActivityAndXp(next, `german:log:${log.id}`, 10).next;
    });
    triggerCelebration(
      `${logInput.type} Practice Logged`,
      `${logInput.minutes} min of real German practice — klasse!`,
      10,
    );
  };

  const toggleGermanMilestone = (monthIndex: number, milestoneId: string) => {
    setState((prev) => ({
      ...prev,
      german: {
        ...prev.german,
        roadmap: prev.german.roadmap.map((r) =>
          r.monthIndex === monthIndex
            ? {
                ...r,
                milestones: r.milestones.map((m) =>
                  m.id === milestoneId ? { ...m, completed: !m.completed } : m,
                ),
              }
            : r,
        ),
      },
    }));
  };

  const updateGermanMonthReview = (monthIndex: number, review: string) => {
    setState((prev) => ({
      ...prev,
      german: {
        ...prev.german,
        roadmap: prev.german.roadmap.map((r) =>
          r.monthIndex === monthIndex ? { ...r, monthlyReview: review } : r,
        ),
      },
    }));
  };

  const toggleGermanChallenge = (challengeId: string) => {
    setState((prev) => ({
      ...prev,
      german: {
        ...prev.german,
        weeklyChallenges: prev.german.weeklyChallenges.map((c) =>
          c.id === challengeId ? { ...c, completed: !c.completed } : c,
        ),
      },
    }));
  };

  const addGermanChallenge = (title: string) => {
    setState((prev) => ({
      ...prev,
      german: {
        ...prev.german,
        weeklyChallenges: [...prev.german.weeklyChallenges, { id: uid('gc'), title, completed: false }],
      },
    }));
  };

  const appendGermanTutorTurns = (turns: GermanTutorTurn[]) => {
    setState((prev) => ({
      ...prev,
      german: {
        ...prev.german,
        tutorHistory: [...prev.german.tutorHistory, ...turns].slice(-40),
      },
    }));
  };

  const clearGermanTutorHistory = () => {
    setState((prev) => ({
      ...prev,
      german: { ...prev.german, tutorHistory: [] },
    }));
  };

  const addJourneyEntry = (entryInput: Omit<JourneyEntry, 'id' | 'createdAt'>) => {
    const entry: JourneyEntry = {
      ...entryInput,
      id: uid('jrn'),
      createdAt: new Date().toISOString(),
      isSample: false,
    };
    setState((prev) => ({
      ...prev,
      journeyEntries: [entry, ...prev.journeyEntries].sort((a, b) => b.date.localeCompare(a.date)),
    }));
    triggerCelebration('Journey Entry Saved', 'Stored privately in My Journey.');
  };

  const updateJourneyEntry = (id: string, patch: Partial<JourneyEntry>) => {
    setState((prev) => ({
      ...prev,
      journeyEntries: prev.journeyEntries.map((j) =>
        j.id === id ? { ...j, ...patch, isSample: false } : j,
      ),
    }));
  };

  const deleteJourneyEntry = (id: string) => {
    setState((prev) => ({
      ...prev,
      journeyEntries: prev.journeyEntries.filter((j) => j.id !== id),
    }));
  };

  const appendCompanionMessages = (msgs: CompanionMessage[]) => {
    setState((prev) => ({
      ...prev,
      companionHistory: [...prev.companionHistory, ...msgs].slice(-50),
    }));
  };

  const clearCompanionHistory = () => {
    setState((prev) => ({ ...prev, companionHistory: [] }));
  };

  const completeWeeklyReview = () => {
    const weekKey = getWeekKey(getTodayISO());
    let awarded = false;
    setState((prev) => {
      if (prev.gamification.completedWeeklyReviews.includes(weekKey)) return prev;
      const next: WorkspaceState = {
        ...prev,
        gamification: {
          ...prev.gamification,
          completedWeeklyReviews: [...prev.gamification.completedWeeklyReviews, weekKey],
        },
      };
      const res = applyActivityAndXp(next, `weekly-review:${weekKey}`, 40);
      awarded = res.awarded;
      return res.next;
    });
    if (awarded) {
      triggerCelebration('Weekly Review Complete!', 'You reflected honestly and set up next week.', 40);
    }
  };

  const restartStreakGently = () => {
    const today = getTodayISO();
    setState((prev) => ({
      ...prev,
      gamification: {
        ...prev.gamification,
        currentStreak: 1,
        longestStreak: Math.max(prev.gamification.longestStreak, 1),
        lastActiveDate: today,
      },
    }));
    triggerCelebration('Fresh Start Activated', 'Missed days happen — showing up today is what counts.');
  };

  const updateProfile = (patch: Partial<ProfileSettings>) => {
    setState((prev) => ({
      ...prev,
      profile: { ...prev.profile, ...patch },
    }));
  };

  const setContentSeries = (series: string[]) => {
    setState((prev) => ({ ...prev, contentSeries: series }));
  };

  const setAcademicPeriods = (periods: AcademicPeriod[]) => {
    setState((prev) => ({ ...prev, academicPeriods: periods }));
  };

  const updateReminder = (id: string, patch: Partial<ReminderSetting>) => {
    setState((prev) => ({
      ...prev,
      reminders: prev.reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const clearSampleData = () => {
    setState((prev) => ({
      ...prev,
      ideas: prev.ideas.filter((i) => !i.isSample),
      writingDocs: prev.writingDocs.filter((d) => !d.isSample),
      calendarVideos: prev.calendarVideos.filter((v) => !v.isSample),
      tasks: prev.tasks.filter((t) => !t.isSample),
      journeyEntries: prev.journeyEntries.filter((j) => !j.isSample),
      german: {
        ...prev.german,
        vocab: prev.german.vocab.filter((v) => !v.isSample),
      },
    }));
    triggerCelebration('Starter Samples Cleared', 'Your workspace now contains only your own entries.');
  };

  const exportWorkspaceJSON = () => JSON.stringify(state, null, 2);

  const importWorkspaceJSON = (json: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(json) as Partial<WorkspaceState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
        return { ok: false, error: 'That file does not look like a THIS IS FAITH backup.' };
      }
      const initial = createInitialWorkspaceState();
      setState({
        ...initial,
        ...parsed,
        profile: { ...initial.profile, ...parsed.profile },
        german: { ...initial.german, ...(parsed.german ?? {}) },
        gamification: { ...initial.gamification, ...(parsed.gamification ?? {}) },
      });
      triggerCelebration('Backup Restored', 'Your workspace data has been imported.');
      return { ok: true };
    } catch {
      return { ok: false, error: 'Invalid JSON file. Please choose a valid backup file.' };
    }
  };

  const resetAllData = () => {
    const fresh = createInitialWorkspaceState();
    setState(fresh);
    setSelectedWritingDocId(fresh.writingDocs[0]?.id ?? null);
    triggerCelebration('Workspace Reset', 'Restored default 2027 goals and starter template.');
  };

  const buildCompanionContext = (): Record<string, unknown> => {
    const today = getTodayISO();
    const todayCheckIn = state.checkIns.find((c) => c.date === today) ?? null;
    const overdueTasks = state.tasks
      .filter((t) => !t.completed && t.dueDate < today)
      .map((t) => ({ title: t.title, dueDate: t.dueDate, priority: t.priority, category: t.category }));
    const openTasks = state.tasks
      .filter((t) => !t.completed && t.dueDate >= today)
      .slice(0, 8)
      .map((t) => ({ title: t.title, dueDate: t.dueDate, priority: t.priority, category: t.category }));
    const neglectedIdeas = state.ideas
      .filter((i) => !i.isSample && (i.status === 'IDEA' || i.status === 'RESEARCHING'))
      .slice(0, 6)
      .map((i) => ({ title: i.title, series: i.series, status: i.status }));
    const activeDrafts = state.writingDocs
      .filter((d) => d.status !== 'Final')
      .slice(0, 5)
      .map((d) => ({ title: d.title, category: d.category, status: d.status, words: d.content.trim().split(/\s+/).filter(Boolean).length }));
    const upcomingCalendar = state.calendarVideos
      .filter((v) => v.publishDate >= today)
      .slice(0, 6)
      .map((v) => ({ title: v.title, publishDate: v.publishDate, series: v.series, stage: v.stage }));

    return {
      today,
      goals2027: {
        originalVideosPublished: metrics.publishedVideos2027,
        videoGoalMin: state.profile.videoGoalMin,
        videoGoalTarget: state.profile.videoGoalTarget,
        weeklyTarget: state.profile.weeklyVideoTarget,
        publishedThisWeek: metrics.publishedThisWeek,
        followers: state.profile.followerTargets,
      },
      academicPeriods: state.academicPeriods,
      nearestExam: metrics.nearestExam
        ? {
            title: metrics.nearestExam.period.title,
            startDate: metrics.nearestExam.period.startDate,
            endDate: metrics.nearestExam.period.endDate,
            daysUntil: metrics.nearestExam.daysUntil,
            isActive: metrics.nearestExam.isActive,
          }
        : null,
      streak: {
        current: state.gamification.currentStreak,
        longest: state.gamification.longestStreak,
        needsRestart: metrics.streakNeedsGentleRestart,
        xp: state.gamification.xp,
        level: metrics.level,
      },
      todayCheckIn,
      overdueTasks,
      openTasks,
      neglectedIdeas,
      activeDrafts,
      upcomingCalendar,
      germanProgress: {
        duolingoCheckInsCount: state.german.duolingoDates.length,
        duolingoDoneToday: state.german.duolingoDates.includes(today),
        vocabCount: state.german.vocab.length,
        speakingMinutes: metrics.germanSpeakingMinutes,
        listeningMinutes: metrics.germanListeningMinutes,
        milestonesDone: `${metrics.germanCompletedMilestones}/${metrics.germanTotalMilestones}`,
      },
      contentSeries: state.contentSeries,
    };
  };

  const openFocusMode = (taskId?: string) => {
    if (taskId) {
      setFocusTaskId(taskId);
    } else {
      const nextOpen =
        state.tasks.find((t) => !t.completed && t.isTopPriority) ||
        state.tasks.find((t) => !t.completed);
      setFocusTaskId(nextOpen?.id ?? '__free_focus__');
    }
  };

  const closeFocusMode = () => setFocusTaskId(null);

  return (
    <WorkspaceContext.Provider
      value={{
        state,
        metrics,
        activeSection,
        setActiveSection,
        focusTaskId,
        openFocusMode,
        closeFocusMode,
        procrastinationOpen,
        setProcrastinationOpen,
        selectedWritingDocId,
        setSelectedWritingDocId,
        celebration,
        dismissCelebration: () => setCelebration(null),
        triggerCelebration,
        awardXpOnce,
        recordDailyCheckIn,
        addIdea,
        updateIdea,
        deleteIdea,
        convertIdeaToScript,
        scheduleIdeaToCalendar,
        addWritingDoc,
        updateWritingDoc,
        deleteWritingDoc,
        addCalendarVideo,
        updateCalendarVideo,
        deleteCalendarVideo,
        addTask,
        updateTask,
        toggleTaskComplete,
        deleteTask,
        logFocusSession,
        addGrowthEntry,
        deleteGrowthEntry,
        saveMonthlyReport,
        toggleDuolingoToday,
        addGermanVocab,
        updateGermanVocab,
        deleteGermanVocab,
        addGermanPracticeLog,
        toggleGermanMilestone,
        updateGermanMonthReview,
        toggleGermanChallenge,
        addGermanChallenge,
        appendGermanTutorTurns,
        clearGermanTutorHistory,
        addJourneyEntry,
        updateJourneyEntry,
        deleteJourneyEntry,
        appendCompanionMessages,
        clearCompanionHistory,
        completeWeeklyReview,
        restartStreakGently,
        updateProfile,
        setContentSeries,
        setAcademicPeriods,
        updateReminder,
        clearSampleData,
        exportWorkspaceJSON,
        importWorkspaceJSON,
        resetAllData,
        buildCompanionContext,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
