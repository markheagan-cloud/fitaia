/**
 * Journal quotidien « Aujourd'hui » : eau, sommeil, ressenti du jour, jours de repos et ordre des modules de l'accueil.
 * Gardé sur le téléphone (AsyncStorage, clé fitaia-quotidien). Vide au départ : rien n'est jamais inventé, chaque
 * valeur porte sa provenance (saisie manuelle ou Santé).
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dayKey } from '@/store/economy';
import { DEFAULT_ORDER, type HomeModule } from '@/coach/today';

export type WaterEntry = { id: string; ml: number; at: number };
export type SleepSource = 'manuel' | 'sante';
/** Nuit rattachée au jour du réveil. */
export type SleepEntry = { minutes: number; bed?: string; wake?: string; source: SleepSource; at: number };
/** Ressenti déclaré par la personne (1 = très bas, 5 = très haut). */
export type CheckIn = { energy: number; fatigue: number; sore: string[]; note?: string; at: number };

type DailyState = {
  water: Record<string, WaterEntry[]>;
  /** null : objectif calculé depuis le poids (30 ml/kg, entre 1,5 et 3,5 L). */
  waterGoal: number | null;
  sleep: Record<string, SleepEntry>;
  checkins: Record<string, CheckIn>;
  restDays: string[];
  order: HomeModule[];
  hidden: HomeModule[];
  addWater: (ml: number, day?: string) => void;
  undoWater: (day?: string) => void;
  setWaterGoal: (ml: number | null) => void;
  setSleep: (e: Omit<SleepEntry, 'at'>, day?: string) => void;
  clearSleep: (day?: string) => void;
  setCheckIn: (c: Omit<CheckIn, 'at'>, day?: string) => void;
  toggleRestDay: (day?: string) => void;
  setLayout: (order: HomeModule[], hidden: HomeModule[]) => void;
  /** Dernier jour où la récompense « toutes les missions faites » a été demandée (une fois par jour, jamais rejouée). */
  missionsRewardDay: string | null;
  markMissionsRewarded: (day: string) => void;
};

let seq = 0;
const wid = () => 'w' + Date.now().toString(36) + (seq++).toString(36);
const clamp = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export const useDaily = create<DailyState>()(
  persist(
    (set, get) => ({
      water: {},
      waterGoal: null,
      sleep: {},
      checkins: {},
      restDays: [],
      order: DEFAULT_ORDER,
      hidden: [],
      addWater: (ml, day = dayKey()) => {
        const v = Math.round(clamp(ml, 0, 2000));
        if (!v) return;
        const list = get().water[day] ?? [];
        set({ water: { ...get().water, [day]: [...list, { id: wid(), ml: v, at: Date.now() }] } });
      },
      undoWater: (day = dayKey()) => {
        const list = get().water[day] ?? [];
        if (!list.length) return;
        set({ water: { ...get().water, [day]: list.slice(0, -1) } });
      },
      setWaterGoal: (ml) => set({ waterGoal: ml === null ? null : Math.round(clamp(ml, 500, 6000)) }),
      setSleep: (e, day = dayKey()) => {
        if (!(e.minutes > 0) || e.minutes > 16 * 60) return;
        set({ sleep: { ...get().sleep, [day]: { ...e, minutes: Math.round(e.minutes), at: Date.now() } } });
      },
      clearSleep: (day = dayKey()) => {
        const next = { ...get().sleep };
        delete next[day];
        set({ sleep: next });
      },
      setCheckIn: (c, day = dayKey()) =>
        set({ checkins: { ...get().checkins, [day]: { ...c, energy: clamp(Math.round(c.energy), 1, 5), fatigue: clamp(Math.round(c.fatigue), 1, 5), at: Date.now() } } }),
      toggleRestDay: (day = dayKey()) => {
        const r = get().restDays;
        set({ restDays: r.includes(day) ? r.filter((d) => d !== day) : [...r, day].slice(-120) });
      },
      setLayout: (order, hidden) => set({ order, hidden }),
      missionsRewardDay: null,
      markMissionsRewarded: (day) => set({ missionsRewardDay: day }),
    }),
    {
      name: 'fitaia-quotidien',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Un module ajouté plus tard apparaît à sa place par défaut chez quelqu'un qui avait déjà réorganisé.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<DailyState>;
        const order = (p.order ?? []).filter((m) => DEFAULT_ORDER.includes(m));
        for (const m of DEFAULT_ORDER) if (!order.includes(m)) order.splice(DEFAULT_ORDER.indexOf(m), 0, m);
        return { ...current, ...p, order, hidden: (p.hidden ?? []).filter((m) => DEFAULT_ORDER.includes(m)) };
      },
    },
  ),
);

export const waterTotal = (list: WaterEntry[] | undefined) => (list ?? []).reduce((a, w) => a + w.ml, 0);
