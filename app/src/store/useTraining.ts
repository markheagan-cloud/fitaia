/**
 * Carnet d'entraînement : séance en cours, séances terminées, programmes et minuteur de repos. Gardé sur le téléphone
 * (AsyncStorage) : une séance commencée survit à la fermeture de l'app. Aucune donnée inventée : vide au départ.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { STARTER_ROUTINES, exerciseById } from '@/training/exercises';
import { counts, previousSets, type Session, type SetType, type WSet } from '@/training/stats';

export type RoutineItem = { exId: string; sets: number; reps?: number; group?: string };
export type Routine = { id: string; name: string; items: RoutineItem[]; createdAt: number; note?: string };

type TrainingState = {
  active: Session | null;
  sessions: Session[];
  routines: Routine[];
  /** Repos par défaut entre deux séries (secondes). 0 = pas de minuteur. */
  restSec: number;
  restEnd: number | null;
  restTotal: number;
  start: (opts?: { routineId?: string; name?: string }) => void;
  rename: (name: string) => void;
  addExercise: (exId: string) => void;
  removeExercise: (i: number) => void;
  moveExercise: (i: number, dir: -1 | 1) => void;
  addSet: (i: number) => void;
  removeSet: (i: number, j: number) => void;
  updateSet: (i: number, j: number, patch: Partial<WSet>) => void;
  /** Valide / dé-valide une série. Rend true si la série vient d'être validée (le minuteur de repos démarre). */
  toggleSet: (i: number, j: number) => boolean;
  cycleType: (i: number, j: number) => void;
  setNote: (i: number, note: string) => void;
  /** Termine la séance (séries vides retirées). Rend la séance enregistrée, ou null s'il n'y avait rien de validé. */
  finish: (now?: number) => Session | null;
  discard: () => void;
  deleteSession: (id: string) => void;
  saveRoutine: (name: string, fromSessionId: string) => Routine | null;
  /** Crée ou remplace un programme écrit à la main (création de zéro, modification). */
  upsertRoutine: (r: { id?: string; name: string; items: RoutineItem[]; note?: string }) => Routine | null;
  duplicateRoutine: (id: string) => Routine | null;
  /** Remplace un exercice de la séance en cours par une alternative (séries gardées, valeurs remises à zéro). */
  replaceExercise: (i: number, exId: string) => void;
  /** Lie l'exercice i au suivant en superset (ou l'en détache). */
  toggleSuperset: (i: number) => void;
  toggleRpe: (i: number) => void;
  deleteRoutine: (id: string) => void;
  setRestSec: (s: number) => void;
  startRest: (sec?: number) => void;
  addRest: (sec: number) => void;
  stopRest: () => void;
};

let seq = 0;
export const uid = (p: string) => p + Date.now().toString(36) + (seq++).toString(36) + Math.random().toString(36).slice(2, 6);

const emptySet = (type: SetType = 'normal'): WSet => ({ id: uid('s'), kg: null, reps: null, sec: null, done: false, type });

/** Nouvelles séries pré-remplies avec celles de la dernière fois (la personne n'a qu'à valider ou corriger). */
function seededSets(sessions: Session[], exId: string, n: number, reps?: number): WSet[] {
  const prev = previousSets(sessions, exId).filter((s) => s.type !== 'echauffement');
  return Array.from({ length: Math.max(1, n) }, (_, k) => {
    const p = prev[k] ?? prev[prev.length - 1];
    const hint = { kg: p?.kg ?? null, reps: p?.reps ?? reps ?? null, sec: p?.sec ?? null };
    return { ...emptySet(), ...(hint.kg !== null || hint.reps !== null || hint.sec !== null ? { hint } : {}) };
  });
}

function mutate(get: () => TrainingState, set: (p: Partial<TrainingState>) => void, f: (s: Session) => Session) {
  const a = get().active;
  if (a) set({ active: f(a) });
}

const allRoutines = (mine: Routine[]) => [...mine, ...STARTER_ROUTINES.map((r) => ({ id: r.id, name: r.name, items: r.items, createdAt: 0, note: r.sub }))];
export const findRoutine = (mine: Routine[], id: string) => allRoutines(mine).find((r) => r.id === id);

export const useTraining = create<TrainingState>()(
  persist(
    (set, get) => ({
      active: null,
      sessions: [],
      routines: [],
      restSec: 90,
      restEnd: null,
      restTotal: 0,
      start: (opts = {}) => {
        if (get().active) return;
        const r = opts.routineId ? findRoutine(get().routines, opts.routineId) : undefined;
        const h = new Date().getHours();
        const name = opts.name ?? r?.name ?? (h < 11 ? 'Séance du matin' : h < 17 ? 'Séance de l’après-midi' : 'Séance du soir');
        const sessions = get().sessions;
        set({
          active: {
            id: uid('w'),
            name,
            startedAt: Date.now(),
            endedAt: null,
            routineId: r?.id,
            exercises: (r?.items ?? []).filter((x) => exerciseById(x.exId)).map((x) => ({ exId: x.exId, sets: seededSets(sessions, x.exId, x.sets, x.reps), ...(x.group ? { group: x.group } : {}) })),
          },
          restEnd: null,
        });
      },
      rename: (name) => mutate(get, set, (s) => ({ ...s, name: name.slice(0, 40) })),
      addExercise: (exId) => mutate(get, set, (s) => ({ ...s, exercises: [...s.exercises, { exId, sets: seededSets(get().sessions, exId, Math.max(1, Math.min(4, previousSets(get().sessions, exId).filter((x) => x.type !== 'echauffement').length || 3))) }] })),
      removeExercise: (i) => mutate(get, set, (s) => ({ ...s, exercises: s.exercises.filter((_, k) => k !== i) })),
      moveExercise: (i, dir) =>
        mutate(get, set, (s) => {
          const j = i + dir;
          if (j < 0 || j >= s.exercises.length) return s;
          const ex = [...s.exercises];
          [ex[i], ex[j]] = [ex[j], ex[i]];
          return { ...s, exercises: ex };
        }),
      addSet: (i) =>
        mutate(get, set, (s) => ({
          ...s,
          exercises: s.exercises.map((x, k) => {
            if (k !== i) return x;
            const last = x.sets[x.sets.length - 1];
            const hint = last ? { kg: last.kg ?? last.hint?.kg ?? null, reps: last.reps ?? last.hint?.reps ?? null, sec: last.sec ?? last.hint?.sec ?? null } : undefined;
            return { ...x, sets: [...x.sets, { ...emptySet(), ...(hint ? { hint } : {}) }] };
          }),
        })),
      removeSet: (i, j) => mutate(get, set, (s) => ({ ...s, exercises: s.exercises.map((x, k) => (k === i ? { ...x, sets: x.sets.filter((_, l) => l !== j) } : x)) })),
      updateSet: (i, j, patch) =>
        mutate(get, set, (s) => ({ ...s, exercises: s.exercises.map((x, k) => (k === i ? { ...x, sets: x.sets.map((st, l) => (l === j ? { ...st, ...patch } : st)) } : x)) })),
      toggleSet: (i, j) => {
        const a = get().active;
        const st = a?.exercises[i]?.sets[j];
        if (!a || !st) return false;
        const ex = exerciseById(a.exercises[i].exId);
        const next = !st.done;
        // valider une case vide reprend les valeurs proposées en gris (celles de la dernière fois)
        const filled = next ? { kg: st.kg ?? st.hint?.kg ?? null, reps: st.reps ?? st.hint?.reps ?? null, sec: st.sec ?? st.hint?.sec ?? null } : {};
        if (next && ex && !counts({ ...st, ...filled, done: true }, ex.kind)) return false;
        get().updateSet(i, j, { ...filled, done: next });
        // superset : pas de repos entre les exercices enchaînés, seulement après le dernier du groupe
        const g = a.exercises[i].group;
        const chained = !!g && a.exercises[i + 1]?.group === g;
        if (next && get().restSec > 0 && !chained) get().startRest();
        return next;
      },
      cycleType: (i, j) => {
        const st = get().active?.exercises[i]?.sets[j];
        if (st) get().updateSet(i, j, { type: st.type === 'normal' ? 'echauffement' : st.type === 'echauffement' ? 'degressive' : 'normal' });
      },
      setNote: (i, note) => mutate(get, set, (s) => ({ ...s, exercises: s.exercises.map((x, k) => (k === i ? { ...x, note: note.slice(0, 200) } : x)) })),
      finish: (now = Date.now()) => {
        const a = get().active;
        if (!a) return null;
        const exercises = a.exercises
          .map((x) => ({ ...x, sets: x.sets.filter((st) => st.done).map(({ hint: _h, ...st }) => st) }))
          .filter((x) => x.sets.length > 0);
        if (!exercises.length) return null;
        const done: Session = { ...a, exercises, endedAt: now };
        set({ active: null, sessions: [done, ...get().sessions], restEnd: null });
        return done;
      },
      discard: () => set({ active: null, restEnd: null }),
      deleteSession: (id) => set({ sessions: get().sessions.filter((s) => s.id !== id) }),
      saveRoutine: (name, fromSessionId) => {
        const s = get().sessions.find((x) => x.id === fromSessionId);
        if (!s) return null;
        const r: Routine = {
          id: uid('r'),
          name: name.trim().slice(0, 40) || s.name,
          createdAt: Date.now(),
          items: s.exercises.map((x) => ({ exId: x.exId, sets: x.sets.filter((st) => st.type !== 'echauffement').length || x.sets.length, ...(x.group ? { group: x.group } : {}) })),
        };
        set({ routines: [r, ...get().routines] });
        return r;
      },
      upsertRoutine: (r) => {
        const items = r.items.filter((x) => exerciseById(x.exId)).map((x) => ({ ...x, sets: Math.max(1, Math.min(10, Math.round(x.sets))), ...(x.reps ? { reps: Math.max(1, Math.min(100, Math.round(x.reps))) } : {}) }));
        if (!items.length) return null;
        const old = r.id ? get().routines.find((x) => x.id === r.id) : undefined;
        const next: Routine = { id: old?.id ?? uid('r'), name: r.name.trim().slice(0, 40) || 'Mon programme', items, createdAt: old?.createdAt ?? Date.now(), ...(r.note ? { note: r.note.slice(0, 300) } : {}) };
        set({ routines: old ? get().routines.map((x) => (x.id === old.id ? next : x)) : [next, ...get().routines] });
        return next;
      },
      duplicateRoutine: (id) => {
        const src = findRoutine(get().routines, id);
        if (!src) return null;
        const copy: Routine = { id: uid('r'), name: (src.name + ' (copie)').slice(0, 40), items: src.items.map((x) => ({ ...x })), createdAt: Date.now() };
        set({ routines: [copy, ...get().routines] });
        return copy;
      },
      replaceExercise: (i, exId) =>
        mutate(get, set, (s) => ({
          ...s,
          exercises: s.exercises.map((x, k) => (k === i ? { ...x, exId, sets: seededSets(get().sessions, exId, x.sets.filter((st) => st.type !== 'echauffement').length || 3) } : x)),
        })),
      toggleSuperset: (i) =>
        mutate(get, set, (s) => {
          const a = s.exercises[i];
          const b = s.exercises[i + 1];
          if (!a || !b) return s;
          const linked = !!a.group && a.group === b.group;
          const ex = s.exercises.map((x) => ({ ...x }));
          if (linked) {
            // détache le suivant (et ceux d'après) du groupe
            for (let k = i + 1; k < ex.length && ex[k].group === a.group; k++) delete ex[k].group;
            if (!ex.some((x, k) => k !== i && x.group === a.group)) delete ex[i].group;
          } else {
            const g = a.group ?? uid('g');
            ex[i].group = g;
            ex[i + 1].group = g;
          }
          return { ...s, exercises: ex };
        }),
      toggleRpe: (i) => mutate(get, set, (s) => ({ ...s, exercises: s.exercises.map((x, k) => (k === i ? { ...x, rpe: !x.rpe } : x)) })),
      deleteRoutine: (id) => set({ routines: get().routines.filter((r) => r.id !== id) }),
      setRestSec: (s) => set({ restSec: Math.max(0, Math.min(600, s)) }),
      startRest: (sec) => {
        const d = sec ?? get().restSec;
        if (d > 0) set({ restEnd: Date.now() + d * 1000, restTotal: d });
      },
      addRest: (sec) => {
        const end = get().restEnd;
        if (!end) return;
        const left = end + sec * 1000 - Date.now();
        if (left <= 0) set({ restEnd: null });
        else set({ restEnd: end + sec * 1000, restTotal: Math.max(get().restTotal + sec, 1) });
      },
      stopRest: () => set({ restEnd: null }),
    }),
    {
      name: 'fitaia-entrainement',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ active: s.active, sessions: s.sessions, routines: s.routines, restSec: s.restSec, restEnd: s.restEnd, restTotal: s.restTotal }),
    },
  ),
);

export const allRoutinesOf = allRoutines;
