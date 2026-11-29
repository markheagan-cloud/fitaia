/** Fiches techniques, alternatives, suggestions de progression, programmes de départ (lot 2 de FITAIA 2.0). */
import { createCheck } from './helpers/check';
import { EXERCISES, STARTER_ROUTINES, exerciseById } from '../src/training/exercises';
import { GUIDES, alternativesOf, guideOf, levelOf } from '../src/training/guide';
import { suggestNext, type Session, type WSet } from '../src/training/stats';

const t = createCheck();
const S = (kg: number | null, reps: number | null, extra: Partial<WSet> = {}): WSet => ({ id: Math.random().toString(36), kg, reps, sec: null, done: true, type: 'normal', ...extra });
const sess = (id: string, at: number, exId: string, sets: WSet[]): Session => ({ id, name: id, startedAt: at, endedAt: at + 3_600_000, exercises: [{ exId, sets }] });

// catalogue et fiches
t.ok(EXERCISES.length >= 100, 'au moins 100 exercices (' + EXERCISES.length + ')');
t.ok(EXERCISES.every((x) => guideOf(x.id)), 'chaque exercice a sa fiche technique');
t.ok(Object.keys(GUIDES).every((id) => exerciseById(id)), 'aucune fiche orpheline');
t.ok(Object.values(GUIDES).every((g) => g.setup.length > 20 && g.steps.length >= 2 && g.mistakes.length >= 1), 'fiches complètes : mise en place, 2 étapes, erreurs');
t.ok([1, 2, 3].every((l) => EXERCISES.some((x) => levelOf(x.id) === l)), 'les trois niveaux existent');
t.ok(['fentes-arriere', 'jumping-jacks', 'mountain-climbers', 'burpees', 'crunch', 'montees-genoux', 'squats-sautes', 'dips'].every((id) => exerciseById(id)), 'les exercices caméra visés par le cahier existent dans le carnet');

// alternatives
const alt = alternativesOf('dc-barre');
t.ok(alt.length >= 3 && alt.every((x) => x.id !== 'dc-barre'), 'alternatives au développé couché');
t.ok(alt[0].muscle === 'pectoraux' && alt[0].equipment !== 'barre', 'première alternative : même muscle, autre matériel');
t.ok(alternativesOf('dc-barre', 10, ['barre', 'machine', 'poulie', 'halteres']).every((x) => x.equipment === 'poids_corps' || x.equipment === 'kettlebell' || x.equipment === 'autre'), 'sans matériel de salle : alternatives au poids du corps');
t.ok(alternativesOf('tapis').every((x) => x.muscle === 'cardio'), 'cardio remplacé par du cardio');
t.ok(alternativesOf('inconnu').length === 0, 'exercice inconnu : aucune alternative');

const sg = alternativesOf('squat-goblet').slice(0, 3).map((x) => x.id);
t.ok(!sg.includes('adducteurs') && !sg.includes('leg-extension'), 'squat goblet : alternatives polyarticulaires d’abord (' + sg.join(', ') + ')');

// suggestions
const d = (n: number) => Date.UTC(2026, 10, n);
t.ok(suggestNext([], 'dc-barre', 'charge', 'barre') === null, 'sans historique : aucune suggestion');
const up = suggestNext([sess('a', d(20), 'dc-barre', [S(60, 8), S(60, 8), S(60, 8)])], 'dc-barre', 'charge', 'barre')!;
t.ok(up.kg === 62.5 && up.reps === 8, 'toutes les séries réussies : +2,5 kg à la barre');
const hold = suggestNext([sess('a', d(20), 'dc-barre', [S(60, 8), S(60, 7), S(60, 6)])], 'dc-barre', 'charge', 'barre')!;
t.ok(hold.kg === 60 && hold.reps === 8, 'répétitions en baisse : même charge');
const fail = suggestNext([sess('a', d(20), 'dc-barre', [S(60, 8), S(60, 8, { rpe: 10 })])], 'dc-barre', 'charge', 'barre')!;
t.ok(fail.kg === 60 && /échec/.test(fail.why), 'série à l’échec : pas de hausse');
const small = suggestNext([sess('a', d(20), 'elevations-laterales', [S(6, 15), S(6, 15)])], 'elevations-laterales', 'charge', 'halteres')!;
t.ok(small.kg === 7, 'haltères : petite hausse au kilo entier (' + small.kg + ')');
const gob = suggestNext([sess('a', d(20), 'squat-goblet', [S(16, 12), S(16, 12)])], 'squat-goblet', 'charge', 'halteres')!;
t.ok(gob.kg === 18, 'haltère de 16 kg → 18 kg (' + gob.kg + ')');
const bw = suggestNext([sess('a', d(20), 'pompes', [S(null, 12), S(null, 12)])], 'pompes', 'poids_corps', 'poids_corps')!;
t.ok(bw.kg === null && bw.reps === 13, 'poids du corps : +1 répétition');
const last = suggestNext([sess('b', d(22), 'dc-barre', [S(62.5, 6), S(62.5, 6)]), sess('a', d(20), 'dc-barre', [S(60, 8), S(60, 8)])], 'dc-barre', 'charge', 'barre')!;
t.ok(last.kg === 65, 'basée sur la séance la plus récente');

// programmes
t.ok(STARTER_ROUTINES.length >= 10, 'programmes de départ : full body, PPL, upper/lower, force, maison, express, reprise');
t.ok(STARTER_ROUTINES.every((r) => r.items.every((i) => exerciseById(i.exId))), 'programmes : exercices connus');
t.ok(STARTER_ROUTINES.filter((r) => r.items.some((i) => i.group)).every((r) => r.items.filter((i) => i.group).length >= 2), 'supersets : au moins deux exercices par groupe');
t.ok(new Set(STARTER_ROUTINES.map((r) => r.id)).size === STARTER_ROUTINES.length, 'identifiants de programmes uniques');

console.log(t.count() + ' vérifications OK');
