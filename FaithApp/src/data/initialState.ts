import type { WorkspaceState } from '../types';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const ny = dt.getFullYear();
  const nm = String(dt.getMonth() + 1).padStart(2, '0');
  const nd = String(dt.getDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export const DEFAULT_CONTENT_SERIES: string[] = [
  'Tech Radar',
  'Tech Hacks with Faith',
  'Faith Explains',
  'OctoPrepper',
  'The Word Shelf',
  "Let's Talk with Faith",
  'Engineering Diary',
  'Faith Unplugged',
];

export const MOTIVATIONAL_QUOTES: string[] = [
  'Create value. Gain value. Stay visible — one honest piece at a time.',
  'Small consistent actions beat occasional bursts of perfection.',
  'Document what you are actually learning; someone needs that exact perspective today.',
  'Protect your study time, your faith, and your rest. Sustainable creators win the whole year.',
  'You do not need a perfect setup to press record — just clarity and something useful to share.',
  'Every German sentence you speak out loud brings June 2027 closer.',
];

export function createInitialWorkspaceState(): WorkspaceState {
  const today = getTodayISO();

  return {
    profile: {
      name: 'Faith Ajocha',
      brandName: 'Faith Ajocha',
      tagline: 'This is Faith!',
      motto: 'Create value. Gain value. Stay visible.',
      videoGoalMin: 100,
      videoGoalTarget: 108,
      weeklyVideoTarget: 2,
      germanGoalDate: '2027-06-30',
      workingHoursStart: '08:30',
      workingHoursEnd: '19:00',
      restDay: 'Sunday',
      followerTargets: {
        tiktok: { starting: 1322, current: 1322, target: 5000 },
        instagram: { starting: 1200, current: 1200, target: 5000 },
        linkedin: { starting: 2200, current: 2200, target: 5000 },
      },
    },
    contentSeries: [...DEFAULT_CONTENT_SERIES],
    academicPeriods: [
      {
        id: 'acad-jan-2027',
        title: 'First Examination Period',
        startDate: '2027-01-26',
        endDate: '2027-02-14',
        notes: 'Academics come first — keep content lightweight or pre-batched.',
      },
      {
        id: 'acad-jun-2027',
        title: 'Final Examination Period',
        startDate: '2027-06-01',
        endDate: '2027-06-30',
        notes: 'Final exams month. Protect study blocks and sleep.',
      },
    ],
    ideas: [
      {
        id: 'sample-idea-1',
        title: '3 practical lessons I took from my current January read',
        description:
          'Not a stiff book review — share three real ideas from the book I am reading this month and how I am actually applying one of them to my university & tech workflow.',
        pillar: 'Skills and learning',
        series: 'The Word Shelf',
        priority: 'High',
        referenceLinks: [],
        notes: 'Fits January book-inspired direction. Open with a natural hook and "This is Faith!".',
        createdAt: today,
        status: 'DRAFTING',
        isFavorite: true,
        isSample: true,
      },
      {
        id: 'sample-idea-2',
        title: '5 underrated words that instantly sharpen how you explain technical ideas',
        description:
          'Share 5 crisp English words from my reading notebook with simple everyday examples for tech students and creators.',
        pillar: 'Communication and articulation',
        series: 'The Word Shelf',
        priority: 'Medium',
        referenceLinks: [],
        notes: 'Great fit for TikTok, Instagram Reels, and a companion LinkedIn post.',
        createdAt: today,
        status: 'IDEA',
        isFavorite: false,
        isSample: true,
      },
      {
        id: 'sample-idea-3',
        title: 'How I plan 2 videos a week without sacrificing university exams',
        description:
          'Honest look at balancing engineering studies, exam season, faith, rest, and showing up online consistently.',
        pillar: 'Faith and personal growth',
        series: 'Engineering Diary',
        priority: 'High',
        referenceLinks: [],
        notes: 'Document the real system — both what works and what gets messy.',
        createdAt: today,
        status: 'RESEARCHING',
        isFavorite: true,
        isSample: true,
      },
      {
        id: 'sample-idea-4',
        title: 'One browser workflow trick that saves me hours of study & research',
        description:
          'Quick, genuinely helpful tech hack demonstrated step-by-step so viewers can apply it in under 2 minutes.',
        pillar: 'Technology',
        series: 'Tech Hacks with Faith',
        priority: 'Medium',
        referenceLinks: [],
        notes: 'Keep pacing tight and practical.',
        createdAt: today,
        status: 'IDEA',
        isFavorite: false,
        isSample: true,
      },
    ],
    writingDocs: [
      {
        id: 'sample-doc-1',
        title: 'January Book-Inspired Video Script (Starter Sample)',
        category: 'Video Script',
        series: 'The Word Shelf',
        status: 'In Progress',
        linkedIdeaId: 'sample-idea-1',
        content: `Hook:
I used to finish books, close the cover, and forget 90% of what I read by the next Monday.

Intro:
Hey, this is Faith! This January I'm sharing real things I'm learning from what I'm reading — not formal book reviews, just practical ideas worth keeping.

Main Point 1:
Write down one sentence you want to test this week, not ten quotes you'll never revisit.

Main Point 2:
Connect what you read to something you're already building or studying.

Closing:
What's one useful idea you've picked up from a book or article recently? Drop it in the comments — let's learn together.`,
        createdAt: today,
        updatedAt: new Date().toISOString(),
        isSample: true,
      },
    ],
    calendarVideos: [
      {
        id: 'sample-cal-1',
        title: '3 practical lessons from my January reading list',
        publishDate: addDaysISO(today, 2),
        series: 'The Word Shelf',
        pillar: 'Skills and learning',
        stage: 'DRAFTING',
        linkedIdeaId: 'sample-idea-1',
        linkedDocId: 'sample-doc-1',
        notes: 'January book-inspired direction — starter sample item.',
        platforms: {
          tiktok: { status: 'Draft', scheduledDate: addDaysISO(today, 2) },
          instagram: { status: 'Draft', scheduledDate: addDaysISO(today, 2) },
          linkedin: { status: 'Not Planned', scheduledDate: addDaysISO(today, 3) },
        },
        isSample: true,
      },
      {
        id: 'sample-cal-2',
        title: 'Tech Hack: Faster research & study workflow',
        publishDate: addDaysISO(today, 5),
        series: 'Tech Hacks with Faith',
        pillar: 'Technology',
        stage: 'IDEA',
        linkedIdeaId: 'sample-idea-4',
        notes: 'Second original video for the week — starter sample item.',
        platforms: {
          tiktok: { status: 'Not Planned' },
          instagram: { status: 'Not Planned' },
          linkedin: { status: 'Not Planned' },
        },
        isSample: true,
      },
    ],
    tasks: [
      {
        id: 'sample-task-1',
        title: 'Review lecture notes & outline exam study plan',
        description: 'Prioritise hardest courses ahead of the January examination period.',
        dueDate: today,
        priority: 'High',
        category: 'Academics',
        recurrence: 'None',
        completed: false,
        isTopPriority: true,
        subtasks: [
          { id: 'st-1', title: 'List key exam topics by course', completed: false },
          { id: 'st-2', title: 'Block 90-minute focus session for toughest subject', completed: false },
        ],
        createdAt: today,
        isSample: true,
      },
      {
        id: 'sample-task-2',
        title: 'Finish draft for January book-inspired video',
        description: 'Polish hook and practical takeaway in Writing Studio.',
        dueDate: addDaysISO(today, 1),
        priority: 'High',
        category: 'Content',
        recurrence: 'None',
        completed: false,
        isTopPriority: true,
        subtasks: [],
        createdAt: today,
        isSample: true,
      },
      {
        id: 'sample-task-3',
        title: '10-minute German speaking & pronunciation practice',
        description: 'Practise greetings and introducing myself out loud in German Corner.',
        dueDate: today,
        priority: 'Medium',
        category: 'German',
        recurrence: 'Daily',
        completed: false,
        isTopPriority: true,
        subtasks: [],
        createdAt: today,
        isSample: true,
      },
    ],
    focusSessions: [],
    checkIns: [],
    growthEntries: [
      {
        id: 'baseline-tiktok',
        platform: 'tiktok',
        date: today,
        followers: 1322,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        videosPublished: 0,
        notes: 'Starting 2027 baseline',
      },
      {
        id: 'baseline-instagram',
        platform: 'instagram',
        date: today,
        followers: 1200,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        videosPublished: 0,
        notes: 'Starting 2027 baseline',
      },
      {
        id: 'baseline-linkedin',
        platform: 'linkedin',
        date: today,
        followers: 2200,
        views: 0,
        likes: 0,
        comments: 0,
        shares: 0,
        videosPublished: 0,
        notes: 'Starting 2027 baseline',
      },
    ],
    monthlyReports: {},
    german: {
      duolingoDates: [],
      vocab: [
        {
          id: 'vocab-1',
          german: 'Hallo, ich heiße Faith.',
          english: 'Hello, my name is Faith.',
          example: 'Hallo, ich heiße Faith und ich studiere Technik.',
          pronunciation: 'HAH-loh, ikh HY-seh Faith',
          mastered: false,
          createdAt: today,
          isSample: true,
        },
        {
          id: 'vocab-2',
          german: 'Wie geht es dir?',
          english: 'How are you? (informal)',
          example: 'Guten Morgen! Wie geht es dir heute?',
          pronunciation: 'Vee gayt ess deer?',
          mastered: false,
          createdAt: today,
          isSample: true,
        },
        {
          id: 'vocab-3',
          german: 'Ich lerne Deutsch.',
          english: 'I am learning German.',
          example: 'Ich lerne jeden Tag ein bisschen Deutsch.',
          pronunciation: 'Ikh LAIR-neh Doytsh',
          mastered: false,
          createdAt: today,
          isSample: true,
        },
      ],
      practiceLogs: [],
      roadmap: [
        {
          month: 'January 2027',
          monthIndex: 0,
          focus: 'Greetings, introductions, pronunciation and basic phrases',
          milestones: [
            { id: 'jan-1', label: 'Master greetings for morning, afternoon & evening', completed: false },
            { id: 'jan-2', label: 'Introduce myself cleanly in 4–5 spoken sentences', completed: false },
            { id: 'jan-3', label: 'Practise tricky sounds (ch, r, ü, ö, ä, ei/ie)', completed: false },
          ],
          monthlyReview: '',
        },
        {
          month: 'February 2027',
          monthIndex: 1,
          focus: 'Family, studies, interests and daily routines',
          milestones: [
            { id: 'feb-1', label: 'Describe my university studies & tech interests', completed: false },
            { id: 'feb-2', label: 'Talk about my daily routine with time expressions', completed: false },
            { id: 'feb-3', label: 'Introduce family members and hobbies', completed: false },
          ],
          monthlyReview: '',
        },
        {
          month: 'March 2027',
          monthIndex: 2,
          focus: 'Asking and answering everyday questions',
          milestones: [
            { id: 'mar-1', label: 'Use W-questions (Wer, Was, Wo, Wann, Warum, Wie)', completed: false },
            { id: 'mar-2', label: 'Handle café, directions, and scheduling Q&A', completed: false },
            { id: 'mar-3', label: 'Complete 4 short spoken Q&A rounds with Gemini Tutor', completed: false },
          ],
          monthlyReview: '',
        },
        {
          month: 'April 2027',
          monthIndex: 3,
          focus: 'Describing people, places and familiar activities',
          milestones: [
            { id: 'apr-1', label: 'Build 30+ everyday adjectives and simple comparisons', completed: false },
            { id: 'apr-2', label: 'Describe my room, campus, and favourite activities', completed: false },
            { id: 'apr-3', label: 'Record a 2-minute spoken reflection in German', completed: false },
          ],
          monthlyReview: '',
        },
        {
          month: 'May 2027',
          monthIndex: 4,
          focus: 'Guided conversations and listening practice',
          milestones: [
            { id: 'may-1', label: 'Follow beginner German podcasts / dialogues without pausing', completed: false },
            { id: 'may-2', label: 'Hold a 10-turn guided chat with Gemini Tutor', completed: false },
            { id: 'may-3', label: 'Summarise a short listening clip in simple German', completed: false },
          ],
          monthlyReview: '',
        },
        {
          month: 'June 2027',
          monthIndex: 5,
          focus: 'Simple conversations about myself, studies, interests and everyday life',
          milestones: [
            { id: 'jun-1', label: 'Hold a comfortable 5-minute everyday conversation', completed: false },
            { id: 'jun-2', label: 'Explain my goals, studies, and creative work naturally', completed: false },
            { id: 'jun-3', label: 'Complete 6-month fluency reflection & celebrate!', completed: false },
          ],
          monthlyReview: '',
        },
      ],
      weeklyChallenges: [
        { id: 'gc-1', title: 'Say 5 greetings and self-intro sentences out loud', completed: false },
        { id: 'gc-2', title: 'Listen to 15 minutes of slow beginner German audio', completed: false },
        { id: 'gc-3', title: 'Complete a 5-turn conversation in the Gemini German Tutor', completed: false },
      ],
      tutorHistory: [],
    },
    journeyEntries: [
      {
        id: 'sample-journey-1',
        date: today,
        title: 'Setting my intention for 2027',
        category: 'Personal Reflection',
        content:
          'This space is just for me — not every thought, lesson, prayer, or practice session needs to become content. I want to grow steadily in tech, communication, German, singing, and faith while taking care of my studies.',
        moodNote: 'Grounded & hopeful',
        createdAt: today,
        isSample: true,
      },
    ],
    companionHistory: [],
    reminders: [
      { id: 'rem-checkin', label: 'Morning Daily Check-In', category: 'Daily Check-in', enabled: true, time: '08:30', frequency: 'Daily' },
      { id: 'rem-tasks', label: 'Review Top 3 Priorities', category: 'Important Tasks', enabled: true, time: '09:00', frequency: 'Weekdays' },
      { id: 'rem-record', label: 'Video Recording Block', category: 'Recording Session', enabled: false, time: '14:00', frequency: 'Weekly', dayOfWeek: 'Wednesday' },
      { id: 'rem-edit', label: 'Video Editing Block', category: 'Editing Session', enabled: false, time: '16:00', frequency: 'Weekly', dayOfWeek: 'Thursday' },
      { id: 'rem-publish', label: 'Publishing Check-In', category: 'Publishing Deadline', enabled: true, time: '17:30', frequency: 'Weekly', dayOfWeek: 'Friday' },
      { id: 'rem-german', label: 'German Speaking & Duolingo', category: 'German Practice', enabled: true, time: '19:00', frequency: 'Daily' },
      { id: 'rem-review', label: 'Sunday Weekly Review', category: 'Weekly Review', enabled: true, time: '18:00', frequency: 'Weekly', dayOfWeek: 'Sunday' },
      { id: 'rem-academic', label: 'Academic Exam Countdown Check', category: 'Academic Deadline', enabled: true, time: '08:00', frequency: 'Weekly', dayOfWeek: 'Monday' },
    ],
    gamification: {
      xp: 0,
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
      awardedXpKeys: {},
      unlockedAchievements: {},
      completedWeeklyReviews: [],
    },
  };
}
