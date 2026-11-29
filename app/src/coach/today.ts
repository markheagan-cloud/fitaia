/**
 * Accueil « Aujourd'hui » : logique pure et testée. Elle ne lit que les vraies données de la personne (repas, défis,
 * séances, eau, sommeil, ressenti) et rend null / « Indisponible » quand une donnée manque. Aucune valeur inventée.
 */
import { dayKey } from '@/store/economy';

export type HomeModule = 'journee' | 'seance' | 'missions' | 'nutrition' | 'eau' | 'recup' | 'montre' | 'semaine' | 'repas' | 'communaute';

export const DEFAULT_ORDER: HomeModule[] = ['journee', 'missions', 'seance', 'nutrition', 'eau', 'recup', 'montre', 'semaine', 'repas', 'communaute'];

export const MODULE_LABEL: Record<HomeModule, string> = {
  journee: 'Ta journée',
  seance: 'Séance du jour',
  missions: 'Missions du jour',
  nutrition: 'Calories et macros',
  eau: 'Hydratation',
  recup: 'Sommeil et récupération',
  montre: 'Montre connectée',
  semaine: 'Ta semaine',
  repas: 'Idée de repas',
  communaute: 'Communauté',
};

export type DayState = 'reveil' | 'avant-entrainement' | 'apres-entrainement' | 'avant-repas' | 'fin-de-journee' | 'repos' | 'reprise';

export type TodayInput = {
  now: Date;
  /** Jours (clé AAAA-MM-JJ) où quelque chose a été fait : repas, défi, séance, eau. */
  activeDays: string[];
  mealsToday: number;
  lastMealAt: number | null;
  trainedToday: boolean;
  pushDone: boolean;
  restDay: boolean;
};

const DAY = 86_400_000;

/** Nombre de jours pleins sans aucune activité avant aujourd'hui (0 si hier était actif, null si jamais actif). */
export function daysAway(activeDays: string[], now: Date): number | null {
  const today = dayKey(now);
  const past = activeDays.filter((d) => d < today).sort();
  if (!past.length) return null;
  const last = past[past.length - 1];
  const [y, m, d] = last.split('-').map(Number);
  const lastMid = new Date(y, m - 1, d).getTime();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((todayMid - lastMid) / DAY) - 1);
}

/** Moment de la journée, dans l'ordre de priorité : repos choisi, reprise après absence, puis l'heure et ce qui est fait. */
export function dayState(i: TodayInput): DayState {
  if (i.restDay) return 'repos';
  const away = daysAway(i.activeDays, i.now);
  const doneSomethingToday = i.activeDays.includes(dayKey(i.now));
  if (away !== null && away >= 3 && !doneSomethingToday) return 'reprise';
  const h = i.now.getHours() + i.now.getMinutes() / 60;
  if (h >= 20.5) return 'fin-de-journee';
  if (i.trainedToday || i.pushDone) {
    if (h < 10.5 && i.mealsToday === 0) return 'reveil';
    return 'apres-entrainement';
  }
  if (h < 10.5) return 'reveil';
  const mealHour = (h >= 11.5 && h < 14) || (h >= 18.5 && h < 21);
  const recentMeal = i.lastMealAt !== null && i.now.getTime() - i.lastMealAt < 2.5 * 3_600_000;
  if (mealHour && !recentMeal) return 'avant-repas';
  return 'avant-entrainement';
}

export const STATE_COPY: Record<DayState, { title: string; line: string }> = {
  reveil: { title: 'Bien réveillé ?', line: 'Note ta nuit et ton énergie, on adapte la séance du jour.' },
  'avant-entrainement': { title: 'Prêt à bouger', line: 'Ta séance du jour t’attend plus bas.' },
  'apres-entrainement': { title: 'Séance faite, bravo', line: 'Pense à boire et à manger des protéines dans les heures qui viennent.' },
  'avant-repas': { title: 'C’est l’heure de manger', line: 'Photo, code-barres ou recherche : enregistre ton repas en quelques secondes.' },
  'fin-de-journee': { title: 'Fin de journée', line: 'Regarde ton bilan, prépare demain et laisse ton corps récupérer.' },
  repos: { title: 'Jour de repos', line: 'Le repos fait partie du programme. Marche, mobilité et sommeil suffisent aujourd’hui.' },
  reprise: { title: 'Content de te revoir', line: 'Pas de rattrapage, pas de pénalité. On reprend avec une séance courte.' },
};

/** Objectif d'eau : choix de la personne, sinon 30 ml par kg arrondi à 250 ml, entre 1,5 et 3,5 L. */
export function waterGoalFor(weightKg: number | null, custom: number | null): number {
  if (custom && custom > 0) return custom;
  if (!weightKg || weightKg <= 0) return 2000;
  return Math.min(3500, Math.max(1500, Math.round((weightKg * 30) / 250) * 250));
}

/** Durée d'une nuit depuis deux heures « HH:MM » (coucher la veille, réveil le jour même). null si illisible. */
export function sleepMinutes(bed: string, wake: string): number | null {
  const p = (s: string) => {
    const m = /^(\d{1,2})[:h](\d{2})$/.exec(s.trim());
    if (!m) return null;
    const h = Number(m[1]);
    const mi = Number(m[2]);
    return h < 24 && mi < 60 ? h * 60 + mi : null;
  };
  const b = p(bed);
  const w = p(wake);
  if (b === null || w === null) return null;
  const d = (w - b + 1440) % 1440;
  return d > 0 && d <= 16 * 60 ? d : null;
}

export const fmtSleep = (min: number) => Math.floor(min / 60) + ' h ' + String(Math.round(min % 60)).padStart(2, '0');

export type RecoveryInput = {
  sleepMin: number | null;
  energy: number | null; // 1..5
  fatigue: number | null; // 1..5
  soreCount: number;
  /** Séries de travail validées ces 2 derniers jours (hors aujourd'hui) et aujourd'hui. */
  recentSets: number;
};

export type Recovery = { level: 'basse' | 'moyenne' | 'bonne'; score: number; reasons: string[]; advice: string };

/**
 * Estimation de récupération (pas un diagnostic) : seulement à partir de ce que la personne a déclaré ou enregistré.
 * Sans nuit ni ressenti, rend null (l'écran affiche « Indisponible »).
 */
export function recovery(i: RecoveryInput): Recovery | null {
  if (i.sleepMin === null && i.energy === null && i.fatigue === null) return null;
  let score = 0;
  let weight = 0;
  const reasons: string[] = [];
  if (i.sleepMin !== null) {
    const s = i.sleepMin >= 450 ? 1 : i.sleepMin >= 390 ? 0.7 : i.sleepMin >= 330 ? 0.45 : 0.2;
    score += s * 2;
    weight += 2;
    reasons.push('nuit de ' + fmtSleep(i.sleepMin));
  }
  if (i.energy !== null) {
    score += ((i.energy - 1) / 4) * 1.5;
    weight += 1.5;
    reasons.push('énergie ' + i.energy + '/5');
  }
  if (i.fatigue !== null) {
    score += ((5 - i.fatigue) / 4) * 1.5;
    weight += 1.5;
    reasons.push('fatigue ' + i.fatigue + '/5');
  }
  let pct = score / weight;
  if (i.soreCount > 0) {
    pct -= Math.min(0.2, i.soreCount * 0.05);
    reasons.push(i.soreCount + (i.soreCount > 1 ? ' zones courbaturées' : ' zone courbaturée'));
  }
  if (i.recentSets >= 30) {
    pct -= 0.1;
    reasons.push(i.recentSets + ' séries ces 2 derniers jours');
  }
  pct = Math.max(0, Math.min(1, pct));
  const level = pct >= 0.66 ? 'bonne' : pct >= 0.4 ? 'moyenne' : 'basse';
  const advice =
    level === 'bonne'
      ? 'Tu peux suivre ta séance prévue.'
      : level === 'moyenne'
        ? 'Séance possible, garde une ou deux répétitions en réserve.'
        : 'Une séance légère, de la mobilité ou du repos sont de bonnes options aujourd’hui.';
  return { level, score: Math.round(pct * 100), reasons, advice };
}

export type MissionInput = {
  mealsToday: number;
  waterMl: number;
  waterGoal: number;
  pushDone: boolean;
  trainedToday: boolean;
  checkedIn: boolean;
  sleepLogged: boolean;
  steps: number | null;
  restDay: boolean;
};

export type Mission = { id: string; label: string; sub: string; progress: number; done: boolean; route?: string };

/**
 * Missions du jour : 4 au plus, choisies d'après la journée réelle. Une mission n'est « faite » que si l'action est
 * vraiment enregistrée. Aucune ne récompense le fait de manger moins, et le jour de repos remplace l'effort par la récup.
 */
export function missions(i: MissionInput): Mission[] {
  const list: Mission[] = [];
  list.push({
    id: 'repas',
    label: 'Enregistrer 3 repas',
    sub: i.mealsToday + ' sur 3',
    progress: Math.min(1, i.mealsToday / 3),
    done: i.mealsToday >= 3,
    route: '/(tabs)/scanner',
  });
  list.push({
    id: 'eau',
    label: 'Boire ' + (i.waterGoal / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' L d’eau',
    sub: (i.waterMl / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' L bus',
    progress: i.waterGoal > 0 ? Math.min(1, i.waterMl / i.waterGoal) : 0,
    done: i.waterGoal > 0 && i.waterMl >= i.waterGoal,
  });
  if (i.restDay) {
    list.push({
      id: 'ressenti',
      label: 'Noter ton ressenti',
      sub: 'Énergie, fatigue, courbatures',
      progress: i.checkedIn ? 1 : 0,
      done: i.checkedIn,
    });
    if (i.steps !== null) {
      list.push({ id: 'marche', label: 'Marcher 4 000 pas', sub: i.steps.toLocaleString('fr-FR') + ' pas', progress: Math.min(1, i.steps / 4000), done: i.steps >= 4000 });
    }
  } else {
    list.push({
      id: 'bouger',
      label: 'Bouger aujourd’hui',
      sub: i.trainedToday ? 'Séance enregistrée' : i.pushDone ? 'Défi du jour réussi' : 'Séance ou défi caméra',
      progress: i.trainedToday || i.pushDone ? 1 : 0,
      done: i.trainedToday || i.pushDone,
      route: '/entrainement',
    });
    list.push({
      id: 'nuit',
      label: i.sleepLogged ? 'Noter ton ressenti' : 'Noter ta nuit',
      sub: i.sleepLogged ? 'Énergie, fatigue, courbatures' : 'Pour estimer ta récupération',
      progress: (i.sleepLogged ? 0.5 : 0) + (i.checkedIn ? 0.5 : 0),
      done: i.sleepLogged && i.checkedIn,
    });
  }
  return list;
}

/** Toutes les missions affichées sont faites (une liste vide ne compte pas). */
export const allMissionsDone = (list: Mission[]) => list.length > 0 && list.every((m) => m.done);

export type WeekSummary = {
  activeDays: number;
  sessions: number;
  meals: number;
  avgKcal: number | null;
  avgWaterMl: number | null;
  avgSleepMin: number | null;
};

/** Semaine en cours (lundi → aujourd'hui) : moyennes sur les seuls jours où la donnée existe. */
export function weekSummary(
  now: Date,
  data: {
    mealsByDay: Record<string, { kcal: number }[]>;
    sessionsAt: number[];
    waterByDay: Record<string, number>;
    sleepByDay: Record<string, number>;
    activeDays: string[];
  },
): WeekSummary {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const days: string[] = [];
  for (let d = new Date(start); d <= now; d.setDate(d.getDate() + 1)) days.push(dayKey(d));
  const avg = (vals: number[]) => (vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null);
  const kcalDays = days.map((d) => data.mealsByDay[d] ?? []).filter((l) => l.length);
  return {
    activeDays: days.filter((d) => data.activeDays.includes(d)).length,
    sessions: data.sessionsAt.filter((t) => t >= start.getTime() && t <= now.getTime()).length,
    meals: kcalDays.reduce((a, l) => a + l.length, 0),
    avgKcal: avg(kcalDays.map((l) => l.reduce((a, m) => a + m.kcal, 0))),
    avgWaterMl: avg(days.map((d) => data.waterByDay[d] ?? 0).filter((v) => v > 0)),
    avgSleepMin: avg(days.map((d) => data.sleepByDay[d] ?? 0).filter((v) => v > 0)),
  };
}

export type RoutineRef = { id: string; name: string; items: { exId: string }[] };
export type Pick = { kind: 'routine'; routine: RoutineRef; why: string } | { kind: 'leger'; why: string } | { kind: 'repos'; why: string };

/**
 * Séance recommandée : la routine suivante dans la rotation de la personne (celle qu'elle n'a pas faite depuis le plus
 * longtemps), allégée si la récupération estimée est basse, remplacée par du repos le jour de repos choisi.
 */
export function recommendSession(routines: RoutineRef[], lastDoneAt: Record<string, number>, rec: Recovery | null, restDay: boolean, trainedToday: boolean): Pick {
  if (restDay) return { kind: 'repos', why: 'Tu as choisi un jour de repos.' };
  if (trainedToday) return { kind: 'repos', why: 'Séance déjà faite aujourd’hui. La suite demain.' };
  if (rec && rec.level === 'basse') return { kind: 'leger', why: 'Récupération estimée basse (' + rec.reasons.slice(0, 2).join(', ') + ').' };
  if (!routines.length) return { kind: 'leger', why: 'Aucun programme encore : commence par une séance libre.' };
  const sorted = [...routines].sort((a, b) => (lastDoneAt[a.id] ?? 0) - (lastDoneAt[b.id] ?? 0));
  const r = sorted[0];
  const last = lastDoneAt[r.id];
  return { kind: 'routine', routine: r, why: last ? 'Pas faite depuis le ' + new Date(last).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) + '.' : 'Pas encore faite.' };
}

/** Conseil du jour : tiré de la donnée la plus utile du moment, jamais culpabilisant. */
export function tipOfDay(i: { state: DayState; proteinLeft: number; waterLeft: number; sleepMin: number | null }): string {
  if (i.state === 'repos') return 'Un jour de repos ne fait rien perdre : c’est pendant la récupération que le muscle se reconstruit.';
  if (i.state === 'reprise') return 'Après une pause, une séance plus courte que d’habitude suffit pour reprendre le rythme.';
  if (i.sleepMin !== null && i.sleepMin < 360) return 'Nuit courte : garde de la marge sur les charges aujourd’hui et vise un coucher plus tôt ce soir.';
  if (i.state === 'apres-entrainement' && i.proteinLeft > 20) return 'Il te reste environ ' + Math.round(i.proteinLeft) + ' g de protéines pour atteindre ton objectif du jour.';
  if (i.waterLeft >= 750 && i.state !== 'reveil') return 'Encore ' + (i.waterLeft / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' L pour ton objectif d’eau. Un verre à chaque repas aide.';
  if (i.state === 'fin-de-journee') return 'Prépare ta tenue ou ton repas de demain ce soir : c’est une décision de moins à prendre.';
  return 'La régularité compte plus que l’intensité : trois séances par semaine font déjà une vraie différence.';
}
