/** Bilan de la semaine (src/progress/report.ts). */
import { activeDays } from '../src/progress/lab';
import { mondayOf, reportText, reportWeightLine, weeklyReport, type ReportInput } from '../src/progress/report';
import type { Session } from '../src/training/stats';
import type { MealEntry } from '../src/data/content';
import { createCheck } from './helpers/check';

const t = createCheck();
const at = (day: string, h = 12) => { const [y, m, d] = day.split('-').map(Number); return new Date(y, m - 1, d, h).getTime(); };
const meal = (id: string, day: string, p = 30, kcal = 600): MealEntry => ({ id, at: at(day), name: 'R', kcal, p, g: 60, l: 20, score: 60, items: [] });
const sess = (id: string, day: string, min: number): Session => ({ id, name: 'S', startedAt: at(day, 18), endedAt: at(day, 18) + min * 60000, exercises: [] });
const goals = { kcal: 2000, p: 140, g: 220, l: 70, fib: 30 };
const base = (o: Partial<ReportInput> = {}): ReportInput => {
  const meals = o.meals ?? {};
  const sessions = o.sessions ?? [];
  return { active: activeDays({ meals, sessions, history: {} }), meals, sessions, weights: [], sleepMin: {}, waterMl: {}, goals, ...o };
};

t.ok(mondayOf('2026-11-29') === '2026-11-23' && mondayOf('2026-11-23') === '2026-11-23' && mondayOf('2026-12-01') === '2026-11-30', 'lundi de la semaine');

// semaine terminée du 23 au 29/11, comparée au 16-22/11
const meals: Record<string, MealEntry[]> = {};
for (const d of ['2026-11-23', '2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27']) meals[d] = [meal('m' + d, d, 20, 1800)];
meals['2026-11-17'] = [meal('old', '2026-11-17')];
const sessions = [sess('a', '2026-11-24', 45), sess('b', '2026-11-26', 50), sess('c', '2026-11-18', 40)];
const r = weeklyReport(base({ meals, sessions, weights: [{ day: '2026-11-17', kg: 81 }, { day: '2026-11-20', kg: 80.6 }, { day: '2026-11-25', kg: 80.2 }, { day: '2026-11-28', kg: 80 }], sleepMin: { '2026-11-24': 400, '2026-11-25': 380 }, waterMl: { '2026-11-24': 2000 } }), '2026-11-23', '2026-11-30');
t.ok(r.complete && r.days === 7 && r.label === 'Du 23 nov. au 29 nov.', 'semaine terminée : ' + r.label);
t.ok(r.cur.activeDays === 5 && r.cur.sessions === 2 && r.cur.minutes === 95 && r.cur.meals === 5, 'chiffres de la semaine');
t.ok(r.prev.activeDays === 2 && r.prev.sessions === 1, 'semaine d’avant');
t.ok(r.nutrition.days === 5 && r.nutrition.kcal === 1800 && r.nutrition.pPct === 14, 'nutrition : moyenne sur les jours notés');
t.ok(r.weight.avg === 80.1 && r.weight.prevAvg === 80.8 && r.weight.delta === -0.7, 'poids : moyennes des deux semaines');
t.ok(reportWeightLine(r) === 'Moyenne 80,1 kg, en baisse de 0,7 kg sur la semaine d’avant.', 'phrase poids neutre');
t.ok(r.sleep === 390 && r.water === null, 'sommeil : moyenne (2 nuits) ; eau : 1 seul jour = pas de moyenne');
t.ok(r.best === '2 séances, 1 de plus que la semaine d’avant.', 'point fort : progression des séances');
t.ok(r.tips.length === 2 && r.tips[0].startsWith('Protéines à 14 %') && r.tips[1].startsWith('Sommeil moyen sous 7 h'), 'pistes : 2 au maximum, protéines puis sommeil');
t.ok(!reportText(r).includes('kg') && reportText(r).includes('5 jours actifs sur 7'), 'texte partagé : actions seulement, jamais le poids');

// semaine en cours (jeudi) : comparée aux 4 mêmes jours de la semaine d'avant
const live = weeklyReport(base({ meals: { '2026-12-01': [meal('x', '2026-12-01')] } }), '2026-11-30', '2026-12-03');
t.ok(!live.complete && live.days === 4 && live.label.endsWith('(en cours)'), 'semaine en cours');
t.ok(live.prev.activeDays === 0, 'semaine d’avant comparée à date égale (lundi à jeudi)');
t.ok(live.tips[0].startsWith('Note au moins un repas par jour'), 'peu de repas notés : piste journal');

const noMeals = weeklyReport(base({ sessions: [sess('z', '2026-11-24', 40)] }), '2026-11-23', '2026-11-30');
t.ok(noMeals.tips[0].startsWith('Aucun repas noté'), 'actif sans repas noté : piste journal');

// semaine vide
const empty = weeklyReport(base(), '2026-11-23', '2026-11-30');
t.ok(empty.best === null && empty.tips.length === 1 && empty.tips[0].startsWith('Commence petit'), 'semaine vide : pas de faux point fort, une piste douce');
t.ok(reportWeightLine(empty) === 'Pas de pesée cette semaine.', 'pas de pesée');
t.ok(empty.nutrition.kcalPct === null, 'pas de pourcentage sans repas');

console.log(t.count() + ' vérifications OK');
