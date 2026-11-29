/**
 * Journal nutritionnel, logique pure (testée dans tests/nutrition-journal.test.ts) : moment du repas, totaux d'un jour,
 * moyennes sur les jours réellement notés, repas fréquents, objectifs (calories, macros, fibres) et export CSV.
 * Rien ici ne récompense le fait de manger moins : les écarts sont donnés en chiffres, sans jugement.
 */
import type { Meal, MealEntry } from '@/data/content';
import { RULES } from '@/store/economy';

export type MealSlot = 'petit-dej' | 'dejeuner' | 'diner' | 'collation';
export const SLOTS: MealSlot[] = ['petit-dej', 'dejeuner', 'collation', 'diner'];
export const SLOT_LABEL: Record<MealSlot, string> = { 'petit-dej': 'Petit-déjeuner', dejeuner: 'Déjeuner', diner: 'Dîner', collation: 'Collation' };

/** Moment déduit de l'heure : 5 h–10 h 59 petit-déj, 11 h–14 h 59 déjeuner, 18 h–22 h 59 dîner, sinon collation. */
export function slotOfTime(at: number): MealSlot {
  const h = new Date(at).getHours();
  if (h >= 5 && h < 11) return 'petit-dej';
  if (h >= 11 && h < 15) return 'dejeuner';
  if (h >= 18 && h < 23) return 'diner';
  return 'collation';
}

/** Moment d'un repas : celui choisi par l'utilisateur, sinon celui de l'heure. */
export const slotOf = (m: Pick<MealEntry, 'at'> & { slot?: MealSlot }): MealSlot => m.slot ?? slotOfTime(m.at);

export type Totals = { kcal: number; p: number; g: number; l: number; fib: number; fibKnown: number; count: number };

/** Totaux d'une liste de repas. `fibKnown` = nombre de repas dont les fibres sont connues (les autres ne comptent pas 0). */
export function totals(list: MealEntry[]): Totals {
  return list.reduce<Totals>(
    (a, m) => ({
      kcal: a.kcal + m.kcal,
      p: a.p + m.p,
      g: a.g + m.g,
      l: a.l + m.l,
      fib: a.fib + (m.fib ?? 0),
      fibKnown: a.fibKnown + (m.fib != null ? 1 : 0),
      count: a.count + 1,
    }),
    { kcal: 0, p: 0, g: 0, l: 0, fib: 0, fibKnown: 0, count: 0 },
  );
}

/** Repas d'un jour groupés par moment, dans l'ordre de la journée. Les moments vides sont absents. */
export function bySlot(list: MealEntry[]): { slot: MealSlot; meals: MealEntry[]; kcal: number }[] {
  return SLOTS.map((slot) => {
    const meals = list.filter((m) => slotOf(m) === slot).sort((a, b) => a.at - b.at);
    return { slot, meals, kcal: meals.reduce((s, m) => s + m.kcal, 0) };
  }).filter((x) => x.meals.length > 0);
}

const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
/** Date locale (midi, pour éviter les changements d'heure) d'une clé AAAA-MM-JJ. */
export function dateOfKey(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function shiftKey(k: string, days: number): string {
  const d = dateOfKey(k);
  d.setDate(d.getDate() + days);
  return keyOf(d);
}
/** Les 7 jours (lundi → dimanche) de la semaine qui contient `k`. */
export function weekKeys(k: string): string[] {
  const d = dateOfKey(k);
  const monday = shiftKey(k, -((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => shiftKey(monday, i));
}

/** Ignore les lignes de reprise (repas comptés avant l'existence du journal, sans détail). */
const real = (list: MealEntry[] | undefined) => (list ?? []).filter((m) => !m.id.startsWith('reprise-'));

export type Average = { days: number; kcal: number; p: number; g: number; l: number; fib: number | null };

/** Moyenne par jour sur les jours de `keys` où au moins un repas est noté (un jour sans saisie n'est pas un jour à 0). */
export function average(meals: Record<string, MealEntry[]>, keys: string[]): Average {
  const days = keys.map((k) => totals(real(meals[k]))).filter((x) => x.count > 0);
  const n = days.length;
  if (!n) return { days: 0, kcal: 0, p: 0, g: 0, l: 0, fib: null };
  const sum = (f: (x: Totals) => number) => Math.round(days.reduce((s, x) => s + f(x), 0) / n);
  const fibDays = days.filter((x) => x.fibKnown > 0);
  return {
    days: n,
    kcal: sum((x) => x.kcal),
    p: sum((x) => x.p),
    g: sum((x) => x.g),
    l: sum((x) => x.l),
    fib: fibDays.length ? Math.round(fibDays.reduce((s, x) => s + x.fib, 0) / fibDays.length) : null,
  };
}

const mealKey = (m: Pick<Meal, 'name' | 'kcal'>) => m.name.trim().toLowerCase() + '|' + m.kcal;
export { mealKey };

/** Repas notés au moins `min` fois, les plus fréquents d'abord (à égalité, le plus récent). */
export function frequentMeals(meals: Record<string, MealEntry[]>, max = 6, min = 2): (Meal & { times: number })[] {
  const map = new Map<string, { m: MealEntry; times: number }>();
  for (const m of Object.values(meals).flatMap(real)) {
    if (!m.name.trim() || m.kcal <= 0) continue;
    const k = mealKey(m);
    const cur = map.get(k);
    if (!cur) map.set(k, { m, times: 1 });
    else map.set(k, { m: m.at > cur.m.at ? m : cur.m, times: cur.times + 1 });
  }
  return [...map.values()]
    .filter((x) => x.times >= min)
    .sort((a, b) => b.times - a.times || b.m.at - a.m.at)
    .slice(0, max)
    .map(({ m, times }) => ({ ...asMeal(m), times }));
}

/** Un repas du journal, prêt à être ré-enregistré (sans identifiant ni heure). */
export function asMeal(m: MealEntry): Meal {
  const out: Meal = { name: m.name, kcal: m.kcal, p: m.p, g: m.g, l: m.l, score: m.score, items: m.items, origin: m.origin };
  if (m.fib != null) out.fib = m.fib;
  return out;
}

export type Goals = { kcal: number; p: number; g: number; l: number; fib: number };
export type CustomGoals = Partial<Omit<Goals, 'kcal'>>;
/** Repères par défaut : macros de l'app (RULES), fibres 30 g par jour (repère ANSES pour un adulte). */
export const DEFAULT_MACROS = { p: RULES.proteinGoal, g: RULES.carbsGoal, l: RULES.fatGoal, fib: 30 };

/** Objectifs du jour : calories du profil, macros et fibres réglées par l'utilisateur sinon les repères. Bornes raisonnables. */
export function goalsOf(kcal: number, custom: CustomGoals | undefined): Goals {
  const c = custom ?? {};
  const clamp = (v: number | undefined, d: number, lo: number, hi: number) => (v == null || !Number.isFinite(v) ? d : Math.max(lo, Math.min(hi, Math.round(v))));
  return {
    kcal,
    p: clamp(c.p, DEFAULT_MACROS.p, 30, 400),
    g: clamp(c.g, DEFAULT_MACROS.g, 30, 700),
    l: clamp(c.l, DEFAULT_MACROS.l, 20, 250),
    fib: clamp(c.fib, DEFAULT_MACROS.fib, 10, 80),
  };
}

/** Calories apportées par des macros (4/4/9 kcal par gramme). */
export const macroKcal = (p: number, g: number, l: number) => p * 4 + g * 4 + l * 9;

const SOURCE_CSV: Record<string, string> = { openfoodfacts: 'Open Food Facts', average: 'valeurs moyennes', manual: 'saisie manuelle', photo: 'photo' };

const csvCell = (v: string | number) => {
  const s = String(v);
  return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

/** Export CSV (séparateur « ; », lisible par Excel et Numbers en français) des jours `keys`, dans l'ordre. */
export function toCsv(meals: Record<string, MealEntry[]>, keys: string[]): string {
  const head = ['date', 'heure', 'moment', 'repas', 'kcal', 'proteines_g', 'glucides_g', 'lipides_g', 'fibres_g', 'source'];
  const rows = [head.join(';')];
  for (const k of [...keys].sort()) {
    for (const m of real(meals[k]).sort((a, b) => a.at - b.at)) {
      const d = new Date(m.at);
      rows.push(
        [k, pad(d.getHours()) + ':' + pad(d.getMinutes()), SLOT_LABEL[slotOf(m)], m.name, m.kcal, m.p, m.g, m.l, m.fib ?? '', m.origin ? SOURCE_CSV[m.origin] ?? m.origin : '']
          .map(csvCell)
          .join(';'),
      );
    }
  }
  return rows.join('\n');
}
