/** « Mes progrès » (src/progress/lab.ts). */
import { activeDays, activeStreaks, activityGrid, monthCompare, realSets, sessionEarnsPoints, weightLine, weightSeries } from '../src/progress/lab';
import type { Session } from '../src/training/stats';
import type { MealEntry } from '../src/data/content';
import { createCheck } from './helpers/check';

const t = createCheck();
const at = (day: string, h = 12, m = 0) => {
  const [y, mo, d] = day.split('-').map(Number);
  return new Date(y, mo - 1, d, h, m).getTime();
};
const set = (reps: number, extra: Record<string, unknown> = {}) => ({ id: 'x' + Math.random(), kg: 40, reps, sec: null, done: true, type: 'normal' as const, ...extra });
const sess = (id: string, day: string, minutes: number, sets: ReturnType<typeof set>[]): Session => ({ id, name: 'S', startedAt: at(day, 18), endedAt: at(day, 18) + minutes * 60000, exercises: [{ exId: 'squat', sets }] });

// séances qui rapportent des points
t.ok(realSets(sess('a', '2026-11-29', 30, [set(10), set(10, { type: 'echauffement' }), set(8), set(0)])) === 2, 'séries réelles : ni échauffement, ni série vide');
t.ok(sessionEarnsPoints(sess('a', '2026-11-29', 30, [set(10), set(8)])), '2 séries en 30 min : points');
t.ok(!sessionEarnsPoints(sess('b', '2026-11-29', 30, [set(10)])), '1 seule série : pas de points');
t.ok(!sessionEarnsPoints(sess('c', '2026-11-29', 2, [set(10), set(10), set(10)])), '3 séries en 2 minutes : pas de points');
t.ok(!sessionEarnsPoints(sess('d', '2026-11-29', 30, [set(10, { type: 'echauffement' }), set(10, { type: 'echauffement' })])), 'que des échauffements : pas de points');
t.ok(!sessionEarnsPoints({ ...sess('e', '2026-11-29', 30, [set(10), set(8)]), endedAt: null }), 'séance non terminée : pas de points');

// jours actifs
const m = (id: string, day: string): MealEntry => ({ id, at: at(day), name: 'R', kcal: 400, p: 20, g: 40, l: 10, score: 60, items: [] });
const active = activeDays({
  meals: { '2026-11-27': [m('a', '2026-11-27')], '2026-11-28': [m('b', '2026-11-28')], '2026-11-20': [m('reprise-x', '2026-11-20')], '2026-10-30': [m('c', '2026-10-30')] },
  sessions: [sess('s1', '2026-11-28', 40, [set(10), set(10)]), sess('s2', '2026-11-29', 40, [set(10), set(10)]), { ...sess('s3', '2026-11-26', 10, [set(1)]), endedAt: null }],
  history: { '2026-11-28': { challenges: 1, meals: 1, earned: 0 }, '2026-11-25': { challenges: 0, meals: 0, earned: 0 }, '2026-10-05': { challenges: 2, meals: 0, earned: 0 } },
});
t.ok(active.size === 5, 'jours actifs : repas, séance terminée, défi (reprise, séance en cours et jour vide exclus) [' + [...active.keys()].join(',') + ']');
t.ok(active.get('2026-11-28')!.meals === 1 && active.get('2026-11-28')!.sessions === 1 && active.get('2026-11-28')!.challenges === 1, 'un jour complet compte les trois');

// grille
const grid = activityGrid(active, '2026-11-29', 12);
t.ok(grid.length === 12 && grid.every((w) => w.length === 7), '12 semaines de 7 jours');
t.ok(grid[11][0].key === '2026-11-23' && grid[11][6].key === '2026-11-29', 'dernière colonne = semaine en cours, lundi en premier');
t.ok(grid[11].find((c) => c.key === '2026-11-28')!.level === 3 && grid[11].find((c) => c.key === '2026-11-27')!.level === 1, 'niveau = nombre de types d’actions');
t.ok(activityGrid(active, '2026-11-26', 1)[0].filter((c) => c.future).length === 3, 'jeudi : vendredi, samedi, dimanche à venir');

// suites
const st = activeStreaks(active, '2026-11-29');
t.ok(st.current === 3 && st.best === 3, 'suite en cours 27-28-29 (' + st.current + '/' + st.best + ')');
t.ok(activeStreaks(active, '2026-11-30').current === 3, 'aujourd’hui pas encore actif ne casse pas la suite');
t.ok(activeStreaks(active, '2026-12-01').current === 0, 'un jour vide la casse');

// mois à date égale
const mc = monthCompare(active, '2026-11-29');
t.ok(mc.days === 29 && mc.label === 'novembre' && mc.prevLabel === 'octobre', 'novembre au 29, comparé à octobre');
t.ok(mc.cur.activeDays === 3 && mc.cur.sessions === 2 && mc.cur.meals === 2 && mc.cur.challenges === 1, 'chiffres de novembre');
t.ok(mc.prev.activeDays === 1 && mc.prev.challenges === 2, 'octobre limité aux 29 premiers jours : le 30 n’est pas compté');
t.ok(monthCompare(new Map(), '2026-01-15').prevLabel === 'décembre', 'janvier comparé à décembre de l’année d’avant');

// poids
const w = [{ day: '2026-11-01', kg: 82 }, { day: '2026-11-08', kg: 81.4 }, { day: '2026-11-10', kg: 81.2 }, { day: '2026-11-29', kg: 80.4 }, { day: '2026-07-01', kg: 90 }];
const ser = weightSeries(w, '2026-11-29', 90);
t.ok(ser.length === 4 && ser[0].day === '2026-11-01', 'pesées des 90 derniers jours, triées');
t.ok(ser[2].avg === 81.3, 'moyenne sur 7 jours (81,4 et 81,2)');
t.ok(weightLine(ser) === 'Moyenne en baisse de 1,6 kg sur 28 jours.', 'phrase neutre : ' + weightLine(ser));
t.ok(weightLine(weightSeries([{ day: '2026-11-20', kg: 70 }, { day: '2026-11-29', kg: 70.2 }], '2026-11-29')).startsWith('Moyenne stable'), 'variation < 0,3 kg = stable');
t.ok(weightLine([]) === 'Aucune pesée sur cette période.', 'aucune pesée');

console.log(t.count() + ' vérifications OK');
