/**
 * Préférences nutrition gardées sur le téléphone (AsyncStorage, clé fitaia-nutrition) : repas favoris et objectifs
 * de macros et de fibres réglés à la main. Vide au départ ; les objectifs non réglés suivent les repères par défaut.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Meal } from '@/data/content';
import { mealKey, type CustomGoals } from '@/nutrition/journal';

type NutritionState = {
  favorites: Meal[];
  goals: CustomGoals;
  /** Ajoute ou retire un favori (même nom et mêmes calories = même repas). Renvoie true s'il est maintenant favori. */
  toggleFavorite: (m: Meal) => boolean;
  setGoals: (g: CustomGoals) => void;
  resetGoals: () => void;
};

export const MAX_FAVORITES = 24;

export const useNutrition = create<NutritionState>()(
  persist(
    (set, get) => ({
      favorites: [],
      goals: {},
      toggleFavorite: (m) => {
        const k = mealKey(m);
        const favs = get().favorites;
        if (favs.some((f) => mealKey(f) === k)) {
          set({ favorites: favs.filter((f) => mealKey(f) !== k) });
          return false;
        }
        const clean: Meal = { name: m.name.trim(), kcal: m.kcal, p: m.p, g: m.g, l: m.l, score: m.score, items: m.items, origin: m.origin };
        if (m.fib != null) clean.fib = m.fib;
        set({ favorites: [clean, ...favs].slice(0, MAX_FAVORITES) });
        return true;
      },
      setGoals: (g) => set({ goals: { ...get().goals, ...g } }),
      resetGoals: () => set({ goals: {} }),
    }),
    { name: 'fitaia-nutrition', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export const isFavorite = (favs: Meal[], m: Pick<Meal, 'name' | 'kcal'>) => favs.some((f) => mealKey(f) === mealKey(m));
