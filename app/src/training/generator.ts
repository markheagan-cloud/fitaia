/**
 * Générateur de programme (module 06, FITAIA 2.0) : objectif, jours par semaine, durée, matériel et niveau →
 * un programme par jour de la semaine type, avec séries et répétitions. Logique pure, déterministe, testée dans
 * tests/training-generator.test.ts. Règles de bon sens d'entraînement, pas une prescription médicale.
 */
import { EXERCISES, exerciseById, type Equipment, type Exercise, type Muscle } from './exercises';
import { levelOf, type Level } from './guide';

export type Goal = 'force' | 'muscle' | 'forme' | 'perte';
export type Gear = 'salle' | 'halteres' | 'maison';
export type GenInput = { goal: Goal; days: 2 | 3 | 4 | 5; minutes: 30 | 45 | 60; gear: Gear; level: Level };
export type GenItem = { exId: string; sets: number; reps?: number; group?: string };
export type GenDay = { name: string; sub: string; items: GenItem[] };
export type GenPlan = { days: GenDay[]; split: string; notes: string[] };

export const GOAL_LABEL: Record<Goal, string> = { force: 'Force', muscle: 'Prise de muscle', forme: 'Remise en forme', perte: 'Perte de poids' };
export const GEAR_LABEL: Record<Gear, string> = { salle: 'Salle complète', halteres: 'Haltères', maison: 'Sans matériel' };

const GEAR: Record<Gear, Equipment[]> = {
  salle: ['barre', 'halteres', 'machine', 'poulie', 'poids_corps', 'kettlebell', 'autre'],
  halteres: ['halteres', 'poids_corps', 'kettlebell'],
  maison: ['poids_corps'],
};
/** Matériel préféré par ordre, selon l'objectif (force : barre d'abord ; débutant : machines et haltères d'abord). */
function equipOrder(goal: Goal, level: Level): Equipment[] {
  if (goal === 'force' && level >= 2) return ['barre', 'halteres', 'machine', 'poulie', 'poids_corps', 'kettlebell', 'autre'];
  if (level === 1) return ['machine', 'halteres', 'poulie', 'poids_corps', 'kettlebell', 'barre', 'autre'];
  return ['halteres', 'barre', 'machine', 'poulie', 'poids_corps', 'kettlebell', 'autre'];
}

type Slot = { muscle: Muscle; compound?: boolean; prefer?: readonly string[] };
const S = (muscle: Muscle, compound = false, prefer?: readonly string[]): Slot => ({ muscle, compound, prefer });

/** Mouvements de base, choisis en premier quand le matériel et le niveau le permettent (ordre = préférence). */
const STAPLES: Partial<Record<Muscle, readonly string[]>> = {
  quadriceps: ['squat', 'presse', 'squat-goblet', 'hack-squat', 'squat-bulgare', 'fentes', 'squat-pdc', 'fentes-arriere'],
  pectoraux: ['dc-barre', 'dc-halteres', 'dc-machine', 'di-halteres', 'di-barre', 'pompes', 'pompes-inclinees'],
  dos: ['rowing-barre', 'tirage-vertical', 'rowing-haltere', 'tractions', 'tirage-horizontal', 'rowing-machine', 'tractions-assistees', 'rowing-inverse'],
  ischios: ['sdt-roumain', 'sdt-roumain-halteres', 'leg-curl-assis', 'leg-curl-allonge', 'pont-fessier'],
  fessiers: ['hip-thrust', 'pont-fessier', 'kettlebell-swing'],
  epaules: ['dm-halteres', 'dm-barre', 'dm-machine', 'elevations-laterales', 'pompes-piquees'],
  biceps: ['curl-halteres', 'curl-barre', 'curl-marteau', 'curl-poulie'],
  triceps: ['triceps-poulie', 'dips', 'barre-front', 'extension-nuque', 'dips-banc', 'pompes-diamant'],
  abdos: ['gainage', 'releve-jambes', 'crunch-poulie', 'dead-bug', 'gainage-lateral', 'crunch'],
  mollets: ['mollets-debout', 'mollets-assis', 'mollets-pdc'],
};
const REAR_DELTS = ['face-pull', 'oiseau', 'oiseau-machine'] as const;
const SIDE_DELTS = ['elevations-laterales', 'elevations-laterales-poulie'] as const;

/** Séances types : les premiers créneaux sont les gros mouvements, la durée coupe la fin de liste. */
const DAY_TYPES = {
  full: { name: 'Full body', sub: 'Tout le corps', slots: [S('quadriceps', true), S('pectoraux', true), S('dos', true), S('ischios', true), S('epaules', true), S('abdos'), S('biceps'), S('triceps')] },
  push: { name: 'Poussée', sub: 'Pectoraux, épaules, triceps', slots: [S('pectoraux', true), S('epaules', true), S('pectoraux'), S('epaules', false, SIDE_DELTS), S('triceps'), S('triceps'), S('abdos')] },
  pull: { name: 'Tirage', sub: 'Dos, biceps', slots: [S('dos', true), S('dos', true), S('dos'), S('epaules', false, REAR_DELTS), S('biceps'), S('biceps'), S('abdos')] },
  legs: { name: 'Jambes', sub: 'Quadriceps, ischios, fessiers, mollets', slots: [S('quadriceps', true), S('ischios', true), S('quadriceps'), S('fessiers', true), S('ischios'), S('mollets'), S('abdos')] },
  upper: { name: 'Haut du corps', sub: 'Pectoraux, dos, épaules, bras', slots: [S('pectoraux', true), S('dos', true), S('epaules', true), S('dos'), S('biceps'), S('triceps'), S('epaules', false, SIDE_DELTS)] },
  lower: { name: 'Bas du corps', sub: 'Jambes, fessiers, abdos', slots: [S('quadriceps', true), S('ischios', true), S('fessiers', true), S('quadriceps'), S('mollets'), S('abdos'), S('ischios')] },
} as const;
type DayType = keyof typeof DAY_TYPES;

export function splitOf(days: GenInput['days'], level: Level): { label: string; plan: DayType[] } {
  if (days === 2) return { label: 'Full body, 2 séances différentes', plan: ['full', 'full'] };
  if (days === 3) return level === 1 ? { label: 'Full body, 3 séances différentes', plan: ['full', 'full', 'full'] } : { label: 'Poussée / Tirage / Jambes', plan: ['push', 'pull', 'legs'] };
  if (days === 4) return { label: 'Haut / Bas du corps, 2 fois', plan: ['upper', 'lower', 'upper', 'lower'] };
  return { label: 'Poussée / Tirage / Jambes + Haut / Bas', plan: ['push', 'pull', 'legs', 'upper', 'lower'] };
}

/** Séries × répétitions selon l'objectif et le rang dans la séance (gros mouvement ou accessoire). */
export function dose(goal: Goal, ex: Exercise, main: boolean): { sets: number; reps?: number } {
  if (ex.kind === 'duree') return { sets: 3 };
  if (goal === 'force') return main ? { sets: 5, reps: 5 } : { sets: 3, reps: 8 };
  if (goal === 'muscle') return main ? { sets: 4, reps: 8 } : { sets: 3, reps: 12 };
  if (goal === 'perte') return { sets: 3, reps: main ? 12 : 15 };
  return main ? { sets: 3, reps: 10 } : { sets: 3, reps: 12 };
}

const isCompound = (x: Exercise) => (x.secondary ?? []).length > 0;

function candidates(slot: Slot, inp: GenInput): Exercise[] {
  const allowed = GEAR[inp.gear];
  const order = equipOrder(inp.goal, inp.level);
  const pool = EXERCISES.filter((x) => x.muscle === slot.muscle && allowed.includes(x.equipment) && levelOf(x.id) <= inp.level && x.muscle !== 'cardio');
  const prefer = slot.prefer ?? STAPLES[slot.muscle] ?? [];
  const rank = (x: Exercise) => (prefer.includes(x.id) ? prefer.indexOf(x.id) : 50);
  const score = (x: Exercise) => (slot.compound ? (isCompound(x) ? 0 : 1000) : 0) + rank(x) * 10 + order.indexOf(x.equipment);
  return pool.sort((a, b) => score(a) - score(b) || a.id.localeCompare(b.id));
}

export function generatePlan(inp: GenInput): GenPlan {
  const split = splitOf(inp.days, inp.level);
  const usedWeek = new Map<string, number>();
  const seenType = new Map<DayType, number>();
  const notes: string[] = [];
  const days: GenDay[] = split.plan.map((type, di) => {
    const variant = seenType.get(type) ?? 0;
    seenType.set(type, variant + 1);
    const def = DAY_TYPES[type];
    const used = new Set<string>();
    const items: GenItem[] = [];
    for (const slot of def.slots) {
      const list = candidates(slot, inp).filter((x) => !used.has(x.id));
      if (!list.length) continue;
      // variété : parmi les mouvements de base, celui qui a le moins servi dans la semaine (tri stable) ;
      // en force, les gros mouvements restent les mêmes d'une séance à l'autre (c'est eux qu'on fait progresser)
      const prefer = slot.prefer ?? STAPLES[slot.muscle] ?? [];
      const staples = list.filter((x) => prefer.includes(x.id));
      const keepMain = inp.goal === 'force' && slot.compound;
      const pick = keepMain || !staples.length ? list[0] : [...staples].sort((a, b) => (usedWeek.get(a.id) ?? 0) - (usedWeek.get(b.id) ?? 0))[0];
      used.add(pick.id);
      items.push({ exId: pick.id, ...dose(inp.goal, pick, items.length < 2 && isCompound(pick)) });
    }
    // perte de poids : accessoires en supersets (moins de repos, séance plus dense)
    if (inp.goal === 'perte') for (let k = 2; k + 1 < items.length; k += 2) items[k].group = items[k + 1].group = 's' + k;
    fitToTime(items, inp);
    for (const x of items) usedWeek.set(x.exId, (usedWeek.get(x.exId) ?? 0) + 1);
    const letter = split.plan.filter((t) => t === type).length > 1 ? ' ' + String.fromCharCode(65 + variant) : '';
    return { name: def.name + letter, sub: def.sub + ' · ' + inp.minutes + ' min · jour ' + (di + 1), items };
  });
  if (inp.gear === 'maison') notes.push('Sans matériel : tractions et rowing inversé demandent une barre ou une table solide ; remplace-les si besoin.');
  if (inp.goal === 'force') notes.push('Force : 2 minutes de repos ou plus sur les gros mouvements, charge qui laisse 1 à 2 répétitions en réserve.');
  if (inp.goal === 'perte') notes.push('Perte de poids : les exercices liés se font en superset. Ce qui compte le plus reste l’alimentation et la régularité.');
  if (inp.level === 1) notes.push('Débutant : commence léger, la technique d’abord. Le carnet te proposera d’augmenter quand tu réussis toutes tes séries.');
  if (days.some((d) => d.items.length < 4)) notes.push('Ton matériel ou ta durée limitent le choix : certaines séances ont peu d’exercices.');
  return { days, split: split.label, notes };
}

/**
 * Ajuste la séance à la durée choisie : on retire les derniers exercices (accessoires) tant qu'elle déborde
 * (3 exercices au minimum), puis on ajoute des séries (5 max sur les gros mouvements, 4 sur le reste) si elle est trop courte.
 */
function fitToTime(items: GenItem[], inp: GenInput) {
  const est = () => estimateMinutes({ name: '', sub: '', items }, inp.goal);
  while (items.length > 7 || (items.length > 3 && est() > inp.minutes + 3)) items.pop();
  const cap = (k: number) => (k < 2 ? 5 : 4);
  for (let round = 0; round < 3 && est() < inp.minutes - 7; round++) {
    for (let k = 0; k < items.length && est() < inp.minutes - 7; k++) if (items[k].sets < cap(k)) items[k].sets += 1;
  }
  // un superset garde ses deux exercices ensemble : pas de superset à un seul exercice après la coupe
  for (const x of items) if (x.group && items.filter((y) => y.group === x.group).length < 2) delete x.group;
}

/** Durée estimée d'une séance générée (séries × (exécution + repos)), en minutes. */
export function estimateMinutes(day: GenDay, goal: Goal): number {
  const rest = goal === 'force' ? 120 : goal === 'perte' ? 45 : 75;
  const sec = day.items.reduce((s, x) => {
    const ex = exerciseById(x.exId);
    const work = ex?.kind === 'duree' ? 40 : (x.reps ?? 10) * 3.5;
    return s + x.sets * (work + (x.group ? rest * 0.5 : rest));
  }, 0);
  return Math.round(sec / 60 + 5); // + échauffement
}
