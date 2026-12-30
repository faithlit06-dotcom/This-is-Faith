import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  ExternalLink,
  FileEdit,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  CONTENT_PILLARS,
  CONTENT_STAGES,
  type ContentPillar,
  type ContentStage,
  type IdeaItem,
  type PriorityLevel,
} from '../types';

function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface IdeaFormState {
  title: string;
  description: string;
  pillar: ContentPillar;
  series: string;
  priority: PriorityLevel;
  linksText: string;
  notes: string;
  status: ContentStage;
  isFavorite: boolean;
}

export const IdeaBankView: React.FC = () => {
  const {
    state,
    addIdea,
    updateIdea,
    deleteIdea,
    convertIdeaToScript,
    scheduleIdeaToCalendar,
    clearSampleData,
  } = useWorkspace();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickSeries, setQuickSeries] = useState(state.contentSeries[0] ?? 'Tech Radar');

  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState('');
  const [pillarFilter, setPillarFilter] = useState<string>('ALL');
  const [seriesFilter, setSeriesFilter] = useState<string>('ALL');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<IdeaFormState>({
    title: '',
    description: '',
    pillar: CONTENT_PILLARS[0],
    series: state.contentSeries[0] ?? 'Tech Radar',
    priority: 'Medium',
    linksText: '',
    notes: '',
    status: 'IDEA',
    isFavorite: false,
  });

  const hasSamples = state.ideas.some((i) => i.isSample);
  const activeFilterCount =
    (pillarFilter !== 'ALL' ? 1 : 0) +
    (seriesFilter !== 'ALL' ? 1 : 0) +
    (stageFilter !== 'ALL' ? 1 : 0) +
    (favoritesOnly ? 1 : 0) +
    (search.trim() ? 1 : 0);

  const filteredIdeas = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.ideas.filter((idea) => {
      if (favoritesOnly && !idea.isFavorite) return false;
      if (pillarFilter !== 'ALL' && idea.pillar !== pillarFilter) return false;
      if (seriesFilter !== 'ALL' && idea.series !== seriesFilter) return false;
      if (stageFilter !== 'ALL' && idea.status !== stageFilter) return false;
      if (!q) return true;
      return (
        idea.title.toLowerCase().includes(q) ||
        idea.description.toLowerCase().includes(q) ||
        idea.series.toLowerCase().includes(q) ||
        idea.notes.toLowerCase().includes(q)
      );
    });
  }, [state.ideas, search, pillarFilter, seriesFilter, stageFilter, favoritesOnly]);

  const handleQuickCapture = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    addIdea({
      title: trimmed,
      description: '',
      pillar: CONTENT_PILLARS[0],
      series: quickSeries,
      priority: 'Medium',
      referenceLinks: [],
      notes: '',
      status: 'IDEA',
      isFavorite: false,
    });
    setQuickTitle('');
  };

  const openEditModal = (idea: IdeaItem) => {
    setEditingId(idea.id);
    setFormError(null);
    setForm({
      title: idea.title,
      description: idea.description,
      pillar: idea.pillar,
      series: idea.series,
      priority: idea.priority,
      linksText: idea.referenceLinks.join('\n'),
      notes: idea.notes,
      status: idea.status,
      isFavorite: idea.isFavorite,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setFormError('Give your idea a title first.');
      return;
    }

    const parsedLinks = form.linksText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const invalidLink = parsedLinks.find((l) => !isSafeHttpUrl(l));
    if (invalidLink) {
      setFormError(`Links must start with https:// or http:// ("${invalidLink}").`);
      return;
    }

    const payload = {
      title: trimmedTitle,
      description: form.description.trim(),
      pillar: form.pillar,
      series: form.series,
      priority: form.priority,
      referenceLinks: parsedLinks,
      notes: form.notes.trim(),
      status: form.status,
      isFavorite: form.isFavorite,
    };

    if (editingId) {
      updateIdea(editingId, payload);
    } else {
      addIdea(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Idea Bank</h1>
          <p className="text-xs text-zinc-500 mt-1">
            January direction: book-inspired lessons, reading habits, vocabulary, and reflections.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {hasSamples && (
            <button
              type="button"
              onClick={clearSampleData}
              className="text-xs text-zinc-500 hover:text-zinc-900 px-2.5 py-1.5 cursor-pointer"
            >
              Clear samples
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowFilters((s) => !s)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              showFilters || activeFilterCount > 0
                ? 'border-[#C4B5FD] bg-[#F5F3FF] text-[#5B21B6]'
                : 'border-zinc-200 bg-white text-zinc-600 hover:text-zinc-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
          </button>
        </div>
      </div>

      {/* Instant 1-Line Idea Capture */}
      <form onSubmit={handleQuickCapture} className="rounded-2xl border border-zinc-200/80 bg-white p-2 flex items-center gap-2">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Drop a content idea here and press Enter..."
          className="flex-1 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
        <select
          value={quickSeries}
          onChange={(e) => setQuickSeries(e.target.value)}
          aria-label="Content series"
          className="hidden sm:block rounded-lg bg-[#FAFAFC] border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-600 focus:outline-none max-w-[160px]"
        >
          {state.contentSeries.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Save</span>
        </button>
      </form>

      {/* Collapsible Filters (Hidden by default for calm UI) */}
      {showFilters && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ideas..."
              className="w-full rounded-lg border border-zinc-200 pl-9 pr-3 py-2 text-xs focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <select
            value={seriesFilter}
            onChange={(e) => setSeriesFilter(e.target.value)}
            aria-label="Filter by series"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-700"
          >
            <option value="ALL">All Series</option>
            {state.contentSeries.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            aria-label="Filter by stage"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-700"
          >
            <option value="ALL">All Stages</option>
            {CONTENT_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <select
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value)}
            aria-label="Filter by pillar"
            className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs text-zinc-700"
          >
            <option value="ALL">All Pillars</option>
            {CONTENT_PILLARS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setFavoritesOnly((f) => !f)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
              favoritesOnly
                ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                : 'bg-white text-zinc-700 border-zinc-200'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${favoritesOnly ? 'fill-current' : ''}`} />
            <span>Favourites only</span>
          </button>
        </div>
      )}

      {/* Calm List of Ideas */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white divide-y divide-zinc-100">
        {filteredIdeas.length === 0 ? (
          <p className="py-12 px-6 text-center text-sm text-zinc-500">
            No ideas match right now. Type an idea above to save it immediately.
          </p>
        ) : (
          filteredIdeas.map((idea) => (
            <article key={idea.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-semibold text-zinc-900">{idea.title}</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {idea.series} · {idea.pillar}
                    {idea.isSample ? ' · Sample' : ''}
                  </p>
                  {idea.description && (
                    <p className="text-xs sm:text-sm text-zinc-600 mt-1.5 leading-relaxed">
                      {idea.description}
                    </p>
                  )}
                  {idea.referenceLinks.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-3">
                      {idea.referenceLinks.filter(isSafeHttpUrl).map((link, idx) => (
                        <a
                          key={idx}
                          href={link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#6D28D9] hover:underline"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Link {idx + 1}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => updateIdea(idea.id, { isFavorite: !idea.isFavorite })}
                  className={`p-1 rounded-lg shrink-0 cursor-pointer ${
                    idea.isFavorite ? 'text-amber-500' : 'text-zinc-300 hover:text-zinc-500'
                  }`}
                  aria-label="Toggle favourite"
                >
                  <Star className={`w-4 h-4 ${idea.isFavorite ? 'fill-current' : ''}`} />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <select
                  value={idea.status}
                  onChange={(e) => updateIdea(idea.id, { status: e.target.value as ContentStage })}
                  aria-label={`Stage for ${idea.title}`}
                  className="rounded-lg border border-zinc-200 bg-[#FAFAFC] px-2.5 py-1 text-xs font-medium text-zinc-700 focus:border-[#6D28D9] focus:outline-none"
                >
                  {CONTENT_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => convertIdeaToScript(idea.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#F5F3FF] px-2.5 py-1.5 text-xs font-semibold text-[#5B21B6] hover:bg-[#EDE9FE] cursor-pointer"
                  >
                    <FileEdit className="w-3.5 h-3.5" />
                    <span>Write Script</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => scheduleIdeaToCalendar(idea.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-200 cursor-pointer"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>Schedule</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEditModal(idea)}
                    className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
                    aria-label="Edit idea"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteIdea(idea.id)}
                    className="p-1.5 text-zinc-300 hover:text-rose-600 rounded-lg cursor-pointer"
                    aria-label="Delete idea"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))
        )}
      </div>

      {/* Edit Idea Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h2 className="text-base font-bold text-zinc-900">Edit Idea Details</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-500 hover:text-zinc-900 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Idea title *"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What value will viewers get from this?"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.series}
                  onChange={(e) => setForm((f) => ({ ...f, series: e.target.value }))}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs"
                >
                  {state.contentSeries.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={form.pillar}
                  onChange={(e) => setForm((f) => ({ ...f, pillar: e.target.value as ContentPillar }))}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs"
                >
                  {CONTENT_PILLARS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.priority}
                  onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as PriorityLevel }))}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs"
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
                <select
                  value={form.status}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as ContentStage }))}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-2 text-xs"
                >
                  {CONTENT_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={form.linksText}
                onChange={(e) => setForm((f) => ({ ...f, linksText: e.target.value }))}
                placeholder="Reference links (https://..., one per line)"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-xs focus:border-[#6D28D9] focus:outline-none"
              />
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                placeholder="Personal notes..."
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-xs focus:border-[#6D28D9] focus:outline-none"
              />

              {formError && <p className="text-xs text-rose-700">{formError}</p>}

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
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
