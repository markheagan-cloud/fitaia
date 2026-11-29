/**
 * « Mes progrès » (module 10), logique pure testée dans tests/progress-lab.test.ts : jours actifs, grille de régularité,
 * comparaison avec le mois précédent à date égale, tendance du poids et règle des Points FITAIA pour une séance.
 * Règle produit : on montre la régularité et les actions, jamais un classement de kilos ni une injonction à maigrir.
 */
import type { MealEntry } from '@/data/content';
import type { WeightEntry } from '@/store/profile';
import type { DayStats } from '@/store/economy';
import { counts, dayKeyOf, sessionMinutes, type Session } from '@/training/stats';
import { exerciseById } from '@/training/exercises';
import { dateOfKey, keyOf, shiftKey } from '@/nutrition/journal';

/** Une séance de salle rapporte des Points FITAIA si elle compte au moins 2 séries réelles (hors échauffement) et 5 minutes. */
export const SESSION_MIN_SETS = 2;
export const SESSION_MIN_MINUTES = 5;

export function realSets(s: Session): number {
  return s.exercises.reduce((n, x) => {
    const kind = exerciseById(x.exId)?.kind ?? 'charge';
    return n + x.sets.filter((st) => st.done && st.type !== 'echauffement' && counts(st, kind)).length;
  }, 0);
}

export function sessionEarnsPoints(s: Session): boolean {
  return !!s.endedAt && realSets(s) >= SESSION_MIN_SETS && sessionMinutes(s) >= SESSION_MIN_MINUTES;
}

export type ActiveSources = { meals: Record<string, MealEntry[]>; sessions: Session[]; history: Record<string, DayStats> };

/** Jours où quelque chose a vraiment été fait : un repas noté, une séance terminée ou un défi réussi. */
export function activeDays(src: ActiveSources): Map<string, { meals: number; sessions: number; challenges: number }> {
  const out = new Map<string, { meals: number; sessions: number; challenges: number }>();
  const bump = (k: string, f: 'meals' | 'sessions' | 'challenges', n = 1) => {
    const cur = out.get(k) ?? { meals: 0, sessions: 0, challenges: 0 };
    cur[f] += n;
    out.set(k, cur);
  };
  for (const [k, list] of Object.entries(src.meals)) {
    const n = list.filter((m) => !m.id.startsWith('reprise-')).length;
    if (n) bump(k, 'meals', n);
  }
  for (const s of src.sessions) if (s.endedAt) bump(dayKeyOf(s.startedAt), 'sessions');
  for (const [k, d] of Object.entries(src.history)) if ((d.challenges ?? 0) > 0) bump(k, 'challenges', d.challenges);
  return out;
}

export type GridCell = { key: string; level: 0 | 1 | 2 | 3; future: boolean };

/**
 * Grille de régularité : `weeks` colonnes (lundi → dimanche), la dernière contient `today`.
 * Niveau : 0 rien, 1 une chose, 2 deux types d'actions, 3 les trois (repas, séance, défi).
 */
export function activityGrid(active: ReturnType<typeof activeDays>, today: string, weeks = 12): GridCell[][] {
  const d = dateOfKey(today);
  const monday = shiftKey(today, -((d.getDay() + 6) % 7));
  const first = shiftKey(monday, -7 * (weeks - 1));
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const key = shiftKey(first, w * 7 + i);
      const a = active.get(key);
      const kinds = a ? Number(a.meals > 0) + Number(a.sessions > 0) + Number(a.challenges > 0) : 0;
      return { key, level: Math.min(3, kinds) as GridCell['level'], future: key > today };
    }),
  );
}

export type MonthNumbers = { activeDays: number; sessions: number; meals: number; challenges: number };
export type MonthCompare = { cur: MonthNumbers; prev: MonthNumbers; days: number; label: string; prevLabel: string };

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** Ce mois-ci (du 1er à aujourd'hui) face au mois précédent sur le même nombre de jours : une comparaison juste. */
export function monthCompare(active: ReturnType<typeof activeDays>, today: string): MonthCompare {
  const d = dateOfKey(today);
  const days = d.getDate();
  const sum = (y: number, m: number): MonthNumbers => {
    const last = new Date(y, m + 1, 0).getDate();
    const out = { activeDays: 0, sessions: 0, meals: 0, challenges: 0 };
    for (let i = 1; i <= Math.min(days, last); i++) {
      const a = active.get(keyOf(new Date(y, m, i, 12)));
      if (!a) continue;
      out.activeDays += 1;
      out.sessions += a.sessions;
      out.meals += a.meals;
      out.challenges += a.challenges;
    }
    return out;
  };
  const pm = d.getMonth() === 0 ? 11 : d.getMonth() - 1;
  const py = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear();
  return { cur: sum(d.getFullYear(), d.getMonth()), prev: sum(py, pm), days, label: MONTHS[d.getMonth()], prevLabel: MONTHS[pm] };
}

/** Plus longue suite de jours actifs consécutifs, et la suite en cours (aujourd'hui pas encore actif ne la casse pas). */
export function activeStreaks(active: ReturnType<typeof activeDays>, today: string): { current: number; best: number } {
  const keys = [...active.keys()].sort();
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const k of keys) {
    run = prev && shiftKey(prev, 1) === k ? run + 1 : 1;
    best = Math.max(best, run);
    prev = k;
  }
  let current = 0;
  let k = active.has(today) ? today : shiftKey(today, -1);
  while (active.has(k)) {
    current += 1;
    k = shiftKey(k, -1);
  }
  return { current, best };
}

export type WeightPoint = { day: string; kg: number; avg: number };

/** Pesées des `days` derniers jours avec leur moyenne glissante sur 7 jours (lisse les variations d'eau). */
export function weightSeries(weights: WeightEntry[], today: string, days = 90): WeightPoint[] {
  const from = shiftKey(today, -(days - 1));
  const sorted = [...weights].sort((a, b) => (a.day < b.day ? -1 : 1));
  return sorted
    .filter((w) => w.day >= from && w.day <= today)
    .map((w) => {
      const lo = shiftKey(w.day, -6);
      const win = sorted.filter((x) => x.day >= lo && x.day <= w.day);
      return { day: w.day, kg: w.kg, avg: Math.round((win.reduce((s, x) => s + x.kg, 0) / win.length) * 10) / 10 };
    });
}

/** Phrase neutre sur la tendance (moyennes, jamais un jugement). */
export function weightLine(series: WeightPoint[]): string {
  if (series.length < 2) return series.length ? 'Une seule pesée pour l’instant : la tendance apparaît à partir de deux.' : 'Aucune pesée sur cette période.';
  const a = series[0].avg;
  const b = series[series.length - 1].avg;
  const delta = Math.round((b - a) * 10) / 10;
  const span = Math.max(1, Math.round((dateOfKey(series[series.length - 1].day).getTime() - dateOfKey(series[0].day).getTime()) / 86400000));
  const fmt = (n: number) => String(Math.abs(n)).replace('.', ',');
  if (Math.abs(delta) < 0.3) return 'Moyenne stable sur ' + span + ' jours (' + fmt(b) + ' kg).';
  return 'Moyenne ' + (delta < 0 ? 'en baisse' : 'en hausse') + ' de ' + fmt(delta) + ' kg sur ' + span + ' jours.';
}
