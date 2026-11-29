/** Accueil « Aujourd'hui » (src/coach/today.ts) : moments de la journée, eau, sommeil, récupération, missions, semaine. */
import { createCheck } from './helpers/check';
import {
  allMissionsDone,
  daysAway, dayState, waterGoalFor, sleepMinutes, fmtSleep, recovery, missions, weekSummary, recommendSession, tipOfDay,
  DEFAULT_ORDER, MODULE_LABEL, type TodayInput,
} from '../src/coach/today';

const t = createCheck();
const at = (h: number, m = 0) => new Date(2026, 10, 29, h, m); // dimanche 29/11/2026
const base = (p: Partial<TodayInput> = {}): TodayInput => ({
  now: at(15), activeDays: ['2026-11-28'], mealsToday: 1, lastMealAt: at(12.5).getTime(), trainedToday: false, pushDone: false, restDay: false, ...p,
});

// absence
t.ok(daysAway(['2026-11-28'], at(9)) === 0, 'hier actif : 0 jour d’absence');
t.ok(daysAway(['2026-11-20'], at(9)) === 8, '20/11 → 29/11 : 8 jours sans rien');
t.ok(daysAway([], at(9)) === null, 'jamais actif : null');

// moments
t.ok(dayState(base({ restDay: true })) === 'repos', 'jour de repos prioritaire');
t.ok(dayState(base({ activeDays: ['2026-11-20'] })) === 'reprise', 'reprise après 8 jours');
t.ok(dayState(base({ activeDays: ['2026-11-20', '2026-11-29'] })) !== 'reprise', 'déjà actif aujourd’hui : pas « reprise »');
t.ok(dayState(base({ activeDays: [] })) !== 'reprise', 'nouvelle personne : pas « reprise »');
t.ok(dayState(base({ now: at(7), mealsToday: 0, lastMealAt: null })) === 'reveil', '7 h : réveil');
t.ok(dayState(base({ now: at(12, 30), lastMealAt: null, mealsToday: 0 })) === 'avant-repas', '12 h 30 sans repas : avant repas');
t.ok(dayState(base({ now: at(12, 30), lastMealAt: at(12).getTime() })) === 'avant-entrainement', 'repas pris il y a 30 min : pas « avant repas »');
t.ok(dayState(base({ trainedToday: true })) === 'apres-entrainement', 'séance faite : après entraînement');
t.ok(dayState(base({ now: at(21) })) === 'fin-de-journee', '21 h : fin de journée');

// eau
t.ok(waterGoalFor(80, null) === 2500, '80 kg → 2,5 L');
t.ok(waterGoalFor(40, null) === 1500 && waterGoalFor(150, null) === 3500, 'bornes 1,5 et 3,5 L');
t.ok(waterGoalFor(80, 1800) === 1800, 'objectif choisi par la personne');
t.ok(waterGoalFor(null, null) === 2000, 'sans poids : 2 L');

// sommeil
t.ok(sleepMinutes('23:30', '07:00') === 450, '23 h 30 → 7 h = 7 h 30');
t.ok(sleepMinutes('01:00', '08:15') === 435, 'coucher après minuit');
t.ok(sleepMinutes('7h00', '7h00') === null && sleepMinutes('abc', '07:00') === null, 'saisies invalides refusées');
t.ok(fmtSleep(450) === '7 h 30', 'format 7 h 30');

// récupération : estimation seulement avec de vraies données
t.ok(recovery({ sleepMin: null, energy: null, fatigue: null, soreCount: 0, recentSets: 40 }) === null, 'sans nuit ni ressenti : indisponible');
const good = recovery({ sleepMin: 480, energy: 4, fatigue: 2, soreCount: 0, recentSets: 0 })!;
t.ok(good.level === 'bonne' && good.reasons.includes('nuit de 8 h 00'), 'bonne nuit et énergie : bonne');
const low = recovery({ sleepMin: 300, energy: 2, fatigue: 5, soreCount: 3, recentSets: 36 })!;
t.ok(low.level === 'basse' && /légère|repos/.test(low.advice), 'nuit courte + fatigue : basse, conseil léger');
t.ok(recovery({ sleepMin: null, energy: 3, fatigue: null, soreCount: 0, recentSets: 0 })!.reasons.length === 1, 'raisons = seulement ce qui est connu');

// missions
const mi = missions({ mealsToday: 3, waterMl: 2500, waterGoal: 2500, pushDone: false, trainedToday: false, checkedIn: false, sleepLogged: true, steps: null, restDay: false });
t.ok(mi.length === 4 && mi[0].done && mi[1].done && !mi[2].done, 'missions faites seulement si l’action est enregistrée');
t.ok(mi[3].progress === 0.5 && !mi[3].done, 'nuit notée sans ressenti : moitié');
const rest = missions({ mealsToday: 0, waterMl: 0, waterGoal: 2000, pushDone: false, trainedToday: false, checkedIn: false, sleepLogged: false, steps: 1200, restDay: true });
t.ok(!rest.some((m) => m.id === 'bouger') && rest.some((m) => m.id === 'marche'), 'jour de repos : pas de mission d’effort');
t.ok(!missions({ mealsToday: 0, waterMl: 0, waterGoal: 2000, pushDone: false, trainedToday: false, checkedIn: false, sleepLogged: false, steps: null, restDay: true }).some((m) => m.id === 'marche'), 'sans podomètre : pas de mission de pas');
t.ok(mi.every((m) => !/moins|jeûn|sauter/i.test(m.label)), 'aucune mission ne récompense de manger moins');

// semaine (lundi 23 → dimanche 29)
const w = weekSummary(at(20), {
  mealsByDay: { '2026-11-22': [{ kcal: 9999 }], '2026-11-23': [{ kcal: 600 }, { kcal: 900 }], '2026-11-25': [{ kcal: 2000 }] },
  sessionsAt: [new Date(2026, 10, 22, 18).getTime(), new Date(2026, 10, 24, 18).getTime(), new Date(2026, 10, 29, 9).getTime()],
  waterByDay: { '2026-11-23': 2000, '2026-11-24': 1000 },
  sleepByDay: {},
  activeDays: ['2026-11-22', '2026-11-23', '2026-11-24', '2026-11-25'],
});
t.ok(w.activeDays === 3 && w.sessions === 2 && w.meals === 3, 'semaine depuis lundi (dimanche précédent exclu)');
t.ok(w.avgKcal === 1750 && w.avgWaterMl === 1500 && w.avgSleepMin === null, 'moyennes sur les jours renseignés, sommeil indisponible');

// séance recommandée
const R = [{ id: 'a', name: 'Poussée', items: [] }, { id: 'b', name: 'Tirage', items: [] }];
const p1 = recommendSession(R, { a: at(9).getTime() - 86400000 }, null, false, false);
t.ok(p1.kind === 'routine' && p1.routine.id === 'b', 'rotation : la routine pas encore faite');
t.ok(recommendSession(R, {}, low, false, false).kind === 'leger', 'récupération basse : séance légère');
t.ok(recommendSession(R, {}, good, true, false).kind === 'repos', 'jour de repos respecté');
t.ok(recommendSession([], {}, null, false, false).kind === 'leger', 'sans programme : séance libre');

// conseil
t.ok(/repos/.test(tipOfDay({ state: 'repos', proteinLeft: 50, waterLeft: 2000, sleepMin: null })), 'conseil jour de repos');
t.ok(/Nuit courte/.test(tipOfDay({ state: 'avant-entrainement', proteinLeft: 0, waterLeft: 0, sleepMin: 300 })), 'conseil nuit courte');
t.ok(!/rate|échou|honte|culpab/i.test(tipOfDay({ state: 'reprise', proteinLeft: 0, waterLeft: 0, sleepMin: null })), 'reprise sans culpabiliser');

// modules
t.ok(DEFAULT_ORDER.every((m) => MODULE_LABEL[m]) && new Set(DEFAULT_ORDER).size === DEFAULT_ORDER.length, 'chaque module a un nom, sans doublon');

// toutes les missions faites : déclenche l'objectif du jour (+20 PF, +10 Fitcoins)
const full = missions({ mealsToday: 3, waterMl: 2500, waterGoal: 2500, pushDone: false, trainedToday: true, checkedIn: true, sleepLogged: true, steps: null, restDay: false });
t.ok(allMissionsDone(full), 'journée complète : toutes les missions faites');
t.ok(!allMissionsDone(mi), 'une mission manquante : pas d’objectif du jour');
t.ok(!allMissionsDone([]), 'liste vide : jamais « tout fait »');
t.ok(!allMissionsDone(missions({ mealsToday: 3, waterMl: 2500, waterGoal: 0, pushDone: true, trainedToday: true, checkedIn: true, sleepLogged: true, steps: null, restDay: false })), 'objectif d’eau inconnu : la mission eau n’est pas faite');

console.log(t.count() + ' vérifications OK');
