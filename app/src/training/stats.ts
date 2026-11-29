/**
 * Statistiques du carnet d'entraînement : uniquement calculées depuis les séances réellement notées par la personne.
 * Fonctions pures (testées dans tests/training.test.ts) : 1RM estimé, volume, records, historique par exercice,
 * résumé par semaine, répartition par muscle, semaines d'affilée.
 */
import { exerciseById, type ExKind, type Muscle } from './exercises';

/** normale, échauffement (hors stats), dégressive (drop set : charge baissée juste après une série, compte comme série de travail). */
export type SetType = 'normal' | 'echauffement' | 'degressive';
/** `hint` = valeurs de la dernière fois, affichées en gris : valider une case vide reprend ces valeurs. */
export type WSet = { id: string; kg: number | null; reps: number | null; sec: number | null; done: boolean; type: SetType; /** Effort ressenti 6 à 10 (facultatif) ; répétitions en réserve = 10 − RPE. */ rpe?: number | null; hint?: { kg: number | null; reps: number | null; sec: number | null } };
/** `group` : exercices enchaînés en superset (même identifiant) ; `rpe` : colonne RPE affichée. */
export type WExercise = { exId: string; sets: WSet[]; note?: string; group?: string; rpe?: boolean };
export type Session = { id: string; name: string; startedAt: number; endedAt: number | null; exercises: WExercise[]; routineId?: string };

const DAY = 86_400_000;

/** Série qui compte dans les statistiques : validée, pas d'échauffement, avec des valeurs. */
export function counts(s: WSet, kind: ExKind): boolean {
  if (!s.done || s.type === 'echauffement') return false;
  if (kind === 'duree') return (s.sec ?? 0) > 0;
  return (s.reps ?? 0) > 0;
}

const kindOf = (exId: string): ExKind => exerciseById(exId)?.kind ?? 'charge';

/** 1RM estimé (formule d'Epley). Au-delà de 12 répétitions l'estimation n'a plus de sens : on ne la donne pas. */
export function e1rm(kg: number, reps: number): number {
  if (kg <= 0 || reps <= 0 || reps > 12) return 0;
  return reps === 1 ? kg : kg * (1 + reps / 30);
}

export const round1 = (n: number) => Math.round(n * 10) / 10;

/** Volume d'une série = kg × répétitions (le lest compte pour le poids du corps). */
export const setVolume = (s: WSet) => (s.kg ?? 0) * (s.reps ?? 0);

export function sessionVolume(s: Session): number {
  let v = 0;
  for (const x of s.exercises) for (const st of x.sets) if (counts(st, kindOf(x.exId))) v += setVolume(st);
  return v;
}

export function sessionSets(s: Session): number {
  let n = 0;
  for (const x of s.exercises) for (const st of x.sets) if (counts(st, kindOf(x.exId))) n++;
  return n;
}

export function sessionReps(s: Session): number {
  let n = 0;
  for (const x of s.exercises) for (const st of x.sets) if (counts(st, kindOf(x.exId))) n += st.reps ?? 0;
  return n;
}

export const sessionMinutes = (s: Session) => (s.endedAt ? Math.max(1, Math.round((s.endedAt - s.startedAt) / 60_000)) : 0);

/** Meilleures valeurs d'un exercice sur un ensemble de séances. */
export type Best = { heaviest: number; e1rm: number; setVolume: number; reps: number; sec: number; sessionVolume: number };
const ZERO: Best = { heaviest: 0, e1rm: 0, setVolume: 0, reps: 0, sec: 0, sessionVolume: 0 };

export function bestOf(sessions: Session[], exId: string): Best {
  const kind = kindOf(exId);
  const b = { ...ZERO };
  for (const s of sessions) {
    let vol = 0;
    for (const x of s.exercises) {
      if (x.exId !== exId) continue;
      for (const st of x.sets) {
        if (!counts(st, kind)) continue;
        const kg = st.kg ?? 0;
        const reps = st.reps ?? 0;
        b.heaviest = Math.max(b.heaviest, kg);
        b.e1rm = Math.max(b.e1rm, e1rm(kg, reps));
        b.setVolume = Math.max(b.setVolume, kg * reps);
        b.reps = Math.max(b.reps, reps);
        b.sec = Math.max(b.sec, st.sec ?? 0);
        vol += kg * reps;
      }
    }
    b.sessionVolume = Math.max(b.sessionVolume, vol);
  }
  return b;
}

export type RecordType = 'heaviest' | 'e1rm' | 'setVolume' | 'reps' | 'sec';
export type PR = { exId: string; type: RecordType; value: number; previous: number };

export const RECORD_LABEL: Record<RecordType, string> = {
  heaviest: 'Charge max',
  e1rm: '1RM estimé',
  setVolume: 'Meilleure série',
  reps: 'Répétitions max',
  sec: 'Durée max',
};

/** Records battus pendant `session` par rapport aux séances d'avant. Un tout premier passage n'est pas un record. */
export function recordsIn(session: Session, before: Session[]): PR[] {
  const out: PR[] = [];
  const seen = new Set<string>();
  for (const x of session.exercises) {
    if (seen.has(x.exId)) continue;
    seen.add(x.exId);
    const prevSessions = before.filter((s) => s.id !== session.id && s.exercises.some((y) => y.exId === x.exId));
    if (!prevSessions.length) continue;
    const prev = bestOf(prevSessions, x.exId);
    const now = bestOf([session], x.exId);
    const kind = kindOf(x.exId);
    const types: RecordType[] = kind === 'duree' ? ['sec'] : kind === 'poids_corps' && now.heaviest === 0 ? ['reps'] : ['heaviest', 'e1rm', 'setVolume'];
    for (const ty of types) if (now[ty] > prev[ty] && prev[ty] > 0) out.push({ exId: x.exId, type: ty, value: round1(now[ty]), previous: round1(prev[ty]) });
  }
  return out;
}

/** Records d'une série précise (pour le badge « Record » au moment où on la valide). */
export function isSetRecord(set: WSet, exId: string, before: Session[]): RecordType | null {
  const kind = kindOf(exId);
  if (!counts(set, kind)) return null;
  const prevSessions = before.filter((s) => s.exercises.some((y) => y.exId === exId));
  if (!prevSessions.length) return null;
  const prev = bestOf(prevSessions, exId);
  const kg = set.kg ?? 0;
  const reps = set.reps ?? 0;
  if (kind === 'duree') return (set.sec ?? 0) > prev.sec && prev.sec > 0 ? 'sec' : null;
  if (kind === 'poids_corps' && kg === 0) return reps > prev.reps && prev.reps > 0 ? 'reps' : null;
  if (kg > prev.heaviest && prev.heaviest > 0) return 'heaviest';
  const r = e1rm(kg, reps);
  if (r > prev.e1rm && prev.e1rm > 0) return 'e1rm';
  if (kg * reps > prev.setVolume && prev.setVolume > 0) return 'setVolume';
  return null;
}

/** Séries de la dernière séance qui contenait cet exercice (colonne « Avant » pendant la séance). */
export function previousSets(sessions: Session[], exId: string, excludeId?: string): WSet[] {
  const s = sessions
    .filter((x) => x.id !== excludeId && x.endedAt)
    .sort((a, b) => b.startedAt - a.startedAt)
    .find((x) => x.exercises.some((y) => y.exId === exId));
  if (!s) return [];
  return s.exercises.filter((y) => y.exId === exId).flatMap((y) => y.sets.filter((st) => st.done));
}

/** Un point par séance pour les courbes d'un exercice, du plus ancien au plus récent. */
export type ExPoint = { at: number; sessionId: string; heaviest: number; e1rm: number; volume: number; reps: number; sec: number; sets: WSet[] };

export function exerciseHistory(sessions: Session[], exId: string): ExPoint[] {
  const kind = kindOf(exId);
  return sessions
    .filter((s) => s.endedAt && s.exercises.some((x) => x.exId === exId))
    .sort((a, b) => a.startedAt - b.startedAt)
    .map((s) => {
      const b = bestOf([s], exId);
      const sets = s.exercises.filter((x) => x.exId === exId).flatMap((x) => x.sets.filter((st) => counts(st, kind)));
      return { at: s.startedAt, sessionId: s.id, heaviest: b.heaviest, e1rm: round1(b.e1rm), volume: b.sessionVolume, reps: b.reps, sec: b.sec, sets };
    })
    .filter((p) => p.sets.length > 0);
}

/** Lundi 00:00 (heure locale) de la semaine de `t`. */
export function weekStart(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return d.getTime();
}

export type Week = { start: number; sessions: number; volume: number; minutes: number; sets: number };

/** Les `n` dernières semaines (la plus ancienne d'abord), semaine en cours comprise. */
export function weeks(sessions: Session[], n: number, now = Date.now()): Week[] {
  const cur = weekStart(now);
  const out: Week[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(cur);
    d.setDate(d.getDate() - 7 * i);
    out.push({ start: d.getTime(), sessions: 0, volume: 0, minutes: 0, sets: 0 });
  }
  for (const s of sessions) {
    if (!s.endedAt) continue;
    const w = out.find((x) => x.start === weekStart(s.startedAt));
    if (!w) continue;
    w.sessions++;
    w.volume += sessionVolume(s);
    w.minutes += sessionMinutes(s);
    w.sets += sessionSets(s);
  }
  return out;
}

/** Semaines d'affilée avec au moins une séance. La semaine en cours ne casse pas la série tant qu'elle n'est pas finie. */
export function weekStreak(sessions: Session[], now = Date.now()): number {
  const done = new Set(sessions.filter((s) => s.endedAt).map((s) => weekStart(s.startedAt)));
  let n = 0;
  const d = new Date(weekStart(now));
  if (!done.has(d.getTime())) d.setDate(d.getDate() - 7);
  while (done.has(d.getTime())) {
    n++;
    d.setDate(d.getDate() - 7);
  }
  return n;
}

/** Séries validées par muscle (muscle principal = 1, secondaires = 0,5) depuis `since`. */
export function muscleSplit(sessions: Session[], since: number): { muscle: Muscle; sets: number }[] {
  const m = new Map<Muscle, number>();
  for (const s of sessions) {
    if (!s.endedAt || s.startedAt < since) continue;
    for (const x of s.exercises) {
      const ex = exerciseById(x.exId);
      if (!ex) continue;
      const n = x.sets.filter((st) => counts(st, ex.kind)).length;
      if (!n) continue;
      m.set(ex.muscle, (m.get(ex.muscle) ?? 0) + n);
      for (const sec of ex.secondary ?? []) m.set(sec, (m.get(sec) ?? 0) + n / 2);
    }
  }
  return [...m.entries()].map(([muscle, sets]) => ({ muscle, sets })).sort((a, b) => b.sets - a.sets);
}

/** Jours (clé AAAA-MM-JJ locale) avec au moins une séance terminée. */
export function trainingDays(sessions: Session[]): Set<string> {
  const out = new Set<string>();
  for (const s of sessions) if (s.endedAt) out.add(dayKeyOf(s.startedAt));
  return out;
}

export function dayKeyOf(t: number): string {
  const d = new Date(t);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

/** Exercices les plus pratiqués (pour la page Statistiques). */
export function topExercises(sessions: Session[], limit = 6): { exId: string; times: number; last: number }[] {
  const m = new Map<string, { times: number; last: number }>();
  for (const s of sessions) {
    if (!s.endedAt) continue;
    for (const id of new Set(s.exercises.filter((x) => x.sets.some((st) => counts(st, kindOf(x.exId)))).map((x) => x.exId))) {
      const v = m.get(id) ?? { times: 0, last: 0 };
      m.set(id, { times: v.times + 1, last: Math.max(v.last, s.startedAt) });
    }
  }
  return [...m.entries()].map(([exId, v]) => ({ exId, ...v })).sort((a, b) => b.times - a.times || b.last - a.last).slice(0, limit);
}

/** Nombre de records battus sur toutes les séances (chaque séance comparée à celles d'avant). */
export function allRecords(sessions: Session[]): (PR & { at: number; sessionId: string })[] {
  const done = sessions.filter((s) => s.endedAt).sort((a, b) => a.startedAt - b.startedAt);
  const out: (PR & { at: number; sessionId: string })[] = [];
  done.forEach((s, i) => {
    for (const pr of recordsIn(s, done.slice(0, i))) out.push({ ...pr, at: s.startedAt, sessionId: s.id });
  });
  return out.reverse();
}

/** « 62,5 » ou « 62.5 » → 62.5 ; vide ou invalide → null. */
export function parseNum(txt: string): number | null {
  const v = parseFloat(txt.replace(',', '.').replace(/[^0-9.]/g, ''));
  return Number.isFinite(v) && v >= 0 ? v : null;
}

export const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : String(round1(n)).replace('.', ','));
export const fmtVolume = (kg: number) => (kg >= 10_000 ? fmtNum(round1(kg / 1000)) + ' t' : Math.round(kg).toLocaleString('fr-FR').replace(/ |,/g, ' ') + ' kg');
export function fmtDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return m ? m + ':' + String(s).padStart(2, '0') : s + ' s';
}
export const fmtMinutes = (min: number) => (min >= 60 ? Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0') : min + ' min');
export { DAY };

export type Suggestion = { kg: number | null; reps: number | null; why: string };

const STEP: Record<string, number> = { barre: 2.5, machine: 2.5, poulie: 2.5, halteres: 2, kettlebell: 4, poids_corps: 2.5, autre: 2.5 };

/**
 * Suggestion de progression (double progression) à partir de la dernière séance réelle sur l'exercice :
 * toutes les séries de travail réussies au même nombre de répétitions ou plus → petite hausse de charge (10 % au plus,
 * arrondie au pas du matériel : 2,5 kg à la barre, 1 kg entier aux haltères) ; sinon même charge et viser autant de répétitions sur chaque série. Jamais de hausse
 * automatique sans historique, ni de hausse si la dernière série était notée RPE 10 (à l'échec).
 */
export function suggestNext(sessions: Session[], exId: string, kind: ExKind, equipment: string, excludeId?: string): Suggestion | null {
  const prev = previousSets(sessions, exId, excludeId).filter((s) => s.type === 'normal' && counts(s, kind));
  if (!prev.length) return null;
  if (kind === 'duree') {
    const best = Math.max(...prev.map((s) => s.sec ?? 0));
    return { kg: null, reps: null, why: 'La dernière fois : ' + fmtDuration(best) + '. Vise ' + fmtDuration(best + 5) + '.' };
  }
  const reps = prev.map((s) => s.reps ?? 0);
  const kgs = prev.map((s) => s.kg ?? 0);
  const top = Math.max(...kgs);
  const target = reps[0];
  const sameLoad = kgs.every((k) => k === top);
  const allHit = sameLoad && reps.every((r) => r >= target) && prev.length >= 2;
  const maxed = prev.some((s) => (s.rpe ?? 0) >= 10);
  if (kind === 'poids_corps' && top === 0) {
    return allHit && !maxed
      ? { kg: null, reps: target + 1, why: 'Toutes tes séries à ' + target + ' reps la dernière fois : vise ' + (target + 1) + '.' }
      : { kg: null, reps: target, why: 'Vise ' + target + ' reps sur chaque série, comme ta première série de la dernière fois.' };
  }
  if (allHit && !maxed) {
    // haltères et kettlebells existent par kilos entiers : on arrondit au kilo
    const whole = equipment === 'halteres' || equipment === 'kettlebell';
    const raw = Math.min(STEP[equipment] ?? 2.5, top * 0.1);
    const inc = whole ? Math.max(1, Math.round(raw)) : Math.max(0.5, Math.round(raw * 2) / 2);
    const kg = round1(top + inc);
    return { kg, reps: target, why: 'Toutes tes séries à ' + fmtNum(top) + ' kg × ' + target + ' réussies : essaie ' + fmtNum(kg) + ' kg.' };
  }
  return { kg: top, reps: target, why: maxed ? 'Dernière série à l’échec : garde ' + fmtNum(top) + ' kg et vise ' + target + ' reps propres.' : 'Garde ' + fmtNum(top) + ' kg et vise ' + target + ' reps sur chaque série.' };
}
