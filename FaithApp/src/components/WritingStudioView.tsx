import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  FilePlus2,
  FolderOpen,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { requestWritingAssist, type WritingAssistRequest } from '../lib/geminiClient';
import {
  WRITING_CATEGORIES,
  type DraftStatus,
  type WritingCategory,
} from '../types';

const DRAFT_STATUSES: DraftStatus[] = ['Outline', 'In Progress', 'Ready to Record', 'Final'];

export const WritingStudioView: React.FC = () => {
  const {
    state,
    selectedWritingDocId,
    setSelectedWritingDocId,
    addWritingDoc,
    updateWritingDoc,
    deleteWritingDoc,
  } = useWorkspace();

  const [draftsOpen, setDraftsOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [savedNotice, setSavedNotice] = useState('Saved');

  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuggestion, setAiSuggestion] = useState<string>('');
  const [aiLastAction, setAiLastAction] = useState<string>('');
  const [customPrompt, setCustomPrompt] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const activeDoc = useMemo(
    () => state.writingDocs.find((d) => d.id === selectedWritingDocId) ?? state.writingDocs[0] ?? null,
    [state.writingDocs, selectedWritingDocId],
  );

  useEffect(() => {
    if (!selectedWritingDocId && state.writingDocs[0]) {
      setSelectedWritingDocId(state.writingDocs[0].id);
    }
  }, [selectedWritingDocId, state.writingDocs, setSelectedWritingDocId]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.writingDocs.filter((doc) => {
      if (categoryFilter !== 'ALL' && doc.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.content.toLowerCase().includes(q) ||
        doc.series.toLowerCase().includes(q)
      );
    });
  }, [state.writingDocs, search, categoryFilter]);

  const handleFieldChange = (patch: Partial<NonNullable<typeof activeDoc>>) => {
    if (!activeDoc) return;
    setSavedNotice('Saving...');
    updateWritingDoc(activeDoc.id, patch);
    window.setTimeout(() => setSavedNotice('Saved'), 250);
  };

  const handleCreateDoc = (category: WritingCategory = 'Video Script') => {
    const created = addWritingDoc({
      title: '',
      category,
      series: state.contentSeries[0] ?? 'Tech Radar',
      status: 'Outline',
      content: '',
    });
    setSelectedWritingDocId(created.id);
    setAiSuggestion('');
    setConfirmReplace(false);
    setDraftsOpen(false);
  };

  const wordCount = useMemo(() => {
    if (!activeDoc?.content.trim()) return 0;
    return activeDoc.content.trim().split(/\s+/).length;
  }, [activeDoc?.content]);

  const estSpeakSeconds = Math.round((wordCount / 140) * 60);

  const runAssist = async (action: WritingAssistRequest['action'], label: string) => {
    if (!activeDoc) return;
    setAiOpen(true);
    setAiLoading(true);
    setAiError(null);
    setConfirmReplace(false);
    setAiLastAction(label);
    try {
      const res = await requestWritingAssist({
        action,
        title: activeDoc.title,
        category: activeDoc.category,
        series: activeDoc.series,
        content: activeDoc.content,
        customInstruction: customPrompt.trim() || undefined,
      });
      setAiSuggestion(res.suggestion);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Could not reach Gemini writing helper.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleAppendSuggestion = () => {
    if (!activeDoc || !aiSuggestion) return;
    const separator = activeDoc.content.trim() ? '\n\n---\n' : '';
    handleFieldChange({ content: `${activeDoc.content}${separator}${aiSuggestion}` });
    setConfirmReplace(false);
  };

  const handleReplaceWithConsent = () => {
    if (!activeDoc || !aiSuggestion) return;
    if (!confirmReplace) {
      setConfirmReplace(true);
      return;
    }
    handleFieldChange({ content: aiSuggestion });
    setConfirmReplace(false);
  };

  const handleCopySuggestion = async () => {
    if (!aiSuggestion) return;
    try {
      await navigator.clipboard.writeText(aiSuggestion);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore if clipboard unavailable
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Minimal Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDraftsOpen((o) => !o)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              draftsOpen
                ? 'border-[#C4B5FD] bg-[#F5F3FF] text-[#5B21B6]'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
            }`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>Drafts ({state.writingDocs.length})</span>
          </button>

          <button
            type="button"
            onClick={() => handleCreateDoc('Video Script')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#6D28D9] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" />
            <span>New Draft</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setAiOpen((o) => !o)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
            aiOpen
              ? 'border-[#C4B5FD] bg-[#F5F3FF] text-[#5B21B6]'
              : 'border-zinc-200 bg-white text-zinc-700 hover:bg-[#F5F3FF] hover:text-[#5B21B6]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{aiOpen ? 'Close Gemini' : 'Ask Gemini'}</span>
        </button>
      </div>

      {/* Collapsible Draft Picker */}
      {draftsOpen && (
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <div className="flex-1 min-w-[180px] relative">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search drafts..."
                className="w-full rounded-lg border border-zinc-200 pl-8 pr-3 py-1.5 text-xs focus:border-[#6D28D9] focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter folder"
              className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-700"
            >
              <option value="ALL">All Types</option>
              {WRITING_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto">
            {filteredDocs.map((doc) => {
              const active = doc.id === activeDoc?.id;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setSelectedWritingDocId(doc.id);
                    setDraftsOpen(false);
                    setConfirmReplace(false);
                  }}
                  className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                    active
                      ? 'border-[#C4B5FD] bg-[#F5F3FF]'
                      : 'border-zinc-100 hover:bg-zinc-50'
                  }`}
                >
                  <p className="text-sm font-medium text-zinc-900 truncate">
                    {doc.title || 'Untitled Draft'}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {doc.category} · {doc.status}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Clean Writing Sheet + Optional Gemini Drawer */}
      <div className={`grid grid-cols-1 ${aiOpen ? 'lg:grid-cols-12' : ''} gap-5 items-start`}>
        <div
          className={`${
            aiOpen ? 'lg:col-span-7' : 'max-w-3xl mx-auto w-full'
          } rounded-2xl border border-zinc-200/80 bg-white p-6 sm:p-8`}
        >
          {!activeDoc ? (
            <div className="py-16 text-center space-y-3">
              <p className="text-base font-semibold text-zinc-900">Clean page, ready when you are.</p>
              <button
                type="button"
                onClick={() => handleCreateDoc('Video Script')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#6D28D9] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>Start Writing</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={activeDoc.title}
                  onChange={(e) => handleFieldChange({ title: e.target.value })}
                  placeholder="Title..."
                  className="flex-1 text-2xl font-bold font-display text-zinc-900 bg-transparent placeholder:text-zinc-300 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => deleteWritingDoc(activeDoc.id)}
                  className="p-1.5 text-zinc-300 hover:text-rose-600 rounded-lg cursor-pointer"
                  aria-label="Delete draft"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-zinc-100">
                <select
                  value={activeDoc.category}
                  onChange={(e) => handleFieldChange({ category: e.target.value as WritingCategory })}
                  aria-label="Category"
                  className="rounded-lg bg-[#FAFAFC] border border-zinc-200/80 px-2.5 py-1 text-xs text-zinc-700"
                >
                  {WRITING_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={activeDoc.series}
                  onChange={(e) => handleFieldChange({ series: e.target.value })}
                  aria-label="Series"
                  className="rounded-lg bg-[#FAFAFC] border border-zinc-200/80 px-2.5 py-1 text-xs text-zinc-700"
                >
                  {state.contentSeries.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={activeDoc.status}
                  onChange={(e) => handleFieldChange({ status: e.target.value as DraftStatus })}
                  aria-label="Status"
                  className="rounded-lg bg-[#FAFAFC] border border-zinc-200/80 px-2.5 py-1 text-xs text-zinc-700"
                >
                  {DRAFT_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>

              <textarea
                value={activeDoc.content}
                onChange={(e) => handleFieldChange({ content: e.target.value })}
                rows={16}
                placeholder="Just write naturally, like talking to a friend..."
                className="w-full resize-y bg-transparent text-[15px] leading-relaxed text-zinc-900 placeholder:text-zinc-300 focus:outline-none"
              />

              <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                <span>
                  {wordCount} words · ~
                  {estSpeakSeconds >= 60
                    ? `${Math.floor(estSpeakSeconds / 60)}m ${estSpeakSeconds % 60}s`
                    : `${estSpeakSeconds}s`}
                </span>
                <span>{savedNotice}</span>
              </div>
            </div>
          )}
        </div>

        {/* Optional Gemini Partner Panel (Only appears when Faith asks) */}
        {aiOpen && (
          <aside className="lg:col-span-5 rounded-2xl border border-zinc-200/80 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <div>
                <h2 className="text-sm font-semibold text-zinc-900">Gemini Writing Helper</h2>
                <p className="text-xs text-zinc-500">Never replaces your writing without permission.</p>
              </div>
              <button
                type="button"
                onClick={() => setAiOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-800 cursor-pointer"
                aria-label="Close helper"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { key: 'brainstorm', label: 'Brainstorm' },
                { key: 'improve_hook', label: 'Improve hook' },
                { key: 'structure_script', label: 'Structure script' },
                { key: 'captions', label: 'Captions' },
                { key: 'clarity', label: 'Clarity' },
                { key: 'repurpose', label: 'Repurpose 3x' },
              ].map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  disabled={aiLoading || !activeDoc}
                  onClick={() => void runAssist(btn.key as WritingAssistRequest['action'], btn.label)}
                  className="rounded-lg border border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-700 hover:border-[#C4B5FD] hover:bg-[#F5F3FF] hover:text-[#5B21B6] disabled:opacity-50 text-left cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (customPrompt.trim()) void runAssist('custom', 'Custom Request');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Ask Gemini something specific..."
                className="flex-1 rounded-lg border border-zinc-200 px-3 py-1.5 text-xs focus:border-[#6D28D9] focus:outline-none"
              />
              <button
                type="submit"
                disabled={aiLoading || !activeDoc || !customPrompt.trim()}
                className="px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold disabled:opacity-50 cursor-pointer"
              >
                Ask
              </button>
            </form>

            {aiError && <p className="text-xs text-rose-700">{aiError}</p>}
            {aiLoading && <p className="text-xs text-[#5B21B6]">Working on &ldquo;{aiLastAction}&rdquo;...</p>}

            {aiSuggestion && !aiLoading && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="font-medium text-[#5B21B6]">{aiLastAction}</span>
                  <button
                    type="button"
                    onClick={() => void handleCopySuggestion()}
                    className="inline-flex items-center gap-1 hover:text-zinc-900 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>

                <div className="max-h-64 overflow-y-auto rounded-xl bg-[#FAFAFC] border border-zinc-200/70 p-3 text-xs text-zinc-800 whitespace-pre-wrap leading-relaxed">
                  {aiSuggestion}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleAppendSuggestion}
                    className="flex-1 rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
                  >
                    Insert Below
                  </button>
                  <button
                    type="button"
                    onClick={handleReplaceWithConsent}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                      confirmReplace
                        ? 'border-amber-500 bg-amber-50 text-amber-900'
                        : 'border-zinc-200 text-zinc-700'
                    }`}
                  >
                    {confirmReplace ? 'Confirm?' : 'Replace'}
                  </button>
                </div>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
};
