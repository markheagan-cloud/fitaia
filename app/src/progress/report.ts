/**
 * Bilan de la semaine (FITAIA 2.0, modules 10 et 15) : ce qui a été fait du lundi au dimanche, comparé à la semaine
 * d'avant, et au plus deux pistes concrètes. Logique pure, testée dans tests/progress-report.test.ts.
 * Règles : uniquement des données enregistrées ; aucune injonction à maigrir ; « pas assez de données » plutôt qu'un chiffre faux.
 */
import type { MealEntry } from '@/data/content';
import type { WeightEntry } from '@/store/profile';
import { sessionMinutes, dayKeyOf, type Session } from '@/training/stats';
import { average, dateOfKey, shiftKey, type Goals } from '@/nutrition/journal';
import type { activeDays } from './lab';

export type ReportInput = {
  active: ReturnType<typeof activeDays>;
  meals: Record<string, MealEntry[]>;
  sessions: Session[];
  weights: WeightEntry[];
  /** minutes de sommeil par jour (nuit rattachée au réveil) */
  sleepMin: Record<string, number>;
  /** ml d'eau par jour */
  waterMl: Record<string, number>;
  goals: Goals;
};

export type WeekNumbers = { activeDays: number; sessions: number; minutes: number; meals: number; challenges: number };
export type Report = {
  start: string;
  end: string;
  label: string;
  complete: boolean;
  /** jours écoulés de la semaine (7 si terminée) */
  days: number;
  cur: WeekNumbers;
  prev: WeekNumbers;
  nutrition: { days: number; kcal: number; p: number; kcalPct: number | null; pPct: number | null };
  weight: { avg: number | null; prevAvg: number | null; delta: number | null; count: number };
  sleep: number | null;
  water: number | null;
  best: string | null;
  tips: string[];
};

const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const fmtDay = (k: string) => { const d = dateOfKey(k); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };

/** Lundi de la semaine qui contient `day`. */
export function mondayOf(day: string): string {
  return shiftKey(day, -((dateOfKey(day).getDay() + 6) % 7));
}

function numbers(inp: ReportInput, keys: string[]): WeekNumbers {
  const out: WeekNumbers = { activeDays: 0, sessions: 0, minutes: 0, meals: 0, challenges: 0 };
  const set = new Set(keys);
  for (const k of keys) {
    const a = inp.active.get(k);
    if (!a) continue;
    out.activeDays += 1;
    out.meals += a.meals;
    out.challenges += a.challenges;
  }
  for (const s of inp.sessions) if (s.endedAt && set.has(dayKeyOf(s.startedAt))) { out.sessions += 1; out.minutes += sessionMinutes(s); }
  return out;
}

const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);

export function weeklyReport(inp: ReportInput, weekStart: string, today: string): Report {
  const keys = Array.from({ length: 7 }, (_, i) => shiftKey(weekStart, i)).filter((k) => k <= today);
  const prevKeys = Array.from({ length: keys.length }, (_, i) => shiftKey(weekStart, i - 7));
  const end = shiftKey(weekStart, 6);
  const cur = numbers(inp, keys);
  const prev = numbers(inp, prevKeys);

  const av = average(inp.meals, keys);
  const nutrition = {
    days: av.days, kcal: av.kcal, p: av.p,
    kcalPct: av.days ? Math.round((av.kcal / inp.goals.kcal) * 100) : null,
    pPct: av.days ? Math.round((av.p / inp.goals.p) * 100) : null,
  };

  const wIn = (ks: string[]) => inp.weights.filter((w) => ks.includes(w.day)).map((w) => w.kg);
  const wCur = wIn(keys);
  const wPrev = wIn(Array.from({ length: 7 }, (_, i) => shiftKey(weekStart, i - 7)));
  const r1 = (n: number | null) => (n == null ? null : Math.round(n * 10) / 10);
  const wAvg = r1(mean(wCur));
  const wPrevAvg = r1(mean(wPrev));
  const weight = { avg: wAvg, prevAvg: wPrevAvg, delta: wAvg != null && wPrevAvg != null ? r1(wAvg - wPrevAvg) : null, count: wCur.length };

  const sleepVals = keys.map((k) => inp.sleepMin[k] ?? 0).filter((v) => v > 0);
  const waterVals = keys.map((k) => inp.waterMl[k] ?? 0).filter((v) => v > 0);
  const sleep = sleepVals.length >= 2 ? Math.round(mean(sleepVals)!) : null;
  const water = waterVals.length >= 2 ? Math.round(mean(waterVals)!) : null;

  // point fort : la plus belle progression, sinon ce qui a été le plus régulier
  let best: string | null = null;
  if (cur.activeDays > 0) {
    if (cur.sessions > prev.sessions && cur.sessions >= 2) best = cur.sessions + ' séances, ' + (cur.sessions - prev.sessions) + ' de plus que la semaine d’avant.';
    else if (cur.activeDays > prev.activeDays && cur.activeDays >= 3) best = cur.activeDays + ' jours actifs, ' + (cur.activeDays - prev.activeDays) + ' de plus que la semaine d’avant.';
    else if (nutrition.days >= 5) best = 'Repas notés ' + nutrition.days + ' jours sur ' + keys.length + ' : ton journal est fiable.';
    else if (cur.challenges >= 3) best = cur.challenges + ' défis réussis.';
    else if (sleep != null && sleep >= 7 * 60) best = 'Sommeil moyen de ' + Math.floor(sleep / 60) + ' h ' + String(sleep % 60).padStart(2, '0') + '.';
    else best = cur.activeDays + ' jour' + (cur.activeDays > 1 ? 's' : '') + ' actif' + (cur.activeDays > 1 ? 's' : '') + ' : chaque jour compte.';
  }

  // pistes : 2 au maximum, concrètes, dans cet ordre de priorité
  const tips: string[] = [];
  if (cur.activeDays === 0) tips.push('Commence petit : un repas noté ou le défi du jour suffit pour relancer la semaine.');
  if (nutrition.days === 0 && cur.activeDays > 0) tips.push('Aucun repas noté : une photo ou un code-barres par jour suffit pour voir ta nutrition ici.');
  if (nutrition.days > 0 && nutrition.days < Math.min(4, keys.length)) tips.push('Note au moins un repas par jour : les moyennes deviennent fiables à partir de 4 jours.');
  if (nutrition.days >= 3 && nutrition.pPct != null && nutrition.pPct < 80) tips.push('Protéines à ' + nutrition.pPct + ' % de ton repère : ajoute une source au petit-déjeuner (œufs, yaourt grec, fromage blanc).');
  if (cur.sessions === 0 && cur.activeDays > 0) tips.push('Aucune séance cette semaine : une séance de 20 minutes compte déjà.');
  if (sleep != null && sleep < 7 * 60) tips.push('Sommeil moyen sous 7 h : essaie de te coucher 30 minutes plus tôt deux soirs.');
  if (water != null && water < 1500) tips.push('Moins de 1,5 L d’eau par jour : garde une bouteille à portée de main.');

  const complete = keys.length === 7;
  return {
    start: weekStart, end, complete, days: keys.length,
    label: 'Du ' + fmtDay(weekStart) + ' au ' + fmtDay(end) + (complete ? '' : ' (en cours)'),
    cur, prev, nutrition, weight, sleep, water, best, tips: tips.slice(0, 2),
  };
}

/** Phrase neutre sur le poids de la semaine (moyennes, jamais un jugement). */
export function reportWeightLine(r: Report): string {
  if (r.weight.avg == null) return 'Pas de pesée cette semaine.';
  const fmt = (n: number) => String(Math.abs(n)).replace('.', ',');
  if (r.weight.delta == null) return 'Moyenne de la semaine : ' + fmt(r.weight.avg) + ' kg (pas de pesée la semaine d’avant pour comparer).';
  if (Math.abs(r.weight.delta) < 0.2) return 'Moyenne stable : ' + fmt(r.weight.avg) + ' kg.';
  return 'Moyenne ' + fmt(r.weight.avg) + ' kg, ' + (r.weight.delta < 0 ? 'en baisse' : 'en hausse') + ' de ' + fmt(r.weight.delta) + ' kg sur la semaine d’avant.';
}

/** Texte à partager (sans poids : le bilan partagé ne montre que les actions). */
export function reportText(r: Report): string {
  const lines = [
    'Mon bilan FITAIA · ' + r.label,
    r.cur.activeDays + ' jour' + (r.cur.activeDays > 1 ? 's' : '') + ' actif' + (r.cur.activeDays > 1 ? 's' : '') + ' sur ' + r.days,
    r.cur.sessions + ' séance' + (r.cur.sessions > 1 ? 's' : '') + (r.cur.minutes ? ' (' + r.cur.minutes + ' min)' : ''),
    r.cur.meals + ' repas notés · ' + r.cur.challenges + ' défi' + (r.cur.challenges > 1 ? 's' : '') + ' réussi' + (r.cur.challenges > 1 ? 's' : ''),
  ];
  if (r.best) lines.push('Point fort : ' + r.best);
  return lines.join('\n');
}
