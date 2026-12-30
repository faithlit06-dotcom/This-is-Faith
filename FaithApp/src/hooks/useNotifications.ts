import { useEffect, useRef, useState } from 'react';
import type { ReminderSetting } from '../types';

export type BrowserNotificationPermission = 'supported-granted' | 'supported-default' | 'supported-denied' | 'unsupported';

export interface ActiveInAppReminder {
  id: string;
  label: string;
  category: string;
  time: string;
}

export function getBrowserNotificationStatus(): BrowserNotificationPermission {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') return 'supported-granted';
  if (Notification.permission === 'denied') return 'supported-denied';
  return 'supported-default';
}

export function useReminders(reminders: ReminderSetting[]) {
  const [permissionStatus, setPermissionStatus] = useState<BrowserNotificationPermission>(
    getBrowserNotificationStatus,
  );
  const [activeReminder, setActiveReminder] = useState<ActiveInAppReminder | null>(null);
  const firedMinuteRef = useRef<Record<string, string>>({});

  const requestPermission = async (): Promise<BrowserNotificationPermission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermissionStatus('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      const next: BrowserNotificationPermission =
        result === 'granted'
          ? 'supported-granted'
          : result === 'denied'
            ? 'supported-denied'
            : 'supported-default';
      setPermissionStatus(next);
      return next;
    } catch {
      const fallback = getBrowserNotificationStatus();
      setPermissionStatus(fallback);
      return fallback;
    }
  };

  const triggerTestReminder = (reminder: ReminderSetting) => {
    if (permissionStatus === 'supported-granted' && 'Notification' in window) {
      try {
        new Notification(`THIS IS FAITH — ${reminder.label}`, {
          body: `${reminder.category} reminder (${reminder.time})`,
          icon: '/pwa-192x192.png',
        });
      } catch {
        // Fallback to in-app reminder below
      }
    }
    setActiveReminder({
      id: `${reminder.id}-${Date.now()}`,
      label: reminder.label,
      category: reminder.category,
      time: reminder.time,
    });
  };

  useEffect(() => {
    const checkDueReminders = () => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const dateStamp = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${currentHHMM}`;
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const todayName = dayNames[now.getDay()];
      const isWeekday = now.getDay() >= 1 && now.getDay() <= 5;

      for (const rem of reminders) {
        if (!rem.enabled || rem.time !== currentHHMM) continue;
        if (rem.frequency === 'Weekdays' && !isWeekday) continue;
        if (rem.frequency === 'Weekly' && rem.dayOfWeek && rem.dayOfWeek !== todayName) continue;
        if (firedMinuteRef.current[rem.id] === dateStamp) continue;

        firedMinuteRef.current[rem.id] = dateStamp;

        if (permissionStatus === 'supported-granted' && 'Notification' in window) {
          try {
            new Notification(`THIS IS FAITH — ${rem.label}`, {
              body: `${rem.category} — ready when you are.`,
              icon: '/pwa-192x192.png',
            });
          } catch {
            // In-app banner still fires below
          }
        }

        setActiveReminder({
          id: `${rem.id}-${dateStamp}`,
          label: rem.label,
          category: rem.category,
          time: rem.time,
        });
      }
    };

    const interval = window.setInterval(checkDueReminders, 30000);
    return () => window.clearInterval(interval);
  }, [reminders, permissionStatus]);

  return {
    permissionStatus,
    requestPermission,
    activeReminder,
    dismissActiveReminder: () => setActiveReminder(null),
    triggerTestReminder,
  };
}
