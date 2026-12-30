import React, { useMemo, useState } from 'react';
import { Lock, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { getTodayISO } from '../data/initialState';
import { JOURNEY_CATEGORIES, type JourneyCategory, type JourneyEntry } from '../types';

export const MyJourneyView: React.FC = () => {
  const { state, addJourneyEntry, updateJourneyEntry, deleteJourneyEntry } = useWorkspace();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [form, setForm] = useState<{
    date: string;
    title: string;
    category: JourneyCategory;
    content: string;
    moodNote: string;
  }>({
    date: getTodayISO(),
    title: '',
    category: 'Personal Reflection',
    content: '',
    moodNote: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.journeyEntries.filter((entry) => {
      if (categoryFilter !== 'ALL' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.content.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q) ||
        (entry.moodNote ?? '').toLowerCase().includes(q)
      );
    });
  }, [state.journeyEntries, search, categoryFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      date: getTodayISO(),
      title: '',
      category: 'Personal Reflection',
      content: '',
      moodNote: '',
    });
    setModalOpen(true);
  };

  const openEdit = (entry: JourneyEntry) => {
    setEditingId(entry.id);
    setForm({
      date: entry.date,
      title: entry.title,
      category: entry.category,
      content: entry.content,
      moodNote: entry.moodNote ?? '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.content.trim()) return;
    const payload = {
      date: form.date,
      title: form.title.trim(),
      category: form.category,
      content: form.content.trim(),
      moodNote: form.moodNote.trim() || undefined,
    };
    if (editingId) {
      updateJourneyEntry(editingId, payload);
    } else {
      addJourneyEntry(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">My Journey</h1>
          <p className="text-sm text-zinc-600 mt-1">
            Your private personal timeline for reflections, lessons, singing practice, university memories, vocabulary, and milestones.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Private Entry</span>
        </button>
      </div>

      {/* Private Notice */}
      <div className="rounded-xl border border-[#DDD6FE] bg-[#F5F3FF]/60 px-5 py-3.5 flex items-center gap-3 text-sm text-zinc-700">
        <Lock className="w-4 h-4 text-[#6D28D9] shrink-0" />
        <span>
          <strong className="text-[#4C1D95]">Private Space:</strong> Stored only on your device and never shared with the content calendar or AI companion. Not everything you experience has to become content.
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-zinc-200/80 bg-white p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-7 relative">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search your timeline..."
            className="w-full rounded-lg border border-zinc-200 pl-9 pr-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter journey category"
          className="sm:col-span-5 rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-700 focus:border-[#6D28D9] focus:outline-none"
        >
          <option value="ALL">All Categories ({state.journeyEntries.length})</option>
          {JOURNEY_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-12 text-center">
          <p className="text-base font-semibold text-zinc-900">Your timeline is waiting</p>
          <p className="text-sm text-zinc-500 mt-1">
            Document a singing practice, a difficult day, a new word you love, or a quiet win.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-4 py-2 text-sm font-medium text-white hover:bg-[#5B21B6] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Write First Entry</span>
          </button>
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-2 sm:before:left-3 before:top-2 before:bottom-2 before:w-px before:bg-zinc-200">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="relative rounded-2xl border border-zinc-200/80 bg-white p-5 sm:p-6"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[21px] sm:-left-[25px] top-6 w-2.5 h-2.5 rounded-full bg-[#6D28D9] ring-4 ring-[#FAFAFC]"
              />
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-zinc-500 font-mono tabular-nums">
                    {entry.date} · <span className="font-sans text-[#5B21B6] font-medium">{entry.category}</span>
                    {entry.moodNote ? ` · ${entry.moodNote}` : ''}
                    {entry.isSample ? ' · Starter sample' : ''}
                  </p>
                  <h3 className="text-lg font-bold text-zinc-900 mt-1">{entry.title}</h3>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(entry)}
                    className="p-1.5 text-zinc-400 hover:text-zinc-900 rounded-lg cursor-pointer"
                    aria-label="Edit entry"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteJourneyEntry(entry.id)}
                    className="p-1.5 text-zinc-400 hover:text-rose-600 rounded-lg cursor-pointer"
                    aria-label="Delete entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <p className="mt-3 text-sm sm:text-[15px] text-zinc-700 leading-relaxed whitespace-pre-wrap">
                {entry.content}
              </p>
            </article>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
              <h2 className="text-lg font-bold text-zinc-900">
                {editingId ? 'Edit Private Entry' : 'New Private Journey Entry'}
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

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as JourneyCategory }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
                  >
                    {JOURNEY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Give this moment a simple title..."
                  className="w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">Reflection *</label>
                <textarea
                  rows={5}
                  required
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="Write honestly — just for you..."
                  className="w-full rounded-lg border border-zinc-200 px-3.5 py-2.5 text-sm leading-relaxed focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1">
                  Mood or Energy Note (optional)
                </label>
                <input
                  type="text"
                  value={form.moodNote}
                  onChange={(e) => setForm((f) => ({ ...f, moodNote: e.target.value }))}
                  placeholder="e.g., Grateful, tired but proud, curious..."
                  className="w-full rounded-lg border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-zinc-200 text-sm font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-[#6D28D9] text-sm font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
                >
                  {editingId ? 'Save Changes' : 'Save Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
