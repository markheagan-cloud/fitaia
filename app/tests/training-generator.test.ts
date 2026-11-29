/** Générateur de programme (src/training/generator.ts). */
import { generatePlan, estimateMinutes, splitOf, type GenInput } from '../src/training/generator';
import { exerciseById, EXERCISES } from '../src/training/exercises';
import { levelOf } from '../src/training/guide';
import { createCheck } from './helpers/check';

const t = createCheck();
const GOALS = ['force', 'muscle', 'forme', 'perte'] as const;
const DAYS = [2, 3, 4, 5] as const;
const MINS = [30, 45, 60] as const;
const GEARS = ['salle', 'halteres', 'maison'] as const;
const LEVELS = [1, 2, 3] as const;
const allowed = { salle: null, halteres: ['halteres', 'poids_corps', 'kettlebell'], maison: ['poids_corps'] } as const;

let combos = 0;
let problems: string[] = [];
for (const goal of GOALS) for (const days of DAYS) for (const minutes of MINS) for (const gear of GEARS) for (const level of LEVELS) {
  const inp: GenInput = { goal, days, minutes, gear, level };
  const p = generatePlan(inp);
  combos++;
  const tag = JSON.stringify(inp);
  if (p.days.length !== days) problems.push(tag + ' : nombre de séances');
  for (const d of p.days) {
    if (d.items.length < 3) problems.push(tag + ' ' + d.name + ' : moins de 3 exercices');
    if (d.items.length > 7) problems.push(tag + ' ' + d.name + ' : trop d’exercices');
    if (new Set(d.items.map((x) => x.exId)).size !== d.items.length) problems.push(tag + ' ' + d.name + ' : doublon');
    for (const x of d.items) {
      const ex = exerciseById(x.exId);
      if (!ex) { problems.push(tag + ' exercice inconnu ' + x.exId); continue; }
      const ok = allowed[gear];
      if (ok && !(ok as readonly string[]).includes(ex.equipment)) problems.push(tag + ' matériel ' + x.exId);
      if (levelOf(x.exId) > level) problems.push(tag + ' niveau ' + x.exId);
      if (ex.muscle === 'cardio') problems.push(tag + ' cardio ' + x.exId);
      if (x.sets < 1 || x.sets > 5) problems.push(tag + ' séries ' + x.sets);
      if (ex.kind === 'duree' ? x.reps !== undefined : !x.reps) problems.push(tag + ' répétitions ' + x.exId);
    }
  }
}
t.ok(combos === 4 * 4 * 3 * 3 * 3, combos + ' combinaisons générées');
t.ok(problems.length === 0, 'toutes les combinaisons respectent matériel, niveau, doublons, nombre d’exercices' + (problems.length ? ' : ' + problems.slice(0, 3).join(' | ') : ''));

// répartition
t.ok(splitOf(2, 2).plan.join() === 'full,full', '2 jours : full body ×2');
t.ok(splitOf(3, 1).plan.join() === 'full,full,full', '3 jours débutant : full body ×3');
t.ok(splitOf(3, 2).plan.join() === 'push,pull,legs', '3 jours confirmé : poussée / tirage / jambes');
t.ok(splitOf(4, 3).plan.join() === 'upper,lower,upper,lower', '4 jours : haut / bas ×2');
t.ok(splitOf(5, 2).plan.length === 5, '5 jours : 5 séances');

// contenu
const muscle = generatePlan({ goal: 'muscle', days: 3, minutes: 45, gear: 'salle', level: 2 });
t.ok(muscle.days[0].items[0].exId === 'dc-barre' && muscle.days[2].items[0].exId === 'squat', 'salle confirmé : développé couché et squat en premier');
t.ok(muscle.days[0].items[0].sets === 4 && muscle.days[0].items[0].reps === 8 && muscle.days[0].items[3].reps === 12, 'prise de muscle : 4×8 puis 3×12');
t.ok(muscle.days[1].items.some((x) => x.exId === 'face-pull'), 'tirage : arrière d’épaule (face pull)');
const force = generatePlan({ goal: 'force', days: 4, minutes: 60, gear: 'salle', level: 3 });
t.ok(force.days[0].items[0].reps === 5 && force.days[0].items[0].sets === 5, 'force : 5×5 sur les gros mouvements');
t.ok(force.days[0].items[0].exId === force.days[2].items[0].exId, 'force : même gros mouvement d’une séance à l’autre');
t.ok(force.days[0].items.length <= 6, 'force 60 min : 6 exercices au plus (repos plus longs)');
const beginner = generatePlan({ goal: 'forme', days: 3, minutes: 45, gear: 'salle', level: 1 });
const firsts = beginner.days.map((d) => d.items[0].exId);
t.ok(new Set(firsts).size === 3, 'débutant full body : un mouvement de jambes différent chaque séance (' + firsts.join(', ') + ')');
t.ok(beginner.notes.some((n) => n.startsWith('Débutant')), 'note débutant');
const perte = generatePlan({ goal: 'perte', days: 4, minutes: 30, gear: 'maison', level: 1 });
t.ok(perte.days.every((d) => d.items.slice(2).filter((x) => x.group).length >= 2), 'perte : accessoires en supersets');
t.ok(perte.days.every((d) => d.items.every((x) => exerciseById(x.exId)?.equipment === 'poids_corps')), 'sans matériel : uniquement poids du corps');
t.ok(perte.notes.some((n) => n.includes('alimentation')), 'perte : rappel alimentation, sans injonction');
t.ok(JSON.stringify(generatePlan({ goal: 'perte', days: 4, minutes: 30, gear: 'maison', level: 1 })) === JSON.stringify(perte), 'déterministe : mêmes réponses, même programme');

// durée estimée cohérente avec la durée demandée (± 15 min)
let worst = 0;
for (const goal of GOALS) for (const minutes of MINS) {
  const p = generatePlan({ goal, days: 3, minutes, gear: 'salle', level: 2 });
  for (const d of p.days) worst = Math.max(worst, Math.abs(estimateMinutes(d, goal) - minutes));
}
t.ok(worst <= 15, 'durée estimée à ±15 min de la durée choisie (pire écart ' + worst + ' min)');
t.ok(EXERCISES.length >= 100, 'catalogue chargé');

console.log(t.count() + ' vérifications OK');
