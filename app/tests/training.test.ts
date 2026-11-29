/** Carnet d'entraînement : statistiques (src/training/stats.ts) et recherche d'exercices. */
import { createCheck } from './helpers/check';
import { searchExercises, EXERCISES, exerciseById, STARTER_ROUTINES } from '../src/training/exercises';
import {
  e1rm, bestOf, recordsIn, isSetRecord, previousSets, exerciseHistory, weeks, weekStreak, muscleSplit, sessionVolume,
  sessionSets, parseNum, weekStart, allRecords, fmtVolume, type Session, type WSet,
} from '../src/training/stats';

const t = createCheck();
const S = (kg: number | null, reps: number | null, done = true, type: 'normal' | 'echauffement' = 'normal', sec: number | null = null): WSet => ({ id: Math.random().toString(36), kg, reps, sec, done, type });
const day = (y: number, m: number, d: number, h = 18) => new Date(y, m - 1, d, h).getTime();
const sess = (id: string, at: number, ex: { exId: string; sets: WSet[] }[]): Session => ({ id, name: id, startedAt: at, endedAt: at + 50 * 60_000, exercises: ex });

// catalogue
t.ok(new Set(EXERCISES.map((x) => x.id)).size === EXERCISES.length, 'identifiants d’exercices uniques');
t.ok(STARTER_ROUTINES.every((r) => r.items.every((i) => exerciseById(i.exId))), 'les programmes de départ n’utilisent que des exercices connus');
t.ok(searchExercises('developpe couche')[0]?.id.startsWith('dc-'), 'recherche sans accents');
t.ok(searchExercises('', 'biceps').every((x) => x.muscle === 'biceps' || (x.secondary ?? []).includes('biceps')), 'filtre par muscle');

// 1RM
t.ok(e1rm(100, 1) === 100, '1RM d’une seule répétition = la charge');
t.ok(Math.abs(e1rm(100, 5) - 116.67) < 0.01, 'Epley : 100 kg × 5 ≈ 116,7');
t.ok(e1rm(40, 20) === 0, 'pas de 1RM au-delà de 12 répétitions');

// volume, échauffement et séries non validées exclues
const a = sess('a', day(2026, 11, 2), [{ exId: 'dc-barre', sets: [S(40, 10, true, 'echauffement'), S(80, 8), S(80, 7), S(85, 5, false)] }]);
t.equal(sessionVolume(a), 80 * 8 + 80 * 7, 'volume = séries validées hors échauffement');
t.equal(sessionSets(a), 2, 'séries comptées');

// records
const b = sess('b', day(2026, 11, 5), [{ exId: 'dc-barre', sets: [S(82.5, 6), S(80, 8)] }]);
const prs = recordsIn(b, [a]);
t.ok(prs.some((p) => p.type === 'heaviest' && p.value === 82.5 && p.previous === 80), 'record de charge détecté');
t.ok(!prs.some((p) => p.type === 'setVolume'), 'pas de faux record de volume (80×8 égalé, pas battu)');
t.equal(recordsIn(a, []), [], 'premier passage sur un exercice : aucun record');
t.ok(isSetRecord(S(85, 3), 'dc-barre', [a]) === 'heaviest', 'badge record sur la série');
t.ok(isSetRecord(S(70, 8), 'dc-barre', [a]) === null, 'série plus légère : pas de record');
t.ok(isSetRecord(S(80, 9), 'dc-barre', [a]) === 'e1rm', 'même charge, une rep de plus : record de 1RM estimé');

// poids du corps et durée
const p1 = sess('p1', day(2026, 11, 3), [{ exId: 'tractions', sets: [S(null, 8)] }, { exId: 'gainage', sets: [S(null, null, true, 'normal', 45)] }]);
const p2 = sess('p2', day(2026, 11, 6), [{ exId: 'tractions', sets: [S(null, 10)] }, { exId: 'gainage', sets: [S(null, null, true, 'normal', 60)] }]);
const pr2 = recordsIn(p2, [p1]);
t.ok(pr2.some((p) => p.exId === 'tractions' && p.type === 'reps' && p.value === 10), 'record de répétitions au poids du corps');
t.ok(pr2.some((p) => p.exId === 'gainage' && p.type === 'sec' && p.value === 60), 'record de durée (gainage)');

// séries précédentes et historique
t.equal(previousSets([a, b], 'dc-barre').map((s) => s.kg), [82.5, 80], 'colonne « Avant » = dernière séance');
const h = exerciseHistory([b, a], 'dc-barre');
t.ok(h.length === 2 && h[0].sessionId === 'a' && h[1].heaviest === 82.5, 'historique trié du plus ancien au plus récent');
t.ok(bestOf([a, b], 'dc-barre').sessionVolume === 640 + 560, 'meilleur volume de séance (la première, 1 200 kg)');

// semaines
const now = day(2026, 11, 26); // jeudi
t.ok(new Date(weekStart(now)).getDay() === 1, 'les semaines commencent le lundi');
const w = weeks([a, b, p1, p2], 4, now);
t.ok(w.length === 4 && w[3].sessions === 0 && w[0].sessions === 4, 'résumé par semaine');
t.equal(weekStreak([sess('x', day(2026, 11, 17), []), sess('y', day(2026, 11, 10), [])], now), 2, 'semaine en cours vide : la série continue');
t.equal(weekStreak([sess('x', day(2026, 11, 24), []), sess('y', day(2026, 11, 10), [])], now), 1, 'une semaine sautée casse la série');

// muscles
const m = muscleSplit([a], 0);
t.ok(m[0].muscle === 'pectoraux' && m[0].sets === 2 && m.some((x) => x.muscle === 'triceps' && x.sets === 1), 'répartition : principal 1, secondaire 0,5');

// tous les records
t.ok(allRecords([a, b, p1, p2]).length >= 3, 'liste des records toutes séances');

// saisie
t.ok(parseNum('62,5') === 62.5 && parseNum('') === null && parseNum('abc') === null, 'virgule française acceptée');
t.ok(fmtVolume(12_500) === '12,5 t' && fmtVolume(1280) === '1 280 kg', 'format du volume');

console.log(t.count() + ' vérifications OK');
