import React, { useMemo, useState } from 'react';
import {
  BookMarked,
  CheckCircle2,
  Circle,
  Headphones,
  MessageSquare,
  Mic,
  Plus,
  Search,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO } from '../data/initialState';
import { requestGermanTutor } from '../lib/geminiClient';

type GermanTab = 'tutor' | 'vocab' | 'practice' | 'roadmap';

export const GermanCornerView: React.FC = () => {
  const {
    state,
    metrics,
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
  } = useWorkspace();

  const today = getTodayISO();
  const duolingoDoneToday = state.german.duolingoDates.includes(today);

  const [tab, setTab] = useState<GermanTab>('tutor');

  // Tutor state
  const [tutorMode, setTutorMode] = useState<'conversation' | 'qa' | 'pronunciation'>('conversation');
  const [tutorLevel, setTutorLevel] = useState<'A1.1' | 'A1.2' | 'A2'>('A1.1');
  const [focusMonthIdx, setFocusMonthIdx] = useState(0);
  const [tutorInput, setTutorInput] = useState('');
  const [tutorLoading, setTutorLoading] = useState(false);
  const [tutorError, setTutorError] = useState<string | null>(null);
  const [savedVocabKeys, setSavedVocabKeys] = useState<Record<string, boolean>>({});

  // Vocab state
  const [vocabSearch, setVocabSearch] = useState('');
  const [newGerman, setNewGerman] = useState('');
  const [newEnglish, setNewEnglish] = useState('');
  const [newExample, setNewExample] = useState('');
  const [newPron, setNewPron] = useState('');

  // Practice log state
  const [logType, setLogType] = useState<'Speaking' | 'Listening'>('Speaking');
  const [logMinutes, setLogMinutes] = useState(10);
  const [logTopic, setLogTopic] = useState('');
  const [logConfidence, setLogConfidence] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [logNotes, setLogNotes] = useState('');

  // Challenge input
  const [newChallenge, setNewChallenge] = useState('');

  const filteredVocab = useMemo(() => {
    const q = vocabSearch.trim().toLowerCase();
    if (!q) return state.german.vocab;
    return state.german.vocab.filter(
      (v) =>
        v.german.toLowerCase().includes(q) ||
        v.english.toLowerCase().includes(q) ||
        v.example.toLowerCase().includes(q),
    );
  }, [state.german.vocab, vocabSearch]);

  const sendTutorTurn = async (messageOverride?: string) => {
    const text = (messageOverride ?? tutorInput).trim();
    const isStarter = messageOverride === '';
    if (!text && !isStarter) return;

    setTutorLoading(true);
    setTutorError(null);
    const focusObj = state.german.roadmap[focusMonthIdx] ?? state.german.roadmap[0];
    const priorHistory = state.german.tutorHistory.slice(-8).map((t) => ({
      role: t.role,
      text: t.text,
    }));

    const userTurnId = `gt-u-${Date.now()}`;
    if (text) {
      appendGermanTutorTurns([
        {
          id: userTurnId,
          role: 'faith',
          text,
          timestamp: new Date().toISOString(),
        },
      ]);
      setTutorInput('');
    }

    try {
      const res = await requestGermanTutor({
        mode: tutorMode,
        level: tutorLevel,
        monthFocus: `${focusObj.month}: ${focusObj.focus}`,
        history: priorHistory,
        message: text,
      });

      appendGermanTutorTurns([
        {
          id: `gt-t-${Date.now()}`,
          role: 'tutor',
          text: res.germanReply,
          englishTranslation: res.englishTranslation,
          corrections: res.corrections,
          pronunciationTips: res.pronunciationTips,
          newVocabulary: res.newVocabulary,
          encouragement: res.encouragement,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setTutorError(err instanceof Error ? err.message : 'Could not reach the Gemini German Tutor right now.');
    } finally {
      setTutorLoading(false);
    }
  };

  const handleSaveTutorWord = (word: {
    german: string;
    english: string;
    example: string;
    pronunciation: string;
  }) => {
    addGermanVocab({
      german: word.german,
      english: word.english,
      example: word.example,
      pronunciation: word.pronunciation,
      mastered: false,
    });
    setSavedVocabKeys((prev) => ({ ...prev, [word.german]: true }));
  };

  const handleAddVocab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGerman.trim() || !newEnglish.trim()) return;
    addGermanVocab({
      german: newGerman.trim(),
      english: newEnglish.trim(),
      example: newExample.trim(),
      pronunciation: newPron.trim(),
      mastered: false,
    });
    setNewGerman('');
    setNewEnglish('');
    setNewExample('');
    setNewPron('');
  };

  const handleLogPractice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTopic.trim()) return;
    addGermanPracticeLog({
      date: today,
      type: logType,
      minutes: Math.max(1, Number(logMinutes) || 10),
      topic: logTopic.trim(),
      confidence: logConfidence,
      notes: logNotes.trim() || undefined,
    });
    setLogTopic('');
    setLogNotes('');
  };

  const roadmapPct =
    metrics.germanTotalMilestones > 0
      ? Math.round((metrics.germanCompletedMilestones / metrics.germanTotalMilestones) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">German Corner</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Goal: Comfortable basic everyday conversations in German by June 2027 — tracking real speaking and listening, not just app streaks.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleDuolingoToday}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            duolingoDoneToday
              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-[#6D28D9] text-white hover:bg-[#5B21B6]'
          }`}
        >
          {duolingoDoneToday ? <CheckCircle2 className="w-4 h-4" /> : <Circle className="w-4 h-4" />}
          <span>{duolingoDoneToday ? 'Duolingo Checked In Today' : 'Check In Duolingo (+10 XP)'}</span>
        </button>
      </div>

      {/* 4-Card Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
          <p className="text-xs text-zinc-500">Speaking Practice</p>
          <p className="text-2xl font-bold font-display text-zinc-900 mt-1 tabular-nums">
            {metrics.germanSpeakingMinutes} <span className="text-xs font-normal text-zinc-500">min</span>
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
          <p className="text-xs text-zinc-500">Listening Practice</p>
          <p className="text-2xl font-bold font-display text-zinc-900 mt-1 tabular-nums">
            {metrics.germanListeningMinutes} <span className="text-xs font-normal text-zinc-500">min</span>
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
          <p className="text-xs text-zinc-500">Duolingo Check-Ins</p>
          <p className="text-2xl font-bold font-display text-zinc-900 mt-1 tabular-nums">
            {state.german.duolingoDates.length} <span className="text-xs font-normal text-zinc-500">days</span>
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
          <p className="text-xs text-zinc-500">Jan–Jun Roadmap</p>
          <p className="text-2xl font-bold font-display text-zinc-900 mt-1 tabular-nums">
            {roadmapPct}%{' '}
            <span className="text-xs font-normal text-zinc-500">
              ({metrics.germanCompletedMilestones}/{metrics.germanTotalMilestones})
            </span>
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 w-fit overflow-x-auto max-w-full">
        {(
          [
            ['tutor', 'Gemini German Tutor', MessageSquare],
            ['vocab', `Vocabulary Notebook (${state.german.vocab.length})`, BookMarked],
            ['practice', 'Speaking & Listening Log', Mic],
            ['roadmap', 'Jan–Jun Roadmap & Challenges', Headphones],
          ] as [GermanTab, string, React.ElementType][]
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id ? 'bg-white text-[#5B21B6] shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: GEMINI GERMAN TUTOR */}
      {tab === 'tutor' && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-zinc-100">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={tutorMode}
                onChange={(e) => setTutorMode(e.target.value as typeof tutorMode)}
                aria-label="Practice mode"
                className="rounded-lg border border-zinc-200 bg-[#FAFAFC] px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-[#6D28D9] focus:outline-none"
              >
                <option value="conversation">Short Conversation</option>
                <option value="qa">Beginner Q&amp;A</option>
                <option value="pronunciation">Pronunciation &amp; Vocab Drill</option>
              </select>

              <select
                value={tutorLevel}
                onChange={(e) => setTutorLevel(e.target.value as typeof tutorLevel)}
                aria-label="German level"
                className="rounded-lg border border-zinc-200 bg-[#FAFAFC] px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-[#6D28D9] focus:outline-none"
              >
                <option value="A1.1">A1.1 Starter</option>
                <option value="A1.2">A1.2 Everyday</option>
                <option value="A2">A2 Conversational Bridge</option>
              </select>

              <select
                value={focusMonthIdx}
                onChange={(e) => setFocusMonthIdx(Number(e.target.value))}
                aria-label="Roadmap topic"
                className="rounded-lg border border-zinc-200 bg-[#FAFAFC] px-3 py-1.5 text-xs font-medium text-zinc-800 focus:border-[#6D28D9] focus:outline-none max-w-xs"
              >
                {state.german.roadmap.map((r) => (
                  <option key={r.month} value={r.monthIndex}>
                    {r.month} — {r.focus}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  addGermanPracticeLog({
                    date: today,
                    type: 'Speaking',
                    minutes: 10,
                    topic: `Gemini Tutor (${tutorLevel} ${tutorMode})`,
                    confidence: 3,
                  })
                }
                className="px-3 py-1.5 rounded-lg bg-[#F5F3FF] text-xs font-semibold text-[#5B21B6] hover:bg-[#EDE9FE] cursor-pointer"
              >
                Log 10m Speaking (+10 XP)
              </button>
              {state.german.tutorHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearGermanTutorHistory}
                  className="px-3 py-1.5 rounded-lg border border-zinc-200 text-xs text-zinc-600 hover:bg-zinc-50 cursor-pointer"
                >
                  New Session
                </button>
              )}
            </div>
          </div>

          {/* Conversation Stream */}
          <div className="space-y-4 max-h-[460px] overflow-y-auto pr-1">
            {state.german.tutorHistory.length === 0 ? (
              <div className="py-10 text-center space-y-3">
                <p className="text-base font-semibold text-zinc-900">
                  Bereit für Deutsch, Faith?
                </p>
                <p className="text-sm text-zinc-500 max-w-md mx-auto">
                  Start a gentle practice round. Gemini will ask a beginner question in German, correct your reply in simple English, and share pronunciation tips.
                </p>
                <button
                  type="button"
                  disabled={tutorLoading}
                  onClick={() => void sendTutorTurn('')}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{tutorLoading ? 'Starting...' : 'Start German Practice'}</span>
                </button>
              </div>
            ) : (
              state.german.tutorHistory.map((turn) => (
                <div
                  key={turn.id}
                  className={`rounded-xl p-4 ${
                    turn.role === 'faith'
                      ? 'bg-[#6D28D9] text-white ml-8 sm:ml-20'
                      : 'bg-[#FAFAFC] border border-zinc-200/80 mr-4 sm:mr-12 space-y-3'
                  }`}
                >
                  <p className={`text-sm sm:text-base font-medium ${turn.role === 'faith' ? 'text-white' : 'text-zinc-900'}`}>
                    {turn.text}
                  </p>

                  {turn.englishTranslation && (
                    <p className="text-xs text-zinc-500">
                      English: {turn.englishTranslation}
                    </p>
                  )}

                  {turn.corrections && turn.corrections.length > 0 && (
                    <div className="rounded-lg bg-amber-50/80 border border-amber-200/70 p-3 space-y-1.5 text-xs">
                      <p className="font-semibold text-amber-950">Gentle Corrections</p>
                      {turn.corrections.map((c, idx) => (
                        <div key={idx} className="text-amber-900">
                          <span className="line-through opacity-75">{c.original}</span>{' '}
                          &rarr; <strong>{c.corrected}</strong> — {c.explanation}
                        </div>
                      ))}
                    </div>
                  )}

                  {turn.pronunciationTips && turn.pronunciationTips.length > 0 && (
                    <div className="text-xs text-zinc-600 space-y-1">
                      <p className="font-semibold text-zinc-800">Pronunciation Guide</p>
                      {turn.pronunciationTips.map((p, idx) => (
                        <p key={idx}>
                          <strong className="text-zinc-900">{p.word}</strong>: {p.guide}
                        </p>
                      ))}
                    </div>
                  )}

                  {turn.newVocabulary && turn.newVocabulary.length > 0 && (
                    <div className="pt-2 border-t border-zinc-200/70 space-y-2">
                      <p className="text-xs font-semibold text-zinc-700">Useful Vocabulary</p>
                      <div className="flex flex-wrap gap-2">
                        {turn.newVocabulary.map((w, idx) => {
                          const alreadySaved = savedVocabKeys[w.german];
                          return (
                            <div
                              key={idx}
                              className="flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                            >
                              <span>
                                <strong>{w.german}</strong> — {w.english}
                              </span>
                              <button
                                type="button"
                                disabled={alreadySaved}
                                onClick={() => handleSaveTutorWord(w)}
                                className="text-[#6D28D9] font-semibold hover:underline disabled:text-emerald-600 cursor-pointer"
                              >
                                {alreadySaved ? 'Saved' : '+ Notebook'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {turn.encouragement && (
                    <p className="text-xs text-[#5B21B6]">{turn.encouragement}</p>
                  )}
                </div>
              ))
            )}
          </div>

          {tutorError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {tutorError}
            </p>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendTutorTurn();
            }}
            className="flex gap-2 pt-2 border-t border-zinc-100"
          >
            <input
              type="text"
              value={tutorInput}
              onChange={(e) => setTutorInput(e.target.value)}
              placeholder="Reply in German (or mix German + English if you get stuck)..."
              className="flex-1 rounded-xl border border-zinc-200 px-4 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#6D28D9] focus:outline-none"
            />
            <button
              type="submit"
              disabled={tutorLoading || !tutorInput.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{tutorLoading ? '...' : 'Send'}</span>
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: VOCABULARY NOTEBOOK */}
      {tab === 'vocab' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAddVocab}
            className="lg:col-span-4 rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-3"
          >
            <h2 className="text-base font-semibold text-zinc-900">Add German Word or Phrase</h2>
            <input
              type="text"
              required
              value={newGerman}
              onChange={(e) => setNewGerman(e.target.value)}
              placeholder="German word / phrase *"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
            <input
              type="text"
              required
              value={newEnglish}
              onChange={(e) => setNewEnglish(e.target.value)}
              placeholder="English meaning *"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
            <input
              type="text"
              value={newExample}
              onChange={(e) => setNewExample(e.target.value)}
              placeholder="Example sentence"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
            <input
              type="text"
              value={newPron}
              onChange={(e) => setNewPron(e.target.value)}
              placeholder="Pronunciation note (e.g. ikh HY-seh)"
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
            >
              Save to Notebook
            </button>
          </form>

          <div className="lg:col-span-8 rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={vocabSearch}
                onChange={(e) => setVocabSearch(e.target.value)}
                placeholder="Search German words, meanings, or examples..."
                className="w-full rounded-lg border border-zinc-200 pl-9 pr-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            <div className="divide-y divide-zinc-100">
              {filteredVocab.length === 0 ? (
                <p className="py-8 text-sm text-zinc-500 text-center">No matching vocabulary entries.</p>
              ) : (
                filteredVocab.map((item) => (
                  <div key={item.id} className="py-3.5 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-zinc-900">
                        {item.german}{' '}
                        <span className="font-normal text-zinc-500">— {item.english}</span>
                      </p>
                      {item.example && (
                        <p className="text-xs text-zinc-600">Example: {item.example}</p>
                      )}
                      {item.pronunciation && (
                        <p className="text-xs text-[#5B21B6] font-mono">
                          Pronunciation: {item.pronunciation}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateGermanVocab(item.id, { mastered: !item.mastered })}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          item.mastered
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-zinc-100 text-zinc-600 hover:bg-[#F5F3FF]'
                        }`}
                      >
                        {item.mastered ? 'Mastered' : 'Practising'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGermanVocab(item.id)}
                        className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete word"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SPEAKING & LISTENING LOG */}
      {tab === 'practice' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleLogPractice}
            className="lg:col-span-5 rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-4"
          >
            <div>
              <h2 className="text-base font-semibold text-zinc-900">Log Speaking or Listening (+10 XP)</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Track real comprehension and spoken output alongside Duolingo.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(['Speaking', 'Listening'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setLogType(t)}
                  className={`py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    logType === t
                      ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:bg-[#F5F3FF]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Minutes</label>
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={logMinutes}
                  onChange={(e) => setLogMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Confidence (1–5)</label>
                <select
                  value={logConfidence}
                  onChange={(e) => setLogConfidence(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
                  className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
                >
                  <option value={1}>1 — Very tricky</option>
                  <option value={2}>2 — Needed lots of help</option>
                  <option value={3}>3 — Getting comfortable</option>
                  <option value={4}>4 — Felt smooth</option>
                  <option value={5}>5 — Confident!</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Topic / Source *</label>
              <input
                type="text"
                required
                value={logTopic}
                onChange={(e) => setLogTopic(e.target.value)}
                placeholder="e.g., Slow German podcast Ep 1, or introducing myself aloud"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">Takeaway / Tricky sounds</label>
              <textarea
                rows={2}
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
            >
              Log Practice Session
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-zinc-200/80 bg-white p-5">
            <h2 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
              Practice History ({state.german.practiceLogs.length})
            </h2>
            {state.german.practiceLogs.length === 0 ? (
              <p className="py-10 text-sm text-zinc-500 text-center">
                No speaking or listening sessions logged yet. Even 5 minutes of speaking out loud counts!
              </p>
            ) : (
              <div className="divide-y divide-zinc-100 mt-2">
                {state.german.practiceLogs.map((log) => (
                  <div key={log.id} className="py-3.5">
                    <p className="text-sm font-semibold text-zinc-900">{log.topic}</p>
                    <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
                      {log.type} · {log.minutes} min · Confidence {log.confidence}/5 · {log.date}
                    </p>
                    {log.notes && <p className="text-xs text-zinc-600 mt-1">{log.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: ROADMAP & WEEKLY CHALLENGES */}
      {tab === 'roadmap' && (
        <div className="space-y-6">
          {/* Weekly Challenges */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-3">
            <h2 className="text-base font-semibold text-zinc-900">Weekly German Challenges</h2>
            <div className="divide-y divide-zinc-100">
              {state.german.weeklyChallenges.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => toggleGermanChallenge(ch.id)}
                  className="w-full py-2.5 flex items-center gap-3 text-left cursor-pointer"
                >
                  {ch.completed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-300 shrink-0" />
                  )}
                  <span className={`text-sm ${ch.completed ? 'line-through text-zinc-400' : 'text-zinc-800'}`}>
                    {ch.title}
                  </span>
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newChallenge.trim()) return;
                addGermanChallenge(newChallenge.trim());
                setNewChallenge('');
              }}
              className="flex gap-2 pt-2"
            >
              <input
                type="text"
                value={newChallenge}
                onChange={(e) => setNewChallenge(e.target.value)}
                placeholder="Add a weekly speaking or listening challenge..."
                className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-[#6D28D9] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white hover:bg-zinc-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* 6-Month Roadmap Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {state.german.roadmap.map((month) => {
              const done = month.milestones.filter((m) => m.completed).length;
              return (
                <div key={month.month} className="rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-base font-bold text-zinc-900">{month.month}</h3>
                    <span className="text-xs font-mono tabular-nums text-[#6D28D9]">
                      {done}/{month.milestones.length} done
                    </span>
                  </div>
                  <p className="text-xs text-zinc-600">{month.focus}</p>
                  <div className="space-y-2 pt-1">
                    {month.milestones.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleGermanMilestone(month.monthIndex, m.id)}
                        className="w-full flex items-start gap-2.5 text-left text-sm cursor-pointer"
                      >
                        {m.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-zinc-300 shrink-0 mt-0.5" />
                        )}
                        <span className={m.completed ? 'line-through text-zinc-400' : 'text-zinc-800'}>
                          {m.label}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-zinc-100">
                    <label className="block text-[11px] font-medium text-zinc-500 mb-1">
                      Monthly Progress Review
                    </label>
                    <textarea
                      rows={2}
                      value={month.monthlyReview}
                      onChange={(e) => updateGermanMonthReview(month.monthIndex, e.target.value)}
                      placeholder="What felt easier this month? What still needs speaking practice?"
                      className="w-full rounded-lg border border-zinc-200 bg-[#FAFAFC] px-3 py-2 text-xs text-zinc-800 focus:border-[#6D28D9] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
