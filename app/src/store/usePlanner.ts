/**
 * Planning des repas et liste de courses, gardés sur le téléphone (AsyncStorage, clé fitaia-planning).
 * Vide au départ : rien n'est planifié tant que la personne ne choisit pas une recette ou ne demande pas de remplir.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Plan, PlanSlot } from '@/kitchen/planner';

export type ShopExtra = { id: string; name: string; done: boolean };

type PlannerState = {
  plan: Plan;
  /** Aliments cochés dans la liste de courses (par nom d'aliment). */
  checked: string[];
  extras: ShopExtra[];
  setSlot: (day: string, slot: PlanSlot, recipeId: string | null, servings?: number) => void;
  setServings: (day: string, slot: PlanSlot, servings: number) => void;
  setPlan: (plan: Plan) => void;
  clearDays: (days: string[]) => void;
  toggleChecked: (food: string) => void;
  uncheckAll: () => void;
  addExtra: (name: string) => void;
  toggleExtra: (id: string) => void;
  removeExtra: (id: string) => void;
};

let seq = 0;
const xid = () => 'x' + Date.now().toString(36) + (seq++).toString(36);

export const usePlanner = create<PlannerState>()(
  persist(
    (set, get) => ({
      plan: {},
      checked: [],
      extras: [],
      setSlot: (day, slot, recipeId, servings) => {
        const plan = { ...get().plan };
        const d = { ...(plan[day] ?? {}) };
        if (recipeId) d[slot] = { id: recipeId, servings: Math.max(1, Math.min(8, servings ?? d[slot]?.servings ?? 1)) };
        else delete d[slot];
        if (Object.keys(d).length) plan[day] = d;
        else delete plan[day];
        set({ plan });
      },
      setServings: (day, slot, servings) => {
        const cur = get().plan[day]?.[slot];
        if (cur) get().setSlot(day, slot, cur.id, servings);
      },
      setPlan: (plan) => set({ plan }),
      clearDays: (days) => {
        const plan = { ...get().plan };
        for (const d of days) delete plan[d];
        set({ plan });
      },
      toggleChecked: (food) => {
        const c = get().checked;
        set({ checked: c.includes(food) ? c.filter((x) => x !== food) : [...c, food] });
      },
      uncheckAll: () => set({ checked: [], extras: get().extras.map((e) => ({ ...e, done: false })) }),
      addExtra: (name) => {
        const n = name.trim().slice(0, 60);
        if (n) set({ extras: [...get().extras, { id: xid(), name: n, done: false }] });
      },
      toggleExtra: (id) => set({ extras: get().extras.map((e) => (e.id === id ? { ...e, done: !e.done } : e)) }),
      removeExtra: (id) => set({ extras: get().extras.filter((e) => e.id !== id) }),
    }),
    { name: 'fitaia-planning', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);
