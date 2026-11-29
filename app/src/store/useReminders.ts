/** Réglages des rappels (AsyncStorage, clé fitaia-rappels). Le plan est appliqué par src/services/reminders.ts. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { DEFAULT_PREFS, type ReminderPrefs } from '@/services/reminderPlan';

type State = ReminderPrefs & { set: (p: Partial<ReminderPrefs>) => void; reset: () => void };

export const useReminders = create<State>()(
  persist(
    (set) => ({
      ...DEFAULT_PREFS,
      set: (p) => set(p),
      reset: () => set(DEFAULT_PREFS),
    }),
    { name: 'fitaia-rappels', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export const prefsOf = (s: State): ReminderPrefs => ({ enabled: s.enabled, defi: s.defi, soir: s.soir, bilan: s.bilan, quiet: s.quiet });
