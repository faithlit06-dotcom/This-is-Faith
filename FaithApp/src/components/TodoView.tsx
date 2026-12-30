import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Pencil,
  Play,
  Plus,
  Repeat,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { addDaysISO, getTodayISO } from '../data/initialState';
import type { PriorityLevel, RecurrenceType, TaskCategory, TaskItem } from '../types';

type TaskScope = 'day' | 'week' | 'month' | 'overdue' | 'completed';

const CATEGORIES: TaskCategory[] = ['Content', 'Academics', 'German', 'Personal', 'Faith & Rest'];
const RECURRENCES: RecurrenceType[] = ['None', 'Daily', 'Weekly', 'Monthly'];

export const TodoView: React.FC = () => {
  const {
    state,
    addTask,
    updateTask,
    toggleTaskComplete,
    deleteTask,
    openFocusMode,
    setProcrastinationOpen,
  } = useWorkspace();

  const today = getTodayISO();
  const weekEnd = addDaysISO(today, 7);
  const monthEnd = addDaysISO(today, 30);

  const [scope, setScope] = useState<TaskScope>('day');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('Content');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [subtaskDraft, setSubtaskDraft] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<{
    title: string;
    description: string;
    dueDate: string;
    priority: PriorityLevel;
    category: TaskCategory;
    recurrence: RecurrenceType;
    isTopPriority: boolean;
  }>({
    title: '',
    description: '',
    dueDate: today,
    priority: 'Medium',
    category: 'Content',
    recurrence: 'None',
    isTopPriority: false,
  });

  const overdueCount = useMemo(
    () => state.tasks.filter((t) => !t.completed && t.dueDate < today).length,
    [state.tasks, today],
  );

  const filteredTasks = useMemo(() => {
    return state.tasks
      .filter((t) => {
        if (scope === 'completed') return t.completed;
        if (t.completed) return false;
        if (scope === 'overdue') return t.dueDate < today;
        if (scope === 'day') return t.dueDate <= today;
        if (scope === 'week') return t.dueDate <= weekEnd;
        return t.dueDate <= monthEnd || t.dueDate > monthEnd;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [state.tasks, scope, today, weekEnd, monthEnd]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    addTask({
      title: trimmed,
      description: '',
      dueDate: today,
      priority: 'Medium',
      category: quickCategory,
      recurrence: 'None',
      completed: false,
      subtasks: [],
      isTopPriority: false,
    });
    setQuickTitle('');
  };

  const openEditModal = (task: TaskItem) => {
    setEditingId(task.id);
    setForm({
      title: task.title,
      description: task.description,
      dueDate: task.dueDate,
      priority: task.priority,
      category: task.category,
      recurrence: task.recurrence,
      isTopPriority: Boolean(task.isTopPriority),
    });
    setModalOpen(true);
  };

  const openDetailedCreate = () => {
    setEditingId(null);
    setForm({
      title: '',
      description: '',
      dueDate: today,
      priority: 'Medium',
      category: 'Content',
      recurrence: 'None',
      isTopPriority: false,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (editingId) {
      updateTask(editingId, {
        title: form.title.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate,
        priority: form.priority,
        category: form.category,
        recurrence: form.recurrence,
        isTopPriority: form.isTopPriority,
      });
    } else {
      addTask({
        title: form.title.trim(),
        description: form.description.trim(),
        dueDate: form.dueDate,
        priority: form.priority,
        category: form.category,
        recurrence: form.recurrence,
        completed: false,
        subtasks: [],
        isTopPriority: form.isTopPriority,
      });
    }
    setModalOpen(false);
  };

  const handleAddSubtask = (task: TaskItem) => {
    const text = subtaskDraft.trim();
    if (!text) return;
    updateTask(task.id, {
      subtasks: [...task.subtasks, { id: `st-${Date.now()}`, title: text, completed: false }],
    });
    setSubtaskDraft('');
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">To-Do</h1>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setProcrastinationOpen(true)}
            className="text-xs font-semibold text-[#5B21B6] bg-[#F5F3FF] hover:bg-[#EDE9FE] px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          >
            I&apos;m procrastinating
          </button>
          <button
            type="button"
            onClick={openDetailedCreate}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-xl border border-zinc-200 bg-white cursor-pointer"
            title="Add task with deadline & recurrence"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Detailed</span>
          </button>
        </div>
      </div>

      {/* Instant 1-Line Add Bar */}
      <form onSubmit={handleQuickAdd} className="rounded-2xl border border-zinc-200/80 bg-white p-2 flex items-center gap-2">
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="What needs to get done? Type and press Enter..."
          className="flex-1 px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none"
        />
        <select
          value={quickCategory}
          onChange={(e) => setQuickCategory(e.target.value as TaskCategory)}
          aria-label="Task area"
          className="hidden sm:block rounded-lg bg-[#FAFAFC] border border-zinc-200 px-2.5 py-1.5 text-xs text-zinc-600 focus:outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </form>

      {/* Simple Scope Tabs */}
      <div className="flex items-center gap-4 border-b border-zinc-200/70 overflow-x-auto text-sm">
        {(
          [
            ['day', 'Today'],
            ['week', 'This Week'],
            ['month', 'All Upcoming'],
            ['overdue', `Overdue${overdueCount > 0 ? ` (${overdueCount})` : ''}`],
            ['completed', 'Done'],
          ] as [TaskScope, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setScope(key)}
            className={`pb-2.5 text-xs sm:text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              scope === key
                ? 'border-[#6D28D9] text-[#5B21B6]'
                : 'border-transparent text-zinc-500 hover:text-zinc-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Calm Task List */}
      <div className="rounded-2xl border border-zinc-200/80 bg-white divide-y divide-zinc-100">
        {filteredTasks.length === 0 ? (
          <p className="py-12 px-6 text-center text-sm text-zinc-500">
            {scope === 'overdue'
              ? 'Nothing overdue.'
              : scope === 'completed'
                ? 'Completed tasks will appear here.'
                : 'All clear here. Add one simple task above whenever you are ready.'}
          </p>
        ) : (
          filteredTasks.map((task) => {
            const isOverdue = !task.completed && task.dueDate < today;
            const expanded = expandedTaskId === task.id;
            return (
              <div key={task.id} className="px-5 py-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(task.id)}
                      className="mt-0.5 shrink-0 cursor-pointer"
                      aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
                    >
                      {task.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                      ) : (
                        <Circle className="w-5 h-5 text-zinc-300 hover:text-[#6D28D9]" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setExpandedTaskId(expanded ? null : task.id)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <p
                        className={`text-sm sm:text-[15px] font-medium ${
                          task.completed ? 'line-through text-zinc-400' : 'text-zinc-900'
                        }`}
                      >
                        {task.title}
                      </p>
                      <p className="text-xs text-zinc-400 mt-0.5 flex items-center gap-1.5 flex-wrap">
                        <span>{task.category}</span>
                        <span>·</span>
                        <span className={isOverdue ? 'text-rose-600 font-medium' : ''}>
                          {isOverdue ? `Overdue (${task.dueDate})` : task.dueDate}
                        </span>
                        {task.subtasks.length > 0 && (
                          <>
                            <span>·</span>
                            <span>
                              {task.subtasks.filter((s) => s.completed).length}/{task.subtasks.length} steps
                            </span>
                          </>
                        )}
                        {task.recurrence !== 'None' && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-0.5">
                              <Repeat className="w-3 h-3" /> {task.recurrence}
                            </span>
                          </>
                        )}
                      </p>
                    </button>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {!task.completed && (
                      <button
                        type="button"
                        onClick={() => openFocusMode(task.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#F5F3FF] text-xs font-semibold text-[#5B21B6] hover:bg-[#EDE9FE] cursor-pointer"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Focus</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(task)}
                      className="p-1.5 text-zinc-400 hover:text-zinc-800 rounded-lg cursor-pointer"
                      aria-label="Edit task"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(task.id)}
                      className="p-1.5 text-zinc-300 hover:text-rose-600 rounded-lg cursor-pointer"
                      aria-label="Delete task"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded Subtasks & Pinning */}
                {expanded && !task.completed && (
                  <div className="pl-8 pt-2 border-t border-zinc-100 space-y-2.5">
                    {task.description && (
                      <p className="text-xs text-zinc-600">{task.description}</p>
                    )}

                    <button
                      type="button"
                      onClick={() => updateTask(task.id, { isTopPriority: !task.isTopPriority })}
                      className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-[#6D28D9] cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          task.isTopPriority ? 'text-amber-500 fill-current' : 'text-zinc-400'
                        }`}
                      />
                      <span>
                        {task.isTopPriority ? 'Pinned to Today’s Top 3' : 'Pin to Today’s Top 3'}
                      </span>
                    </button>

                    {task.subtasks.map((st) => (
                      <div key={st.id} className="flex items-center justify-between gap-2 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            updateTask(task.id, {
                              subtasks: task.subtasks.map((s) =>
                                s.id === st.id ? { ...s, completed: !s.completed } : s,
                              ),
                            })
                          }
                          className="flex items-center gap-2 text-left cursor-pointer"
                        >
                          {st.completed ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <Circle className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
                          )}
                          <span className={st.completed ? 'line-through text-zinc-400' : 'text-zinc-700'}>
                            {st.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateTask(task.id, {
                              subtasks: task.subtasks.filter((s) => s.id !== st.id),
                            })
                          }
                          className="text-zinc-300 hover:text-rose-600 cursor-pointer"
                          aria-label="Remove step"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}

                    <div className="flex gap-2 max-w-sm">
                      <input
                        type="text"
                        value={subtaskDraft}
                        onChange={(e) => setSubtaskDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSubtask(task);
                          }
                        }}
                        placeholder="Add a smaller step..."
                        className="flex-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs focus:border-[#6D28D9] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleAddSubtask(task)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-100 text-xs font-medium text-zinc-700 hover:bg-zinc-200 cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Detailed Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-zinc-200 p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-100">
              <h2 className="text-base font-bold text-zinc-900">
                {editingId ? 'Edit Task' : 'New Task'}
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
                placeholder="Task title *"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="Notes (optional)"
                className="w-full rounded-xl border border-zinc-200 px-3.5 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Due Date</label>
                  <input
                    type="date"
                    required
                    value={form.dueDate}
                    onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))}
                    className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Area</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as TaskCategory }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value as PriorityLevel }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-500 mb-1">Repeat</label>
                  <select
                    value={form.recurrence}
                    onChange={(e) => setForm((f) => ({ ...f, recurrence: e.target.value as RecurrenceType }))}
                    className="w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                  >
                    {RECURRENCES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs text-zinc-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={form.isTopPriority}
                  onChange={(e) => setForm((f) => ({ ...f, isTopPriority: e.target.checked }))}
                  className="rounded border-zinc-300 text-[#6D28D9]"
                />
                <span>Show in Today&apos;s Top 3</span>
              </label>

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
