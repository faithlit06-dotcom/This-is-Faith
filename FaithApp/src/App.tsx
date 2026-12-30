import React, { useState } from 'react';
import {
  Award,
  Bell,
  BookHeart,
  Calendar,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Home,
  Languages,
  Lightbulb,
  Menu,
  PenTool,
  Play,
  Settings,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { AICompanionView } from './components/AICompanionView';
import { ContentCalendarView } from './components/ContentCalendarView';
import { DashboardView } from './components/DashboardView';
import { FocusModeOverlay, ProcrastinationModal } from './components/FocusModeOverlay';
import { GermanCornerView } from './components/GermanCornerView';
import { GrowthTrackerView } from './components/GrowthTrackerView';
import { IdeaBankView } from './components/IdeaBankView';
import { MyJourneyView } from './components/MyJourneyView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SettingsView } from './components/SettingsView';
import { TodoView } from './components/TodoView';
import { WritingStudioView } from './components/WritingStudioView';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { useReminders } from './hooks/useNotifications';
import type { SectionId } from './types';

interface NavItem {
  id: SectionId;
  label: string;
  icon: React.ElementType;
}

const PRIMARY_NAV: NavItem[] = [
  { id: 'dashboard', label: 'Today', icon: Home },
  { id: 'todo', label: 'To-Do', icon: CheckSquare },
  { id: 'ideas', label: 'Idea Bank', icon: Lightbulb },
  { id: 'writing', label: 'Writing Studio', icon: PenTool },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
];

const SECONDARY_NAV: NavItem[] = [
  { id: 'german', label: 'German Corner', icon: Languages },
  { id: 'growth', label: 'Growth Tracker', icon: TrendingUp },
  { id: 'journey', label: 'My Journey', icon: BookHeart },
  { id: 'companion', label: 'AI Companion', icon: Sparkles },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const ALL_NAV = [...PRIMARY_NAV, ...SECONDARY_NAV];

const AppShell: React.FC = () => {
  const {
    state,
    metrics,
    activeSection,
    setActiveSection,
    openFocusMode,
    celebration,
    dismissCelebration,
  } = useWorkspace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreExpanded, setMoreExpanded] = useState(() =>
    SECONDARY_NAV.some((item) => item.id === activeSection),
  );

  const {
    permissionStatus,
    requestPermission,
    activeReminder,
    dismissActiveReminder,
    triggerTestReminder,
  } = useReminders(state.reminders);

  const activeNav = ALL_NAV.find((item) => item.id === activeSection) ?? PRIMARY_NAV[0];

  const handleSelectSection = (id: SectionId) => {
    setActiveSection(id);
    if (SECONDARY_NAV.some((item) => item.id === id)) {
      setMoreExpanded(true);
    }
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard':
        return <DashboardView />;
      case 'ideas':
        return <IdeaBankView />;
      case 'writing':
        return <WritingStudioView />;
      case 'calendar':
        return <ContentCalendarView />;
      case 'todo':
        return <TodoView />;
      case 'growth':
        return <GrowthTrackerView />;
      case 'german':
        return <GermanCornerView />;
      case 'journey':
        return <MyJourneyView />;
      case 'companion':
        return <AICompanionView />;
      case 'settings':
        return (
          <SettingsView
            notificationPermission={permissionStatus}
            onRequestNotificationPermission={requestPermission}
            onTestReminder={triggerTestReminder}
          />
        );
      default:
        return <DashboardView />;
    }
  };

  const renderNavList = (onPick: (id: SectionId) => void) => (
    <div className="space-y-6">
      <div className="space-y-1">
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onPick(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-[#F5F3FF] text-[#5B21B6] font-semibold'
                  : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 font-medium'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#6D28D9]' : 'text-zinc-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      <div>
        <button
          type="button"
          onClick={() => setMoreExpanded((v) => !v)}
          className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
        >
          <span>More Spaces</span>
          {moreExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
        </button>

        {moreExpanded && (
          <div className="mt-1 space-y-1">
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onPick(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#F5F3FF] text-[#5B21B6] font-semibold'
                      : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 font-medium'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#6D28D9]' : 'text-zinc-400'}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-zinc-900 flex">
      {/* Calm Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 border-r border-zinc-200/70 bg-white z-30">
        <div className="px-6 py-6">
          <button
            type="button"
            onClick={() => handleSelectSection('dashboard')}
            className="text-left cursor-pointer"
          >
            <span className="block font-display text-lg font-bold tracking-tight text-[#4C1D95] whitespace-nowrap">
              THIS IS FAITH
            </span>
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 overflow-y-auto px-3 pb-4">
          {renderNavList(handleSelectSection)}
        </nav>

        <div className="px-5 py-4 border-t border-zinc-100 space-y-3">
          <div className="text-xs text-zinc-500 tabular-nums">
            <span className="font-medium text-zinc-800">Level {metrics.level}</span> · {state.gamification.xp} XP · {state.gamification.currentStreak}d streak
          </div>
          <PWAInstallButton variant="sidebar" />
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-zinc-900/35"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[82vw] bg-white h-full flex flex-col shadow-xl z-10">
            <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
              <span className="font-display text-lg font-bold tracking-tight text-[#4C1D95]">
                THIS IS FAITH
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-lg cursor-pointer"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav aria-label="Mobile navigation" className="flex-1 overflow-y-auto px-3 py-4">
              {renderNavList(handleSelectSection)}
            </nav>

            <div className="p-4 border-t border-zinc-100">
              <PWAInstallButton variant="sidebar" />
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        {/* Minimal Mobile & Contextual Header */}
        <header className="sticky top-0 z-20 h-14 bg-[#FAFAFC]/90 backdrop-blur-xs px-4 sm:px-8 flex items-center justify-between gap-4 border-b border-zinc-200/60 lg:border-b-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-zinc-700 hover:text-zinc-900 rounded-lg cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="font-display font-bold text-[#4C1D95] lg:hidden whitespace-nowrap">
              THIS IS FAITH
            </span>
            <span className="text-sm text-zinc-500 hidden lg:inline truncate">{activeNav.label}</span>
          </div>

          {activeSection !== 'dashboard' && (
            <button
              type="button"
              onClick={() => openFocusMode()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5B21B6] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Focus</span>
            </button>
          )}
        </header>

        {/* Active In-App Reminder Banner */}
        {activeReminder && (
          <div className="bg-[#F5F3FF] border-b border-[#DDD6FE] px-4 sm:px-8 py-2.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-[#4C1D95]">
              <Bell className="w-4 h-4 shrink-0" />
              <span>
                <strong>{activeReminder.label}</strong> ({activeReminder.time})
              </span>
            </div>
            <button
              type="button"
              onClick={dismissActiveReminder}
              className="text-xs font-semibold text-[#5B21B6] hover:underline whitespace-nowrap cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-6 sm:py-10">
          {renderSection()}
        </main>
      </div>

      {/* Subtle Celebration Toast */}
      {celebration && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-2xl border border-[#C4B5FD] bg-white px-4 py-3 shadow-lg animate-subtle-pop flex items-start gap-3"
        >
          <Award className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-zinc-900">{celebration.title}</p>
              {celebration.xpDelta && (
                <span className="text-xs font-mono font-semibold text-[#6D28D9] shrink-0">
                  +{celebration.xpDelta} XP
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-600 mt-0.5">{celebration.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={dismissCelebration}
            className="p-0.5 text-zinc-400 hover:text-zinc-700 cursor-pointer"
            aria-label="Dismiss"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <FocusModeOverlay />
      <ProcrastinationModal />
      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <WorkspaceProvider>
      <AppShell />
    </WorkspaceProvider>
  );
}
