/** Apprendre : leçons lues et réponses aux quiz (AsyncStorage, clé fitaia-apprendre). Aucun point ni récompense attaché. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type State = {
  read: string[];
  answers: Record<string, (number | null)[]>;
  markRead: (id: string) => void;
  answer: (id: string, question: number, option: number) => void;
  retry: (id: string) => void;
};

export const useLearn = create<State>()(
  persist(
    (set) => ({
      read: [],
      answers: {},
      markRead: (id) => set((s) => (s.read.includes(id) ? s : { read: [...s.read, id] })),
      answer: (id, question, option) =>
        set((s) => {
          const cur = [...(s.answers[id] ?? [])];
          if (cur[question] != null) return s; // une réponse donnée ne se change pas : « Refaire le quiz » repart à zéro
          while (cur.length < question) cur.push(null);
          cur[question] = option;
          return { answers: { ...s.answers, [id]: cur } };
        }),
      retry: (id) => set((s) => ({ answers: { ...s.answers, [id]: [] } })),
    }),
    { name: 'fitaia-apprendre', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: (s) => ({ read: s.read, answers: s.answers }) },
  ),
);
