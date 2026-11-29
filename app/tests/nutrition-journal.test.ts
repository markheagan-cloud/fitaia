/** Journal nutritionnel (src/nutrition/journal.ts) et fibres Open Food Facts (src/services/food.ts). */
import { asMeal, average, bySlot, frequentMeals, goalsOf, macroKcal, shiftKey, slotOf, slotOfTime, toCsv, totals, weekKeys, DEFAULT_MACROS } from '../src/nutrition/journal';
import { toMeal, type Food } from '../src/services/food';
import type { MealEntry } from '../src/data/content';
import { createCheck } from './helpers/check';

const t = createCheck();
const at = (day: string, h: number, min = 0) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, h, min).getTime();
};
const e = (id: string, day: string, h: number, name: string, kcal: number, extra: Partial<MealEntry> = {}): MealEntry => ({ id, at: at(day, h), name, kcal, p: 20, g: 30, l: 10, score: 60, items: [name], ...extra });

// moments
t.ok(slotOfTime(at('2026-11-29', 7)) === 'petit-dej', '7 h = petit-déjeuner');
t.ok(slotOfTime(at('2026-11-29', 12, 30)) === 'dejeuner', '12 h 30 = déjeuner');
t.ok(slotOfTime(at('2026-11-29', 16)) === 'collation', '16 h = collation');
t.ok(slotOfTime(at('2026-11-29', 20)) === 'diner', '20 h = dîner');
t.ok(slotOfTime(at('2026-11-29', 23, 30)) === 'collation', '23 h 30 = collation');
t.ok(slotOf({ at: at('2026-11-29', 7), slot: 'diner' }) === 'diner', 'le moment choisi passe avant l’heure');

// totaux et fibres inconnues
const day = [e('a', '2026-11-29', 8, 'Porridge', 400, { fib: 8 }), e('b', '2026-11-29', 12, 'Poulet riz', 600), e('c', '2026-11-29', 20, 'Soupe', 300, { fib: 6 })];
const tot = totals(day);
t.ok(tot.kcal === 1300 && tot.p === 60 && tot.count === 3, 'totaux du jour');
t.ok(tot.fib === 14 && tot.fibKnown === 2, 'fibres : seules les valeurs connues comptent, le repas sans fibres n’est pas un 0 caché');

// groupes par moment, dans l'ordre de la journée
const g = bySlot([day[2], day[0], day[1], e('d', '2026-11-29', 16, 'Pomme', 80)]);
t.ok(g.map((x) => x.slot).join(',') === 'petit-dej,dejeuner,collation,diner', 'moments dans l’ordre de la journée');
t.ok(g[0].kcal === 400, 'calories par moment');

// dates et semaines
t.ok(shiftKey('2026-11-30', 1) === '2026-12-01' && shiftKey('2026-03-01', -1) === '2026-02-28', 'décalage de jour, changement de mois');
const w = weekKeys('2026-11-29');
t.ok(w[0] === '2026-11-23' && w[6] === '2026-11-29' && w.length === 7, 'semaine du lundi au dimanche');
t.ok(weekKeys('2026-11-23')[0] === '2026-11-23', 'un lundi ouvre sa semaine');
t.ok(shiftKey('2026-10-25', 1) === '2026-10-26', 'passage à l’heure d’hiver sans saut');

// moyennes : un jour sans saisie n'est pas un jour à 0
const meals: Record<string, MealEntry[]> = {
  '2026-11-27': [e('x1', '2026-11-27', 12, 'Poulet riz', 600), e('x2', '2026-11-27', 20, 'Pâtes', 1000, { fib: 10 })],
  '2026-11-28': [e('y1', '2026-11-28', 12, 'Poulet riz', 600), e('reprise-1', '2026-11-28', 9, 'Repas enregistrés avant le journal', 5000)],
  '2026-11-29': day,
};
const avg = average(meals, ['2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29']);
t.ok(avg.days === 3, 'moyenne sur les 3 jours notés, pas sur 4');
t.ok(avg.kcal === Math.round((1600 + 600 + 1300) / 3), 'moyenne des calories, ligne de reprise exclue');
t.ok(avg.fib === Math.round((10 + 14) / 2), 'fibres moyennées sur les jours où elles sont connues');
t.ok(average({}, ['2026-11-29']).days === 0 && average({}, ['2026-11-29']).fib === null, 'aucun jour noté');

// habitudes
const fr = frequentMeals(meals);
t.ok(fr.length === 1 && fr[0].name === 'Poulet riz' && fr[0].times === 3, 'repas fréquent : noté 3 fois');
t.ok(!frequentMeals(meals).some((m) => m.name.startsWith('Repas enregistrés')), 'la reprise n’est jamais une habitude');
const am = asMeal(day[0]);
t.ok(!('id' in am) && !('at' in am) && am.fib === 8, 'repas à refaire : sans identifiant ni heure, fibres gardées');

// objectifs
const def = goalsOf(2000, undefined);
t.ok(def.kcal === 2000 && def.p === DEFAULT_MACROS.p && def.fib === 30, 'repères par défaut');
const cg = goalsOf(1800, { p: 120, fib: 5, l: 999 });
t.ok(cg.p === 120 && cg.g === DEFAULT_MACROS.g, 'objectif réglé à la main, les autres restent par défaut');
t.ok(cg.fib === 10 && cg.l === 250, 'objectifs bornés (fibres ≥ 10 g, lipides ≤ 250 g)');
t.ok(macroKcal(100, 200, 50) === 1650, 'calories des macros 4/4/9');

// export CSV
const csv = toCsv(meals, ['2026-11-29', '2026-11-27']).split('\n');
t.ok(csv[0] === 'date;heure;moment;repas;kcal;proteines_g;glucides_g;lipides_g;fibres_g;source', 'en-tête CSV');
t.ok(csv.length === 1 + 2 + 3, 'une ligne par repas des jours demandés');
t.ok(csv[1].startsWith('2026-11-27;12:00;Déjeuner;Poulet riz;600'), 'jours triés, heure et moment');
t.ok(csv[3].split(';')[8] === '8', 'fibres connues exportées');
t.ok(csv[4].split(';')[8] === '', 'fibres inconnues laissées vides');
const tricky = toCsv({ '2026-11-29': [e('q', '2026-11-29', 12, 'Salade "maison"; feta', 300)] }, ['2026-11-29']).split('\n')[1];
t.ok(tricky.includes('"Salade ""maison""; feta"'), 'guillemets et point-virgule échappés');
t.ok(toCsv({ d: [e('o', '2026-11-29', 9, 'Skyr', 90, { origin: 'openfoodfacts' })] }, ['d']).endsWith(';Open Food Facts'), 'source lisible en français');
t.ok(toCsv(meals, ['2026-11-28']).split('\n').length === 2, 'ligne de reprise jamais exportée');

// fibres depuis un produit
const food: Food = { id: 'off:1', name: 'Flocons d’avoine', per100: { kcal: 370, p: 13, g: 59, l: 7, fib: 10 }, source: 'off' };
const m40 = toMeal(food, 40);
t.ok(m40.fib === 4 && m40.kcal === 148, 'fibres proportionnelles à la portion');
const noFib = toMeal({ ...food, per100: { kcal: 370, p: 13, g: 59, l: 7 } }, 40);
t.ok(!('fib' in noFib), 'produit sans fibres : champ absent, pas 0');

console.log(t.count() + ' vérifications OK');
