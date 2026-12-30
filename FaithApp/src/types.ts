export type SectionId =
  | 'dashboard'
  | 'ideas'
  | 'writing'
  | 'calendar'
  | 'todo'
  | 'growth'
  | 'german'
  | 'journey'
  | 'companion'
  | 'settings';

export type ContentStage =
  | 'IDEA'
  | 'RESEARCHING'
  | 'DRAFTING'
  | 'READY TO RECORD'
  | 'RECORDED'
  | 'EDITING'
  | 'SCHEDULED'
  | 'PUBLISHED';

export const CONTENT_STAGES: ContentStage[] = [
  'IDEA',
  'RESEARCHING',
  'DRAFTING',
  'READY TO RECORD',
  'RECORDED',
  'EDITING',
  'SCHEDULED',
  'PUBLISHED',
];

export const CONTENT_PILLARS = [
  'Technology',
  'Tech opportunities and community',
  'Skills and learning',
  'Communication and articulation',
  'Creativity and lifestyle',
  'Faith and personal growth',
] as const;

export type ContentPillar = (typeof CONTENT_PILLARS)[number];

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export interface IdeaItem {
  id: string;
  title: string;
  description: string;
  pillar: ContentPillar;
  series: string;
  priority: PriorityLevel;
  referenceLinks: string[];
  notes: string;
  createdAt: string;
  status: ContentStage;
  isFavorite: boolean;
  isSample?: boolean;
}

export type WritingCategory =
  | 'Video Script'
  | 'Hook'
  | 'Caption'
  | 'LinkedIn Post'
  | 'Instagram Post'
  | 'TikTok Description'
  | 'Content Outline'
  | 'Personal Note';

export const WRITING_CATEGORIES: WritingCategory[] = [
  'Video Script',
  'Hook',
  'Caption',
  'LinkedIn Post',
  'Instagram Post',
  'TikTok Description',
  'Content Outline',
  'Personal Note',
];

export type DraftStatus = 'Outline' | 'In Progress' | 'Ready to Record' | 'Final';

export interface WritingDoc {
  id: string;
  title: string;
  category: WritingCategory;
  series: string;
  status: DraftStatus;
  content: string;
  linkedIdeaId?: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export type PlatformKey = 'tiktok' | 'instagram' | 'linkedin';
export type PlatformPubStatus = 'Not Planned' | 'Draft' | 'Scheduled' | 'Published';

export interface PlatformPublication {
  status: PlatformPubStatus;
  scheduledDate?: string;
  notes?: string;
}

export interface CalendarVideo {
  id: string;
  title: string;
  publishDate: string; // YYYY-MM-DD
  series: string;
  pillar: ContentPillar;
  stage: ContentStage;
  linkedIdeaId?: string;
  linkedDocId?: string;
  notes: string;
  platforms: Record<PlatformKey, PlatformPublication>;
  isSample?: boolean;
}

export type TaskCategory = 'Content' | 'Academics' | 'German' | 'Personal' | 'Faith & Rest';
export type RecurrenceType = 'None' | 'Daily' | 'Weekly' | 'Monthly';

export interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD
  priority: PriorityLevel;
  category: TaskCategory;
  recurrence: RecurrenceType;
  completed: boolean;
  completedAt?: string;
  subtasks: SubtaskItem[];
  isTopPriority?: boolean;
  createdAt: string;
  isSample?: boolean;
}

export interface FocusSessionLog {
  id: string;
  taskId?: string;
  taskTitle: string;
  minutes: number;
  completedAt: string;
}

export interface DailyCheckIn {
  date: string; // YYYY-MM-DD
  mood: 'Energized' | 'Steady' | 'Tired' | 'Stretched Thin';
  timeAvailable: '30 min' | '1 hour' | '2 hours' | '3+ hours';
  biggestPriority: string;
  planHeadline: string;
  planSteps: { block: string; action: string }[];
  guardrailNote: string;
}

export interface PlatformMetricEntry {
  id: string;
  platform: PlatformKey;
  date: string; // YYYY-MM-DD
  followers: number;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  videosPublished: number;
  notes?: string;
}

export interface MonthlyGrowthReport {
  monthKey: string; // YYYY-MM
  whatPerformedWell: string;
  whatDidNotPerformWell: string;
  lessonsLearned: string;
  nextMonthSuggestions: string;
  updatedAt: string;
}

export interface GermanVocabEntry {
  id: string;
  german: string;
  english: string;
  example: string;
  pronunciation: string;
  mastered: boolean;
  createdAt: string;
  isSample?: boolean;
}

export interface GermanPracticeLog {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'Listening' | 'Speaking';
  minutes: number;
  topic: string;
  confidence: 1 | 2 | 3 | 4 | 5;
  notes?: string;
}

export interface GermanRoadmapMonth {
  month: string;
  monthIndex: number; // 0-5 for Jan-Jun 2027
  focus: string;
  milestones: { id: string; label: string; completed: boolean }[];
  monthlyReview: string;
}

export interface GermanChallenge {
  id: string;
  title: string;
  completed: boolean;
}

export interface GermanTutorTurn {
  id: string;
  role: 'faith' | 'tutor';
  text: string;
  englishTranslation?: string;
  corrections?: { original: string; corrected: string; explanation: string }[];
  pronunciationTips?: { word: string; guide: string }[];
  newVocabulary?: { german: string; english: string; example: string; pronunciation: string }[];
  encouragement?: string;
  timestamp: string;
}

export type JourneyCategory =
  | 'What I Learned'
  | 'Accomplishment'
  | 'Challenge'
  | 'Personal Reflection'
  | 'New Vocabulary'
  | 'Communication Practice'
  | 'Singing Practice'
  | 'Milestone'
  | 'University Experience'
  | 'Project & Skill';

export const JOURNEY_CATEGORIES: JourneyCategory[] = [
  'What I Learned',
  'Accomplishment',
  'Challenge',
  'Personal Reflection',
  'New Vocabulary',
  'Communication Practice',
  'Singing Practice',
  'Milestone',
  'University Experience',
  'Project & Skill',
];

export interface JourneyEntry {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  category: JourneyCategory;
  content: string;
  moodNote?: string;
  createdAt: string;
  isSample?: boolean;
}

export interface AcademicPeriod {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  notes: string;
}

export interface ReminderSetting {
  id: string;
  label: string;
  category:
    | 'Daily Check-in'
    | 'Important Tasks'
    | 'Recording Session'
    | 'Editing Session'
    | 'Publishing Deadline'
    | 'German Practice'
    | 'Weekly Review'
    | 'Academic Deadline';
  enabled: boolean;
  time: string; // HH:MM
  frequency: 'Daily' | 'Weekdays' | 'Weekly' | 'Custom';
  dayOfWeek?: string;
}

export interface CompanionMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface GamificationState {
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
  awardedXpKeys: Record<string, true>;
  unlockedAchievements: Record<string, string>; // achievementId -> ISO date
  completedWeeklyReviews: string[]; // YYYY-Www
}

export interface ProfileSettings {
  name: string;
  brandName: string;
  tagline: string;
  motto: string;
  videoGoalMin: number;
  videoGoalTarget: number;
  weeklyVideoTarget: number;
  germanGoalDate: string;
  workingHoursStart: string;
  workingHoursEnd: string;
  restDay: string;
  followerTargets: Record<PlatformKey, { starting: number; current: number; target: number }>;
}

export interface CelebrationEvent {
  id: string;
  title: string;
  subtitle: string;
  xpDelta?: number;
}

export interface WorkspaceState {
  profile: ProfileSettings;
  contentSeries: string[];
  academicPeriods: AcademicPeriod[];
  ideas: IdeaItem[];
  writingDocs: WritingDoc[];
  calendarVideos: CalendarVideo[];
  tasks: TaskItem[];
  focusSessions: FocusSessionLog[];
  checkIns: DailyCheckIn[];
  growthEntries: PlatformMetricEntry[];
  monthlyReports: Record<string, MonthlyGrowthReport>;
  german: {
    duolingoDates: string[]; // YYYY-MM-DD
    vocab: GermanVocabEntry[];
    practiceLogs: GermanPracticeLog[];
    roadmap: GermanRoadmapMonth[];
    weeklyChallenges: GermanChallenge[];
    tutorHistory: GermanTutorTurn[];
  };
  journeyEntries: JourneyEntry[];
  companionHistory: CompanionMessage[];
  reminders: ReminderSetting[];
  gamification: GamificationState;
}
