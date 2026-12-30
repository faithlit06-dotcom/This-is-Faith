import React, { useRef, useState } from 'react';
import { Bell, Download, Plus, Trash2, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { BrowserNotificationPermission } from '../hooks/useNotifications';
import type { PlatformKey, ReminderSetting } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  notificationPermission: BrowserNotificationPermission;
  onRequestNotificationPermission: () => Promise<BrowserNotificationPermission>;
  onTestReminder: (reminder: ReminderSetting) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  notificationPermission,
  onRequestNotificationPermission,
  onTestReminder,
}) => {
  const {
    state,
    updateProfile,
    setContentSeries,
    setAcademicPeriods,
    updateReminder,
    clearSampleData,
    exportWorkspaceJSON,
    importWorkspaceJSON,
    resetAllData,
    triggerCelebration,
  } = useWorkspace();

  const [newSeriesName, setNewSeriesName] = useState('');
  const [newExamTitle, setNewExamTitle] = useState('');
  const [newExamStart, setNewExamStart] = useState('2027-01-26');
  const [newExamEnd, setNewExamEnd] = useState('2027-02-14');
  const [newExamNotes, setNewExamNotes] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFollowerChange = (
    platform: PlatformKey,
    field: 'starting' | 'current' | 'target',
    raw: string,
  ) => {
    const val = Math.max(0, Math.round(Number(raw) || 0));
    updateProfile({
      followerTargets: {
        ...state.profile.followerTargets,
        [platform]: {
          ...state.profile.followerTargets[platform],
          [field]: val,
        },
      },
    });
  };

  const handleAddSeries = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newSeriesName.trim();
    if (!trimmed) return;
    if (state.contentSeries.includes(trimmed)) return;
    setContentSeries([...state.contentSeries, trimmed]);
    setNewSeriesName('');
    triggerCelebration('Series Added', `"${trimmed}" is now available in Idea Bank & Calendar.`);
  };

  const handleRemoveSeries = (name: string) => {
    if (state.contentSeries.length <= 1) return;
    setContentSeries(state.contentSeries.filter((s) => s !== name));
  };

  const handleAddAcademic = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExamTitle.trim() || !newExamStart || !newExamEnd) return;
    setAcademicPeriods([
      ...state.academicPeriods,
      {
        id: `acad-${Date.now()}`,
        title: newExamTitle.trim(),
        startDate: newExamStart,
        endDate: newExamEnd,
        notes: newExamNotes.trim(),
      },
    ]);
    setNewExamTitle('');
    setNewExamNotes('');
  };

  const handleExport = () => {
    const blob = new Blob([exportWorkspaceJSON()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `this-is-faith-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const text = await file.text();
    const res = importWorkspaceJSON(text);
    if (!res.ok) {
      setImportError(res.error ?? 'Could not import backup.');
    }
    e.target.value = '';
  };

  const permissionLabel: Record<BrowserNotificationPermission, string> = {
    'supported-granted': 'Browser push notifications active (permission granted)',
    'supported-default': 'Browser push not enabled yet — in-app reminders active as fallback',
    'supported-denied': 'Browser notifications blocked in browser settings — using in-app reminders only',
    unsupported: 'Browser Notification API unavailable on this device — using in-app reminders only',
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-zinc-900">Settings</h1>
        <p className="text-sm text-zinc-600 mt-1">
          Personalise your 2027 goals, exam schedule, content series, working hours, reminders, and local backups.
        </p>
      </div>

      {/* 1. Profile & Brand */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
          Profile &amp; Brand Identity
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Your Name</label>
            <input
              type="text"
              value={state.profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Video Tagline</label>
            <input
              type="text"
              value={state.profile.tagline}
              onChange={(e) => updateProfile({ tagline: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-zinc-700 mb-1">Motto</label>
            <input
              type="text"
              value={state.profile.motto}
              onChange={(e) => updateProfile({ motto: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* 2. Personal Goals, Working Hours & Follower Targets */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
          2027 Goals, Follower Targets &amp; Working Hours
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Video Goal Min</label>
            <input
              type="number"
              min={1}
              value={state.profile.videoGoalMin}
              onChange={(e) => updateProfile({ videoGoalMin: Math.max(1, Number(e.target.value) || 100) })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Stretch Target</label>
            <input
              type="number"
              min={1}
              value={state.profile.videoGoalTarget}
              onChange={(e) => updateProfile({ videoGoalTarget: Math.max(1, Number(e.target.value) || 108) })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Weekly Pace</label>
            <input
              type="number"
              min={1}
              value={state.profile.weeklyVideoTarget}
              onChange={(e) => updateProfile({ weeklyVideoTarget: Math.max(1, Number(e.target.value) || 2) })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Protected Rest Day</label>
            <select
              value={state.profile.restDay}
              onChange={(e) => updateProfile({ restDay: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
            >
              {['Sunday', 'Saturday', 'Friday', 'Flexible'].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 max-w-md">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Workday Start</label>
            <input
              type="time"
              value={state.profile.workingHoursStart}
              onChange={(e) => updateProfile({ workingHoursStart: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Workday Wind-Down</label>
            <input
              type="time"
              value={state.profile.workingHoursEnd}
              onChange={(e) => updateProfile({ workingHoursEnd: e.target.value })}
              className="w-full rounded-lg border border-zinc-200 px-3 py-2 text-sm font-mono focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
        </div>

        <div className="pt-2 space-y-3">
          <p className="text-xs font-semibold text-zinc-700">Follower Baselines &amp; Targets</p>
          {(['tiktok', 'instagram', 'linkedin'] as PlatformKey[]).map((plat) => (
            <div key={plat} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-center">
              <span className="text-sm font-medium text-zinc-900 capitalize">{plat}</span>
              <div>
                <label className="block text-[11px] text-zinc-500">Starting</label>
                <input
                  type="number"
                  min={0}
                  value={state.profile.followerTargets[plat].starting}
                  onChange={(e) => handleFollowerChange(plat, 'starting', e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500">Current</label>
                <input
                  type="number"
                  min={0}
                  value={state.profile.followerTargets[plat].current}
                  onChange={(e) => handleFollowerChange(plat, 'current', e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500">2027 Target</label>
                <input
                  type="number"
                  min={1}
                  value={state.profile.followerTargets[plat].target}
                  onChange={(e) => handleFollowerChange(plat, 'target', e.target.value)}
                  className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Academic Examination Dates */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
        <div className="pb-3 border-b border-zinc-100">
          <h2 className="text-base font-semibold text-zinc-900">Academic Examination Dates</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Editable anytime. Your Dashboard, Calendar, and AI Companion automatically protect study time around these dates.
          </p>
        </div>

        <div className="space-y-3">
          {state.academicPeriods.map((period) => (
            <div
              key={period.id}
              className="rounded-xl border border-zinc-200/70 p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
            >
              <input
                type="text"
                value={period.title}
                onChange={(e) =>
                  setAcademicPeriods(
                    state.academicPeriods.map((p) =>
                      p.id === period.id ? { ...p, title: e.target.value } : p,
                    ),
                  )
                }
                aria-label="Academic period title"
                className="sm:col-span-5 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-sm font-medium text-zinc-900"
              />
              <input
                type="date"
                value={period.startDate}
                onChange={(e) =>
                  setAcademicPeriods(
                    state.academicPeriods.map((p) =>
                      p.id === period.id ? { ...p, startDate: e.target.value } : p,
                    ),
                  )
                }
                aria-label="Start date"
                className="sm:col-span-3 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
              />
              <input
                type="date"
                value={period.endDate}
                onChange={(e) =>
                  setAcademicPeriods(
                    state.academicPeriods.map((p) =>
                      p.id === period.id ? { ...p, endDate: e.target.value } : p,
                    ),
                  )
                }
                aria-label="End date"
                className="sm:col-span-3 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
              />
              <div className="sm:col-span-1 flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setAcademicPeriods(state.academicPeriods.filter((p) => p.id !== period.id))
                  }
                  className="p-1.5 text-zinc-400 hover:text-rose-600 cursor-pointer"
                  aria-label="Remove exam period"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleAddAcademic} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-2">
          <input
            type="text"
            value={newExamTitle}
            onChange={(e) => setNewExamTitle(e.target.value)}
            placeholder="Add academic deadline or exam block..."
            className="sm:col-span-5 rounded-lg border border-zinc-200 px-3 py-2 text-xs"
          />
          <input
            type="date"
            value={newExamStart}
            onChange={(e) => setNewExamStart(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-zinc-200 px-2.5 py-2 text-xs font-mono"
          />
          <input
            type="date"
            value={newExamEnd}
            onChange={(e) => setNewExamEnd(e.target.value)}
            className="sm:col-span-3 rounded-lg border border-zinc-200 px-2.5 py-2 text-xs font-mono"
          />
          <button
            type="submit"
            className="sm:col-span-1 inline-flex items-center justify-center rounded-lg bg-[#6D28D9] text-white py-2 hover:bg-[#5B21B6] cursor-pointer"
            aria-label="Add exam period"
          >
            <Plus className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* 4. Content Series Manager */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
          My Content Series ({state.contentSeries.length})
        </h2>
        <div className="divide-y divide-zinc-100">
          {state.contentSeries.map((series) => (
            <div key={series} className="py-2.5 flex items-center justify-between gap-2 text-sm">
              <span className="font-medium text-zinc-800">{series}</span>
              <button
                type="button"
                disabled={state.contentSeries.length <= 1}
                onClick={() => handleRemoveSeries(series)}
                className="text-xs text-zinc-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <form onSubmit={handleAddSeries} className="flex gap-2 pt-1">
          <input
            type="text"
            value={newSeriesName}
            onChange={(e) => setNewSeriesName(e.target.value)}
            placeholder="Add a new content series..."
            className="flex-1 rounded-lg border border-zinc-200 px-3 py-2 text-sm focus:border-[#6D28D9] focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#5B21B6] cursor-pointer"
          >
            Add Series
          </button>
        </form>
      </section>

      {/* 5. Notifications & Reminders */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-zinc-100">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Notifications &amp; Reminders</h2>
            <p className="text-xs text-zinc-500 mt-0.5">{permissionLabel[notificationPermission]}</p>
          </div>
          {notificationPermission === 'supported-default' && (
            <button
              type="button"
              onClick={() => void onRequestNotificationPermission()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>Enable Browser Notifications</span>
            </button>
          )}
        </div>

        <div className="divide-y divide-zinc-100">
          {state.reminders.map((rem) => (
            <div key={rem.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-3 cursor-pointer min-w-[200px]">
                <input
                  type="checkbox"
                  checked={rem.enabled}
                  onChange={(e) => updateReminder(rem.id, { enabled: e.target.checked })}
                  className="rounded border-zinc-300 text-[#6D28D9] focus:ring-[#6D28D9]"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-900">{rem.label}</p>
                  <p className="text-xs text-zinc-500">{rem.category}</p>
                </div>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="time"
                  value={rem.time}
                  onChange={(e) => updateReminder(rem.id, { time: e.target.value })}
                  aria-label={`Time for ${rem.label}`}
                  className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-mono"
                />
                <select
                  value={rem.frequency}
                  onChange={(e) =>
                    updateReminder(rem.id, {
                      frequency: e.target.value as ReminderSetting['frequency'],
                    })
                  }
                  aria-label={`Frequency for ${rem.label}`}
                  className="rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekdays">Weekdays</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Custom">Custom</option>
                </select>
                <button
                  type="button"
                  onClick={() => onTestReminder(rem)}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 cursor-pointer"
                >
                  Test
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. Install App & Personal Data Backup */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
          App Installation &amp; Personal Data
        </h2>

        <div>
          <p className="text-xs font-semibold text-zinc-700 mb-2">Progressive Web App</p>
          <PWAInstallButton variant="settings" />
        </div>

        <div className="pt-3 border-t border-zinc-100 space-y-3">
          <p className="text-xs text-zinc-600">
            Your workspace saves automatically to this browser&apos;s local storage. Export a JSON backup anytime to move devices or keep an archive.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-lg bg-[#6D28D9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5B21B6] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Backup (JSON)</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Import Backup</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={(e) => void handleImportFile(e)}
              className="hidden"
            />

            <button
              type="button"
              onClick={clearSampleData}
              className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              Clear Starter Samples
            </button>

            <button
              type="button"
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                resetAllData();
                setConfirmReset(false);
              }}
              className={`rounded-lg border px-4 py-2 text-xs font-medium cursor-pointer ${
                confirmReset
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-rose-200 text-rose-700 hover:bg-rose-50'
              }`}
            >
              {confirmReset ? 'Click Again to Confirm Full Reset' : 'Reset Workspace'}
            </button>
          </div>

          {importError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {importError}
            </p>
          )}
        </div>
      </section>
    </div>
  );
};
