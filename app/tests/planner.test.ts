/** Planificateur de repas et liste de courses (src/kitchen/planner.ts). */
import { AISLE_OF, autoPlan, planDayMacros, prunePlan, shoppingList, shoppingText, PLAN_SLOTS, type Plan } from '../src/kitchen/planner';
import { RECIPES } from '../src/data/recipes';
import { SUBSTITUTES, perServing } from '../src/kitchen/nutrition';
import { EMPTY_PREFS, exclusion, mainFamily } from '../src/coach/recipes';
import { createCheck } from './helpers/check';

const t = createCheck();
const keys = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'];
const input = { prefs: EMPTY_PREFS, tastes: {}, goal: 'maintien' as const, now: Date.UTC(2026, 10, 29), kcalGoal: 2200 };

// rayons : chaque aliment des recettes et des remplacements a un rayon
const foods = new Set([...RECIPES.flatMap((r) => r.ingredients.map((i) => i.food)), ...Object.values(SUBSTITUTES).flat().map((s) => s.food)]);
const missing = [...foods].filter((f) => !AISLE_OF[f]);
t.ok(missing.length === 0, 'tous les aliments ont un rayon' + (missing.length ? ' (manque : ' + missing.join(', ') + ')' : ''));

// remplissage automatique
const full = autoPlan({}, keys, input);
const filled = keys.reduce((n, k) => n + PLAN_SLOTS.filter((s) => full[k]?.[s]).length, 0);
t.ok(filled === 21, '21 cases remplies sur 7 jours (' + filled + ')');
t.ok(keys.every((k) => full[k].matin && RECIPES.find((r) => r.id === full[k].matin!.id)!.moment === 'matin'), 'le matin, une recette de petit-déjeuner');
t.ok(keys.every((k) => ['midi', 'soir'].every((s) => RECIPES.find((r) => r.id === full[k][s as 'midi']!.id)!.moment === 'repas')), 'midi et soir : des repas');
t.ok(keys.every((k) => new Set(PLAN_SLOTS.map((s) => full[k][s]!.id)).size === 3), 'jamais deux fois la même recette dans la journée');
t.ok(keys.every((k) => full[k].midi!.id !== full[k].soir!.id && mainFamily(RECIPES.find((r) => r.id === full[k].midi!.id)!) !== mainFamily(RECIPES.find((r) => r.id === full[k].soir!.id)!)), 'midi et soir : aliments principaux différents');
t.ok(keys.slice(1).every((k, i) => !PLAN_SLOTS.some((s) => full[k][s]!.id === full[keys[i]].midi!.id || full[k][s]!.id === full[keys[i]].soir!.id)), 'pas le même plat que la veille');
const counts = new Map<string, number>();
for (const k of keys) for (const s of ['midi', 'soir'] as const) counts.set(full[k][s]!.id, (counts.get(full[k][s]!.id) ?? 0) + 1);
t.ok(Math.max(...counts.values()) <= 2, 'un repas au plus 2 fois dans la semaine');
t.ok(JSON.stringify(autoPlan({}, keys, input)) === JSON.stringify(full), 'même entrée, même semaine (déterministe)');

// les choix existants ne bougent pas
const mine: Plan = { '2026-11-30': { soir: { id: RECIPES.find((r) => r.moment === 'repas')!.id, servings: 3 } } };
const kept = autoPlan(mine, keys, input);
t.ok(kept['2026-11-30'].soir!.id === mine['2026-11-30'].soir!.id && kept['2026-11-30'].soir!.servings === 3, 'un choix à la main est gardé tel quel');
t.ok(!PLAN_SLOTS.some((s) => kept['2026-11-29'][s]!.id === mine['2026-11-30'].soir!.id), 'le plat choisi pour demain n’est pas proposé la veille');

// allergies et régime respectés
const veg = { ...input, prefs: { ...EMPTY_PREFS, diet: ['vegetarien' as const], allergies: ['lait' as const] } };
const vp = autoPlan({}, keys, veg);
const all = keys.flatMap((k) => PLAN_SLOTS.map((s) => vp[k]?.[s]?.id).filter(Boolean)) as string[];
t.ok(all.length > 0 && all.every((id) => exclusion(RECIPES.find((r) => r.id === id)!, veg.prefs, input.now) === null), 'végétarien sans lait : aucune recette exclue proposée (' + all.length + ' cases)');

// macros d'un jour = 1 portion par repas, quelles que soient les portions préparées
const d = full[keys[0]];
const expect = PLAN_SLOTS.reduce((s, x) => s + perServing(RECIPES.find((r) => r.id === d[x]!.id)!).kcal, 0);
t.ok(Math.abs(planDayMacros(d).kcal - expect) <= 1 && planDayMacros(d).meals === 3, 'calories du jour planifié');
t.ok(planDayMacros({ ...d, soir: { ...d.soir!, servings: 4 } }).kcal === planDayMacros(d).kcal, '4 portions préparées : on en mange 1');

// nettoyage
t.ok(Object.keys(prunePlan({ '2026-11-20': d, [keys[0]]: d, [keys[1]]: { midi: { id: 'nexiste-pas', servings: 1 } } }, keys)).join() === keys[0], 'jours passés et recettes disparues retirés');

// liste de courses
const porridge = RECIPES.find((r) => r.id === 'porridge-banane')!;
const riz = RECIPES.find((r) => r.ingredients.some((i) => i.food === 'Riz basmati cuit' && i.cru === 3))!;
const rizG = riz.ingredients.find((i) => i.food === 'Riz basmati cuit')!.g;
const p2: Plan = { [keys[0]]: { matin: { id: porridge.id, servings: 1 }, soir: { id: riz.id, servings: 2 } }, [keys[1]]: { matin: { id: porridge.id, servings: 2 } } };
const list = shoppingList(p2, keys);
const banane = list.find((x) => x.food === 'Banane')!;
t.ok(banane.qty === '3 bananes' && banane.aisle === 'fruits-legumes', 'bananes additionnées : 1 + 2 portions = 3 bananes');
t.ok(list.find((x) => x.food === 'Flocons d’avoine')!.qty === '150 g', 'flocons : 3 × 50 g');
const rz = list.find((x) => x.food === 'Riz basmati cuit')!;
t.ok(rz.qty === Math.ceil((rizG * 2) / 3 / 10) * 10 + ' g (poids cru)' || rz.qty === Math.ceil((rizG * 2) / 3 / 5) * 5 + ' g (poids cru)', 'riz en poids cru à acheter (' + rz.qty + ')');
t.ok(banane.for.length === 1 && banane.for[0] === porridge.name, 'chaque article dit pour quelle recette');
const ordered = list.map((x) => x.aisle);
t.ok(ordered.join() === [...ordered].sort((a, b) => ['fruits-legumes', 'viandes-poissons', 'cremerie', 'feculents', 'epicerie', 'placard'].indexOf(a) - ['fruits-legumes', 'viandes-poissons', 'cremerie', 'feculents', 'epicerie', 'placard'].indexOf(b)).join(), 'rangée par rayon');
const withFridge = shoppingList(p2, keys, ['Banane']);
t.ok(withFridge.find((x) => x.food === 'Banane')!.have, 'aliment du frigo signalé');
const placard = list.filter((x) => x.aisle === 'placard');
t.ok(placard.every((x) => x.qty === 'à vérifier'), 'placard : à vérifier, sans quantité');
const oeufR = RECIPES.find((r) => r.ingredients.some((i) => i.food === 'Œuf entier' && i.n === 2))!;
const oeufs = shoppingList({ [keys[0]]: { midi: { id: oeufR.id, servings: 3 } } }, keys).find((x) => x.food === 'Œuf entier')!;
t.ok(oeufs.qty === '6 œufs', 'œufs à la pièce (' + oeufs.qty + ')');
t.ok(shoppingList({}, keys).length === 0, 'rien de prévu, rien à acheter');

// texte partagé
const txt = shoppingText(withFridge, ['Flocons d’avoine'], [{ name: 'Café', done: false }, { name: 'Éponges', done: true }]);
t.ok(txt.startsWith('Courses FITAIA') && !txt.includes('Banane'), 'aliment du frigo omis du texte partagé');
t.ok(!txt.includes('Flocons') && txt.includes('- Café') && !txt.includes('Éponges'), 'articles cochés retirés, extras gardés');

console.log(t.count() + ' vérifications OK');
