import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Link2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO } from '../data/initialState';
import { requestMonthlyReportInsights } from '../lib/geminiClient';
import type { PlatformKey } from '../types';

type GrowthTab = PlatformKey | 'monthly-report';

const PLATFORM_META: Record<PlatformKey, { label: string; color: string }> = {
  tiktok: { label: 'TikTok', color: '#6D28D9' },
  instagram: { label: 'Instagram', color: '#9333EA' },
  linkedin: { label: 'LinkedIn', color: '#4C1D95' },
};

const MONTHS_2027 = [
  '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06',
  '2027-07', '2027-08', '2027-09', '2027-10', '2027-11', '2027-12',
];

export const GrowthTrackerView: React.FC = () => {
  const { state, addGrowthEntry, deleteGrowthEntry, saveMonthlyReport } = useWorkspace();

  const [activeTab, setActiveTab] = useState<GrowthTab>('tiktok');
  const today = getTodayISO();

  // Manual entry form
  const [entryDate, setEntryDate] = useState(today);
  const [followers, setFollowers] = useState('');
  const [views, setViews] = useState('0');
  const [likes, setLikes] = useState('0');
  const [comments, setComments] = useState('0');
  const [shares, setShares] = useState('0');
  const [videosPublished, setVideosPublished] = useState('0');
  const [notes, setNotes] = useState('');

  // Monthly report state
  const [selectedMonth, setSelectedMonth] = useState('2027-01');
  const savedReport = state.monthlyReports[selectedMonth];
  const [performedWell, setPerformedWell] = useState(savedReport?.whatPerformedWell ?? '');
  const [didNotPerform, setDidNotPerform] = useState(savedReport?.whatDidNotPerformWell ?? '');
  const [lessons, setLessons] = useState(savedReport?.lessonsLearned ?? '');
  const [suggestions, setSuggestions] = useState(savedReport?.nextMonthSuggestions ?? '');
  const [aiReportLoading, setAiReportLoading] = useState(false);
  const [aiReportError, setAiReportError] = useState<string | null>(null);

  const handleSelectMonth = (monthKey: string) => {
    setSelectedMonth(monthKey);
    const existing = state.monthlyReports[monthKey];
    setPerformedWell(existing?.whatPerformedWell ?? '');
    setDidNotPerform(existing?.whatDidNotPerformWell ?? '');
    setLessons(existing?.lessonsLearned ?? '');
    setSuggestions(existing?.nextMonthSuggestions ?? '');
    setAiReportError(null);
  };

  const currentPlatform: PlatformKey = activeTab === 'monthly-report' ? 'tiktok' : activeTab;
  const targetStats = state.profile.followerTargets[currentPlatform];
  const platformEntries = useMemo(
    () =>
      state.growthEntries
        .filter((e) => e.platform === currentPlatform)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.growthEntries, currentPlatform],
  );

  const totals = useMemo(() => {
    return platformEntries.reduce(
      (acc, e) => ({
        views: acc.views + e.views,
        likes: acc.likes + e.likes,
        comments: acc.comments + e.comments,
        shares: acc.shares + e.shares,
        videos: acc.videos + e.videosPublished,
      }),
      { views: 0, likes: 0, comments: 0, shares: 0, videos: 0 },
    );
  }, [platformEntries]);

  const followerPct = Math.min(
    100,
    Math.round((targetStats.current / Math.max(1, targetStats.target)) * 100),
  );
  const netGrowth = targetStats.current - targetStats.starting;

  const handleAddSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedFollowers = Number(followers);
    if (!Number.isFinite(parsedFollowers) || parsedFollowers < 0) return;

    addGrowthEntry({
      platform: currentPlatform,
      date: entryDate,
      followers: Math.round(parsedFollowers),
      views: Math.max(0, Math.round(Number(views) || 0)),
      likes: Math.max(0, Math.round(Number(likes) || 0)),
      comments: Math.max(0, Math.round(Number(comments) || 0)),
      shares: Math.max(0, Math.round(Number(shares) || 0)),
      videosPublished: Math.max(0, Math.round(Number(videosPublished) || 0)),
      notes: notes.trim() || undefined,
    });
    setFollowers('');
    setViews('0');
    setLikes('0');
    setComments('0');
    setShares('0');
    setVideosPublished('0');
    setNotes('');
  };

  const monthVideos = useMemo(
    () =>
      state.calendarVideos.filter(
        (v) => !v.isSample && v.publishDate.startsWith(selectedMonth) && v.stage === 'PUBLISHED',
      ),
    [state.calendarVideos, selectedMonth],
  );

  const handleGenerateReportInsights = async () => {
    setAiReportLoading(true);
    setAiReportError(null);
    try {
      const res = await requestMonthlyReportInsights({
        monthLabel: selectedMonth,
        data: {
          followerTargets: state.profile.followerTargets,
          monthVideosPublished: monthVideos.map((v) => ({ title: v.title, series: v.series })),
          whatPerformedWell: performedWell,
          whatDidNotPerformWell: didNotPerform,
          lessonsLearned: lessons,
        },
      });
      setSuggestions(res.suggestions);
    } catch (err) {
      setAiReportError(err instanceof Error ? err.message : 'Could not reach Gemini right now.');
    } finally {
      setAiReportLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Growth Tracker</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Honest, manually verified analytics for TikTok, Instagram, and LinkedIn on your journey to 5,000 followers each.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 overflow-x-auto">
          {(
            [
              ['tiktok', 'TikTok'],
              ['instagram', 'Instagram'],
              ['linkedin', 'LinkedIn'],
              ['monthly-report', 'Monthly Report'],
            ] as [GrowthTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === id ? 'bg-white text-[#5B21B6] shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Platform Dashboard View */}
      {activeTab !== 'monthly-report' ? (
        <div className="space-y-6">
          {/* Progress Banner */}
          <div className="rounded-2xl border border-zinc-200/80 bg-white p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <p className="text-xs text-zinc-500">
                  {PLATFORM_META[currentPlatform].label} 2027 Goal Progress
                </p>
                <div className="mt-1 flex items-baseline gap-3">
                  <span className="text-3xl font-bold font-display text-zinc-900 tabular-nums">
                    {targetStats.current.toLocaleString()}
                  </span>
                  <span className="text-sm text-zinc-500 tabular-nums">
                    / {targetStats.target.toLocaleString()} followers ({followerPct}%)
                  </span>
                </div>
              </div>
              <div className="text-right text-xs text-zinc-500 tabular-nums">
                <p>Started at {targetStats.starting.toLocaleString()}</p>
                <p className="font-semibold text-[#5B21B6] mt-0.5">
                  {netGrowth >= 0 ? `+${netGrowth.toLocaleString()}` : netGrowth.toLocaleString()} net change
                </p>
              </div>
            </div>
            <div className="mt-4 h-2.5 w-full rounded-full bg-zinc-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#6D28D9] transition-all duration-300"
                style={{ width: `${followerPct}%` }}
              />
            </div>

            <div className="mt-5 pt-5 border-t border-zinc-100 grid grid-cols-2 sm:grid-cols-5 gap-4 text-sm tabular-nums">
              <div>
                <p className="text-xs text-zinc-500">Total Views</p>
                <p className="font-mono font-semibold text-zinc-900 mt-0.5">{totals.views.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Total Likes</p>
                <p className="font-mono font-semibold text-zinc-900 mt-0.5">{totals.likes.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Comments</p>
                <p className="font-mono font-semibold text-zinc-900 mt-0.5">{totals.comments.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Shares</p>
                <p className="font-mono font-semibold text-zinc-900 mt-0.5">{totals.shares.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Videos Logged</p>
                <p className="font-mono font-semibold text-zinc-900 mt-0.5">{totals.videos.toLocaleString()}</p>
              </div>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
              <h2 className="text-sm font-semibold text-zinc-900 mb-4">
                {PLATFORM_META[currentPlatform].label} Follower Trend
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={platformEntries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F4F5" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717A' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#71717A' }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="followers"
                      stroke={PLATFORM_META[currentPlatform].color}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: PLATFORM_META[currentPlatform].color }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
              <h2 className="text-sm font-semibold text-zinc-900 mb-4">
                Engagement Breakdown (Likes, Comments, Shares)
              </h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={platformEntries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#F4F4F5" />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#71717A' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#71717A' }} />
                    <Tooltip />
                    <Bar dataKey="likes" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="comments" fill="#A78BFA" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="shares" fill="#DDD6FE" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Manual Entry + Connected Accounts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddSnapshot}
              className="lg:col-span-5 rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-3"
            >
              <h2 className="text-base font-semibold text-zinc-900">
                Log {PLATFORM_META[currentPlatform].label} Snapshot
              </h2>
              <p className="text-xs text-zinc-500">
                Enter your real numbers from {PLATFORM_META[currentPlatform].label} Insights.
              </p>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs font-mono focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Followers *</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={followers}
                    onChange={(e) => setFollowers(e.target.value)}
                    placeholder={String(targetStats.current)}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs font-mono focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  ['Views', views, setViews],
                  ['Likes', likes, setLikes],
                  ['Comments', comments, setComments],
                  ['Shares', shares, setShares],
                  ['Videos', videosPublished, setVideosPublished],
                ].map(([label, val, setter]) => (
                  <div key={label as string}>
                    <label className="block text-[11px] font-medium text-zinc-600 mb-1">
                      {label as string}
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={val as string}
                      onChange={(e) => (setter as React.Dispatch<React.SetStateAction<string>>)(e.target.value)}
                      className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono focus:border-[#6D28D9] focus:outline-none"
                    />
                  </div>
                ))}
              </div>

              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional note (e.g. 'Tech Hacks reel brought 85 new followers')"
                className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-xs focus:border-[#6D28D9] focus:outline-none"
              />

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Save Real Metrics</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              {/* Logged Entries Table */}
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-5">
                <h2 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
                  Logged {PLATFORM_META[currentPlatform].label} History
                </h2>
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-zinc-100 text-zinc-500">
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 px-2 text-right">Followers</th>
                        <th className="py-2 px-2 text-right">Views</th>
                        <th className="py-2 px-2 text-right">Likes</th>
                        <th className="py-2 px-2 text-right">Videos</th>
                        <th className="py-2 pl-2 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {[...platformEntries].reverse().map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-2.5 pr-3 font-mono text-zinc-700">
                            {entry.date}
                            {entry.notes && (
                              <span className="block font-sans text-[11px] text-zinc-400">
                                {entry.notes}
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono font-semibold text-zinc-900">
                            {entry.followers.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-zinc-600">
                            {entry.views.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-zinc-600">
                            {entry.likes.toLocaleString()}
                          </td>
                          <td className="py-2.5 px-2 text-right font-mono text-zinc-600">
                            {entry.videosPublished}
                          </td>
                          <td className="py-2.5 pl-2 text-right">
                            <button
                              type="button"
                              onClick={() => deleteGrowthEntry(entry.id)}
                              className="p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                              aria-label="Delete entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Honest Connected Accounts Card */}
              <div className="rounded-2xl border border-zinc-200/80 bg-white p-5 flex items-start gap-3">
                <Link2 className="w-5 h-5 text-[#6D28D9] shrink-0 mt-0.5" />
                <div className="text-xs text-zinc-600 leading-relaxed">
                  <p className="text-sm font-semibold text-zinc-900">
                    Connected Social Accounts · Manual Tracking Active
                  </p>
                  <p className="mt-1">
                    Official TikTok, Instagram Graph, and LinkedIn Creator APIs require registered developer OAuth apps and platform review. This workspace never asks for your passwords and never fakes account sync — manual snapshots keep your numbers 100% accurate and private.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* MONTHLY REPORT VIEW */
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-zinc-100">
            <div>
              <h2 className="text-lg font-semibold text-zinc-900">2027 Monthly Growth Report</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Review what you actually shipped, what resonated, and what to adjust next month.
              </p>
            </div>
            <select
              value={selectedMonth}
              onChange={(e) => handleSelectMonth(e.target.value)}
              aria-label="Select 2027 month"
              className="rounded-lg border border-zinc-200 bg-[#FAFAFC] px-3 py-2 text-sm font-mono text-zinc-800 focus:border-[#6D28D9] focus:outline-none"
            >
              {MONTHS_2027.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          {/* Published this month */}
          <div className="rounded-xl bg-[#FAFAFC] border border-zinc-100 p-4">
            <p className="text-xs font-semibold text-zinc-700">
              Published Original Videos in {selectedMonth} ({monthVideos.length})
            </p>
            {monthVideos.length === 0 ? (
              <p className="text-xs text-zinc-500 mt-1">
                No original videos marked Published in {selectedMonth} yet.
              </p>
            ) : (
              <ul className="mt-2 space-y-1 text-sm text-zinc-800 list-disc list-inside">
                {monthVideos.map((v) => (
                  <li key={v.id}>
                    {v.title} <span className="text-xs text-zinc-500">({v.series})</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                What performed well
              </label>
              <textarea
                rows={4}
                value={performedWell}
                onChange={(e) => setPerformedWell(e.target.value)}
                placeholder="Which hooks, topics, or series sparked real comments, saves, or shares?"
                className="w-full rounded-lg border border-zinc-200 p-3 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                What did not perform well
              </label>
              <textarea
                rows={4}
                value={didNotPerform}
                onChange={(e) => setDidNotPerform(e.target.value)}
                placeholder="Be honest and objective — pacing, unclear hook, or rushed upload?"
                className="w-full rounded-lg border border-zinc-200 p-3 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Lessons learned
              </label>
              <textarea
                rows={4}
                value={lessons}
                onChange={(e) => setLessons(e.target.value)}
                placeholder="What did you learn about your workflow, voice, or audience?"
                className="w-full rounded-lg border border-zinc-200 p-3 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-zinc-700">
                  Suggestions for next month
                </label>
                <button
                  type="button"
                  disabled={aiReportLoading}
                  onClick={() => void handleGenerateReportInsights()}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#6D28D9] hover:text-[#5B21B6] disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{aiReportLoading ? 'Thinking...' : 'Draft with Gemini'}</span>
                </button>
              </div>
              <textarea
                rows={4}
                value={suggestions}
                onChange={(e) => setSuggestions(e.target.value)}
                placeholder="Practical experiments to try next month..."
                className="w-full rounded-lg border border-zinc-200 p-3 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
            </div>
          </div>

          {aiReportError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {aiReportError}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                saveMonthlyReport(selectedMonth, {
                  whatPerformedWell: performedWell,
                  whatDidNotPerformWell: didNotPerform,
                  lessonsLearned: lessons,
                  nextMonthSuggestions: suggestions,
                })
              }
              className="px-5 py-2.5 rounded-xl bg-[#6D28D9] text-sm font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
            >
              Save Monthly Report
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
