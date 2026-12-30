import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO } from '../data/initialState';
import {
  CONTENT_PILLARS,
  CONTENT_STAGES,
  type CalendarVideo,
  type ContentPillar,
  type ContentStage,
  type PlatformKey,
  type PlatformPubStatus,
} from '../types';

type CalendarMode = 'week' | 'month' | 'day';
const PUB_STATUSES: PlatformPubStatus[] = ['Not Planned', 'Draft', 'Scheduled', 'Published'];
const PLATFORMS: { key: PlatformKey; label: string }[] = [
  { key: 'tiktok', label: 'TikTok' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'linkedin', label: 'LinkedIn' },
];

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const ContentCalendarView: React.FC = () => {
  const { state, metrics, addCalendarVideo, updateCalendarVideo, deleteCalendarVideo } = useWorkspace();

  const [mode, setMode] = useState<CalendarMode>('week');
  const [cursorDate, setCursorDate] = useState<string>(getTodayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<{
    title: string;
    publishDate: string;
    series: string;
    pillar: ContentPillar;
    stage: ContentStage;
    notes: string;
    tiktok: PlatformPubStatus;
    instagram: PlatformPubStatus;
    linkedin: PlatformPubStatus;
  }>({
    title: '',
    publishDate: getTodayISO(),
    series: state.contentSeries[0] ?? 'Tech Radar',
    pillar: CONTENT_PILLARS[0],
    stage: 'SCHEDULED',
    notes: '',
    tiktok: 'Scheduled',
    instagram: 'Draft',
    linkedin: 'Not Planned',
  });

  const cursorObj = useMemo(() => parseISO(cursorDate), [cursorDate]);

  const navigate = (direction: -1 | 1) => {
    const next = new Date(cursorObj);
    if (mode === 'month') next.setMonth(next.getMonth() + direction);
    else if (mode === 'week') next.setDate(next.getDate() + direction * 7);
    else next.setDate(next.getDate() + direction);
    setCursorDate(toISODate(next));
  };

  const monthCells = useMemo(() => {
    const year = cursorObj.getFullYear();
    const month = cursorObj.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const gridStart = new Date(year, month, 1 - startOffset);
    const cells: { iso: string; dayNum: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart);
      d.setDate(gridStart.getDate() + i);
      cells.push({
        iso: toISODate(d),
        dayNum: d.getDate(),
        inMonth: d.getMonth() === month,
      });
    }
    return cells;
  }, [cursorObj]);

  const weekDays = useMemo(() => {
    const startOffset = (cursorObj.getDay() + 6) % 7;
    const monday = new Date(cursorObj);
    monday.setDate(cursorObj.getDate() - startOffset);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      return {
        iso: toISODate(d),
        label: new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(d),
      };
    });
  }, [cursorObj]);

  const videosByDate = useMemo(() => {
    const map: Record<string, CalendarVideo[]> = {};
    for (const v of state.calendarVideos) {
      if (!map[v.publishDate]) map[v.publishDate] = [];
      map[v.publishDate].push(v);
    }
    return map;
  }, [state.calendarVideos]);

  const isDateInExam = (iso: string) =>
    state.academicPeriods.some((p) => iso >= p.startDate && iso <= p.endDate);

  const openScheduleModal = (dateStr?: string) => {
    setEditingId(null);
    setForm({
      title: '',
      publishDate: dateStr ?? cursorDate,
      series: state.contentSeries[0] ?? 'Tech Radar',
      pillar: CONTENT_PILLARS[0],
      stage: 'SCHEDULED',
      notes: '',
      tiktok: 'Scheduled',
      instagram: 'Draft',
      linkedin: 'Not Planned',
    });
    setModalOpen(true);
  };

  const openEditModal = (video: CalendarVideo) => {
    setEditingId(video.id);
    setForm({
      title: video.title,
      publishDate: video.publishDate,
      series: video.series,
      pillar: video.pillar,
      stage: video.stage,
      notes: video.notes,
      tiktok: video.platforms.tiktok.status,
      instagram: video.platforms.instagram.status,
      linkedin: video.platforms.linkedin.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      publishDate: form.publishDate,
      series: form.series,
      pillar: form.pillar,
      stage: form.stage,
      notes: form.notes.trim(),
      platforms: {
        tiktok: { status: form.tiktok, scheduledDate: form.publishDate },
        instagram: { status: form.instagram, scheduledDate: form.publishDate },
        linkedin: { status: form.linkedin, scheduledDate: form.publishDate },
      },
    };
    if (editingId) {
      updateCalendarVideo(editingId, payload);
    } else {
      addCalendarVideo(payload);
    }
    setModalOpen(false);
  };

  const updatePlatformStatus = (video: CalendarVideo, platform: PlatformKey, status: PlatformPubStatus) => {
    const nextPlatforms = {
      ...video.platforms,
      [platform]: { ...video.platforms[platform], status },
    };
    const anyPublished = Object.values(nextPlatforms).some((p) => p.status === 'Published');
    updateCalendarVideo(video.id, {
      platforms: nextPlatforms,
      stage: anyPublished ? 'PUBLISHED' : video.stage,
    });
  };

  const headerTitle =
    mode === 'month'
      ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric' }).format(cursorObj)
      : mode === 'week'
        ? `Week of ${weekDays[0]?.label}`
        : new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(cursorObj);

  const todayISO = getTodayISO();

  const renderVideoCard = (video: CalendarVideo) => (
    <div key={video.id} className="rounded-xl border border-zinc-200/80 bg-white p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-zinc-900">{video.title}</p>
          <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
            {video.publishDate} · {video.series} · {video.stage}
            {video.isSample ? ' · Sample' : ''}
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => openEditModal(video)}
            className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
            aria-label="Edit video"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => deleteCalendarVideo(video.id)}
            className="p-1.5 text-zinc-300 hover:text-rose-600 rounded-lg cursor-pointer"
            aria-label="Delete video"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Simple Per-Platform Status Selectors */}
      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-zinc-100">
        {PLATFORMS.map(({ key, label }) => (
          <div key={key}>
            <label className="block text-[11px] text-zinc-400 mb-1">{label}</label>
            <select
              value={video.platforms[key].status}
              onChange={(e) =>
                updatePlatformStatus(video, key, e.target.value as PlatformPubStatus)
              }
              aria-label={`${label} status for ${video.title}`}
              className={`w-full rounded-lg border px-2 py-1 text-xs font-medium focus:outline-none ${
                video.platforms[key].status === 'Published'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : video.platforms[key].status === 'Scheduled'
                    ? 'border-[#C4B5FD] bg-[#F5F3FF] text-[#5B21B6]'
                    : 'border-zinc-200 bg-white text-zinc-700'
              }`}
            >
              {PUB_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );

  const weekVideos = useMemo(() => {
    const start = weekDays[0]?.iso ?? '';
    const end = weekDays[6]?.iso ?? '';
    return state.calendarVideos
      .filter((v) => v.publishDate >= start && v.publishDate <= end)
      .sort((a, b) => a.publishDate.localeCompare(b.publishDate));
  }, [state.calendarVideos, weekDays]);

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Content Calendar</h1>
          <p className="text-xs text-zinc-500 mt-1 tabular-nums">
            Target {state.profile.weeklyVideoTarget} original videos/week · {metrics.publishedVideos2027}/{state.profile.videoGoalMin}+ published in 2027
          </p>
        </div>
        <button
          type="button"
          onClick={() => openScheduleModal()}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Schedule Video</span>
        </button>
      </div>

      {/* Simple Navigation & View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            aria-label="Previous"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursorDate(todayISO)}
            className="px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-700 cursor-pointer"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => navigate(1)}
            className="p-1.5 rounded-lg border border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            aria-label="Next"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="ml-2 text-sm font-semibold text-zinc-900">{headerTitle}</span>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100">
          {(['week', 'month', 'day'] as CalendarMode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`px-3 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                mode === m ? 'bg-white text-[#5B21B6] shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* WEEK VIEW (Default — calm & scannable) */}
      {mode === 'week' && (
        <div className="space-y-4">
          <div className="grid grid-cols-7 gap-1.5">
            {weekDays.map((day) => {
              const count = (videosByDate[day.iso] ?? []).length;
              const inExam = isDateInExam(day.iso);
              return (
                <button
                  key={day.iso}
                  type="button"
                  onClick={() => {
                    setCursorDate(day.iso);
                    setMode('day');
                  }}
                  className={`rounded-xl border p-2.5 text-center transition-colors cursor-pointer ${
                    day.iso === todayISO
                      ? 'border-[#C4B5FD] bg-[#F5F3FF]'
                      : inExam
                        ? 'border-amber-200 bg-amber-50/40'
                        : 'border-zinc-200/70 bg-white hover:bg-zinc-50'
                  }`}
                >
                  <p className="text-[11px] text-zinc-500">{day.label.split(' ')[0]}</p>
                  <p className="text-sm font-semibold font-mono text-zinc-900 mt-0.5">
                    {day.label.split(' ')[1]}
                  </p>
                  <p className="text-[10px] text-[#6D28D9] mt-1 tabular-nums">
                    {count > 0 ? `${count} vid` : '—'}
                  </p>
                </button>
              );
            })}
          </div>

          {weekVideos.length === 0 ? (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-10 text-center space-y-3">
              <p className="text-sm text-zinc-600">No videos planned for this week yet.</p>
              <button
                type="button"
                onClick={() => openScheduleModal()}
                className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                + Schedule your first video for this week
              </button>
            </div>
          ) : (
            <div className="space-y-3">{weekVideos.map(renderVideoCard)}</div>
          )}
        </div>
      )}

      {/* MONTH VIEW */}
      {mode === 'month' && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white overflow-hidden">
          <div className="grid grid-cols-7 border-b border-zinc-100 bg-[#FAFAFC] text-xs font-medium text-zinc-500">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="px-2 py-2 text-center">
                {d}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-zinc-100">
            {monthCells.map((cell) => {
              const items = videosByDate[cell.iso] ?? [];
              const inExam = isDateInExam(cell.iso);
              const isToday = cell.iso === todayISO;
              return (
                <div
                  key={cell.iso}
                  className={`min-h-[84px] p-1.5 flex flex-col justify-between ${
                    !cell.inMonth ? 'bg-zinc-50/60 text-zinc-400' : inExam ? 'bg-amber-50/35' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setCursorDate(cell.iso);
                        setMode('day');
                      }}
                      className={`text-xs font-mono w-6 h-6 rounded-full flex items-center justify-center cursor-pointer ${
                        isToday ? 'bg-[#6D28D9] text-white font-semibold' : 'hover:bg-zinc-100'
                      }`}
                    >
                      {cell.dayNum}
                    </button>
                    {inExam && <GraduationCap className="w-3 h-3 text-amber-600" />}
                  </div>
                  <div className="space-y-1 mt-1">
                    {items.map((vid) => (
                      <button
                        key={vid.id}
                        type="button"
                        onClick={() => openEditModal(vid)}
                        className="w-full text-left rounded bg-[#F5F3FF] px-1.5 py-0.5 text-[10px] font-medium text-[#4C1D95] truncate cursor-pointer"
                      >
                        {vid.title}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* DAY VIEW */}
      {mode === 'day' && (
        <div className="space-y-3">
          {isDateInExam(cursorDate) && (
            <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
              Exam period day — keep content lightweight and prioritise study &amp; rest.
            </p>
          )}
          {(videosByDate[cursorDate] ?? []).length === 0 ? (
            <div className="rounded-2xl border border-zinc-200/80 bg-white p-10 text-center space-y-2">
              <p className="text-sm text-zinc-500">Nothing scheduled on {cursorDate}.</p>
              <button
                type="button"
                onClick={() => openScheduleModal(cursorDate)}
                className="text-xs font-semibold text-[#6D28D9] hover:underline cursor-pointer"
              >
                + Schedule a video on this day
              </button>
            </div>
          ) : (
            (videosByDate[cursorDate] ?? []).map(renderVideoCard)
          )}
        </div>
      )}

      {/* Schedule / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h2 className="text-base font-bold text-zinc-900">
                {editingId ? 'Edit Scheduled Video' : 'Schedule Original Video'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Original video title *"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={form.publishDate}
                    onChange={(e) => setForm((f) => ({ ...f, publishDate: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Series</label>
                  <select
                    value={form.series}
                    onChange={(e) => setForm((f) => ({ ...f, series: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {state.contentSeries.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Stage</label>
                  <select
                    value={form.stage}
                    onChange={(e) => setForm((f) => ({ ...f, stage: e.target.value as ContentStage }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {CONTENT_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Pillar</label>
                  <select
                    value={form.pillar}
                    onChange={(e) => setForm((f) => ({ ...f, pillar: e.target.value as ContentPillar }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {CONTENT_PILLARS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1">
                {PLATFORMS.map(({ key, label }) => (
                  <div key={key}>
                    <label className="block text-[11px] text-zinc-500 mb-1">{label}</label>
                    <select
                      value={form[key]}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, [key]: e.target.value as PlatformPubStatus }))
                      }
                      className="w-full rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-xs"
                    >
                      {PUB_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-200 text-xs font-medium text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#6D28D9] text-xs font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
