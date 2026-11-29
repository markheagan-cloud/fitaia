/**
 * Modules de l'accueil « Aujourd'hui » (FITAIA 2.0) : moment de la journée, missions, séance du jour, hydratation,
 * sommeil et récupération, semaine, réorganisation. Tout est lu dans les vraies données (journal, carnet, eau, nuit,
 * ressenti) ; une donnée absente est dite « Indisponible » ou remplacée par l'action qui la remplit.
 */
import React, { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, AMBER, RED } from '@/theme/tokens';
import { Card } from '@/components/Screen';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { CheckIcon } from '@/components/Icons';
import { FillBar, ProgressRing } from '@/ui/kit';
import { FitBottomSheet, FitButton, FitField, FitScale, FitSegmentedControl, FitSource } from '@/ui/fit';
import { buzz } from '@/services/haptics';
import { PROGRESSION_RULES } from '@/progression/progressionRules';
import { REWARD_DEFINITIONS } from '@/economy/rewardCatalog';
import { dayKey } from '@/store/economy';
import { useGame } from '@/store/useGame';
import { useTraining, allRoutinesOf } from '@/store/useTraining';
import { useDaily, waterTotal } from '@/store/useDaily';
import { useNutrition } from '@/store/useNutrition';
import { goalsOf } from '@/nutrition/journal';
import { currentWeight } from '@/store/profile';
import { MUSCLES, type Muscle } from '@/training/exercises';
import { counts, type Session } from '@/training/stats';
import { exerciseById } from '@/training/exercises';
import {
  DEFAULT_ORDER, MODULE_LABEL, allMissionsDone, STATE_COPY, dayState, fmtSleep, missions, recommendSession, recovery, sleepMinutes, tipOfDay, waterGoalFor, weekSummary,
  type DayState, type HomeModule,
} from '@/coach/today';

const DAY = 86_400_000;

function trainedOn(sessions: Session[], key: string) {
  return sessions.some((s) => s.endedAt && dayKey(new Date(s.startedAt)) === key);
}

/** Séries de travail validées sur les 2 jours précédents et aujourd'hui (charge récente indicative). */
function recentWorkSets(sessions: Session[], now: number) {
  return sessions
    .filter((s) => s.endedAt && s.startedAt >= now - 2 * DAY)
    .reduce((a, s) => a + s.exercises.reduce((b, e) => b + e.sets.filter((x) => counts(x, exerciseById(e.exId)?.kind ?? 'charge')).length, 0), 0);
}

/** Toutes les données de l'accueil, calculées une fois par rendu (sélecteurs bruts + useMemo : pas de boucle zustand). */
export function useToday() {
  const now = new Date();
  const key = dayKey(now);
  const meals = useGame((s) => s.meals);
  const history = useGame((s) => s.history);
  const pushDone = useGame((s) => s.pushDone);
  const profile = useGame((s) => s.profile);
  const weights = useGame((s) => s.weights);
  const cal = { p: useGame((s) => s.p) };
  const proteinGoal = goalsOf(0, useNutrition((s) => s.goals)).p;
  const sessions = useTraining((s) => s.sessions);
  const routinesMine = useTraining((s) => s.routines);
  const water = useDaily((s) => s.water);
  const waterGoalCustom = useDaily((s) => s.waterGoal);
  const sleep = useDaily((s) => s.sleep);
  const checkins = useDaily((s) => s.checkins);
  const restDays = useDaily((s) => s.restDays);
  const minute = Math.floor(now.getTime() / 60000);

  const d = useMemo(() => {
    const today = meals[key] ?? [];
    const activeSet = new Set<string>();
    for (const [d, list] of Object.entries(meals)) if (list.length) activeSet.add(d);
    for (const [d, h] of Object.entries(history)) if (h.challenges > 0 || h.meals > 0) activeSet.add(d);
    for (const s of sessions) if (s.endedAt) activeSet.add(dayKey(new Date(s.startedAt)));
    for (const [d, list] of Object.entries(water)) if (list.length) activeSet.add(d);
    const activeDays = [...activeSet];
    const trainedToday = trainedOn(sessions, key);
    const restDay = restDays.includes(key);
    const lastMealAt = today.length ? Math.max(...today.map((m) => m.at)) : null;
    const state: DayState = dayState({ now, activeDays, mealsToday: today.length, lastMealAt, trainedToday, pushDone, restDay });
    const kg = currentWeight(profile, weights);
    const waterGoal = waterGoalFor(kg, waterGoalCustom);
    const waterMl = waterTotal(water[key]);
    const night = sleep[key] ?? null;
    const check = checkins[key] ?? null;
    const rec = recovery({ sleepMin: night?.minutes ?? null, energy: check?.energy ?? null, fatigue: check?.fatigue ?? null, soreCount: check?.sore.length ?? 0, recentSets: recentWorkSets(sessions, now.getTime()) });
    const lastDone: Record<string, number> = {};
    for (const s of sessions) if (s.endedAt && s.routineId) lastDone[s.routineId] = Math.max(lastDone[s.routineId] ?? 0, s.startedAt);
    // Rotation : les programmes de la personne s'ils existent, sinon ceux de départ qu'elle a déjà utilisés, sinon tous.
    const all = allRoutinesOf(routinesMine);
    const used = all.filter((r) => lastDone[r.id]);
    const pool = routinesMine.length ? all.filter((r) => routinesMine.some((m) => m.id === r.id)) : used.length ? used : all;
    const pick = recommendSession(pool, lastDone, rec, restDay, trainedToday);
    const mission = missions({ mealsToday: today.length, waterMl, waterGoal, pushDone, trainedToday, checkedIn: !!check, sleepLogged: !!night, steps: null, restDay });
    const week = weekSummary(now, {
      mealsByDay: meals,
      sessionsAt: sessions.filter((s) => s.endedAt).map((s) => s.startedAt),
      waterByDay: Object.fromEntries(Object.entries(water).map(([d, l]) => [d, waterTotal(l)])),
      sleepByDay: Object.fromEntries(Object.entries(sleep).map(([d, s]) => [d, s.minutes])),
      activeDays,
    });
    const tip = tipOfDay({ state, proteinLeft: Math.max(0, proteinGoal - cal.p), waterLeft: Math.max(0, waterGoal - waterMl), sleepMin: night?.minutes ?? null });
    return { key, state, restDay, trainedToday, waterGoal, waterMl, night, check, rec, pick, mission, week, tip };
    // minute : l'état « moment de la journée » se recalcule au fil de l'heure
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, minute, meals, history, pushDone, profile, weights, sessions, routinesMine, water, waterGoalCustom, sleep, checkins, restDays, cal.p, proteinGoal]);

  // Toutes les missions faites : objectif du jour (+20 PF, +10 Fitcoins), demandé une seule fois par jour. Le moteur
  // refuse de toute façon un second objectif le même jour ; le jour mémorisé évite seulement de rejouer le message.
  const rewardedDay = useDaily((s) => s.missionsRewardDay);
  const allDone = allMissionsDone(d.mission);
  useEffect(() => {
    if (!allDone || rewardedDay === d.key) return;
    useDaily.getState().markMissionsRewarded(d.key);
    buzz('success');
    useGame.getState().completeMissions();
  }, [allDone, rewardedDay, d.key]);
  return d;
}

type Today = ReturnType<typeof useToday>;

/** En-tête dynamique : moment de la journée, conseil, bascule jour de repos. */
export function DayCard({ d }: { d: Today }) {
  const t = useTheme();
  const toggleRest = useDaily((s) => s.toggleRestDay);
  const copy = STATE_COPY[d.state];
  return (
    <Card radius={26} style={{ padding: 16, gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: d.state === 'repos' ? V2.violet : V2.lime }} />
        <Txt size={16} weight="bold" style={{ flex: 1 }}>{copy.title}</Txt>
        <Press
          haptic="light"
          accessibilityRole="switch"
          accessibilityState={{ checked: d.restDay }}
          accessibilityLabel="Jour de repos"
          onPress={() => toggleRest(d.key)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingVertical: 6, paddingHorizontal: 10, backgroundColor: d.restDay ? V2.violet : t.track }}
        >
          <Txt size={12} weight="bold" color={d.restDay ? V2.obsidian : t.ink2}>{d.restDay ? 'Repos activé' : 'Jour de repos'}</Txt>
        </Press>
      </View>
      <Txt size={13} lineHeight={18} color={t.ink2}>{copy.line}</Txt>
      <View style={{ borderRadius: 16, padding: 12, backgroundColor: t.bg, gap: 4 }}>
        <Txt size={11} weight="semibold" color={t.ink2}>Conseil du jour</Txt>
        <Txt size={13} lineHeight={18}>{d.tip}</Txt>
      </View>
    </Card>
  );
}

const MISSIONS_PF = PROGRESSION_RULES.daily_goal_completed.points;
const MISSIONS_COINS = REWARD_DEFINITIONS.find((r) => r.id === 'daily_goal')?.amount ?? 0;

/** Missions du jour : progression réelle, aucune récompense pour avoir mangé moins. */
export function MissionsCard({ d }: { d: Today }) {
  const t = useTheme();
  const router = useRouter();
  const done = d.mission.filter((m) => m.done).length;
  return (
    <Card radius={26} style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt size={15} weight="bold">Missions du jour</Txt>
        <Txt size={13} weight="bold" num color={done === d.mission.length ? V2.lime : t.ink2}>{done + '/' + d.mission.length}</Txt>
      </View>
      {d.mission.map((m) => (
        <Press key={m.id} haptic="light" pressScale={0.98} disabled={!m.route} onPress={() => m.route && router.navigate(m.route as never)} accessibilityLabel={m.label + ', ' + m.sub + (m.done ? ', faite' : '')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 26, height: 26, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: m.done ? V2.lime : t.track }}>
            {m.done ? <CheckIcon size={12} color={V2.obsidian} /> : null}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <Txt size={13} weight="semibold" numberOfLines={1} style={{ flexShrink: 0, maxWidth: '62%' }}>{m.label}</Txt>
              <Txt size={12} num color={t.ink2} numberOfLines={1} style={{ flexShrink: 1, textAlign: 'right' }}>{m.sub}</Txt>
            </View>
            <FillBar pct={m.progress} color={m.done ? V2.lime : V2.violet} track={t.track} height={4} />
          </View>
        </Press>
      ))}
      <Txt size={11} lineHeight={15} color={done === d.mission.length ? V2.lime : t.ink2}>{done === d.mission.length ? 'Toutes faites : +' + MISSIONS_PF + ' PF et +' + MISSIONS_COINS + ' Fitcoins pour aujourd’hui.' : 'Toutes faites : +' + MISSIONS_PF + ' PF et +' + MISSIONS_COINS + ' Fitcoins, une fois par jour. Elles suivent ce que tu enregistres vraiment.'}</Txt>
    </Card>
  );
}

/** Séance recommandée aujourd'hui, avec la raison du choix. */
export function SessionCard({ d }: { d: Today }) {
  const t = useTheme();
  const router = useRouter();
  const active = useTraining((s) => s.active);
  const go = (routineId?: string) => {
    if (!active) useTraining.getState().start(routineId ? { routineId } : {});
    router.push('/entrainement/seance');
  };
  const p = d.pick;
  return (
    <Card radius={26} style={{ padding: 16, gap: 10 }}>
      <Txt size={12} weight="semibold" color={t.ink2}>Séance du jour</Txt>
      {active ? (
        <>
          <Txt size={17} weight="bold">{active.name}</Txt>
          <Txt size={13} color={t.ink2}>Séance commencée et sauvegardée. Tu peux la reprendre là où tu l’as laissée.</Txt>
          <FitButton label="Reprendre la séance" onPress={() => router.push('/entrainement/seance')} />
        </>
      ) : p.kind === 'routine' ? (
        <>
          <Txt size={17} weight="bold">{p.routine.name}</Txt>
          <Txt size={13} color={t.ink2} numberOfLines={2}>
            {p.routine.items.slice(0, 4).map((i) => exerciseById(i.exId)?.name ?? '').filter(Boolean).join(' · ')}
          </Txt>
          <Txt size={12} color={t.ink2}>{'Pourquoi : ' + p.why}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <FitButton label="Commencer" onPress={() => go(p.routine.id)} style={{ flex: 1 }} />
            <FitButton kind="secondary" label="Autre séance" onPress={() => router.push('/entrainement')} />
          </View>
        </>
      ) : p.kind === 'leger' ? (
        <>
          <Txt size={17} weight="bold">Séance libre ou légère</Txt>
          <Txt size={12} color={t.ink2}>{'Pourquoi : ' + p.why}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <FitButton label="Séance libre" onPress={() => go()} style={{ flex: 1 }} />
            <FitButton kind="secondary" label="Défis caméra" onPress={() => router.navigate('/(tabs)/defis')} />
          </View>
        </>
      ) : (
        <>
          <Txt size={17} weight="bold">Récupération</Txt>
          <Txt size={13} color={t.ink2}>{p.why} Marche tranquille, mobilité et une bonne nuit font partie du programme.</Txt>
          <FitButton kind="secondary" label="Voir mon carnet" onPress={() => router.push('/entrainement')} />
        </>
      )}
    </Card>
  );
}

const SIPS = [150, 250, 500];

/** Hydratation : ajout rapide, annulation, objectif ajustable. */
export function WaterCard({ d }: { d: Today }) {
  const t = useTheme();
  const addWater = useDaily((s) => s.addWater);
  const undoWater = useDaily((s) => s.undoWater);
  const custom = useDaily((s) => s.waterGoal);
  const setGoal = useDaily((s) => s.setWaterGoal);
  const [edit, setEdit] = useState(false);
  const [goalTxt, setGoalTxt] = useState('');
  const pct = d.waterGoal ? d.waterMl / d.waterGoal : 0;
  const L = (ml: number) => (ml / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' L';
  return (
    <Card radius={26} style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <ProgressRing pct={Math.min(1, pct)} size={66} stroke={7} color="#3DDCCB">
          <Txt size={13} weight="bold" num>{Math.round(Math.min(pct, 9.99) * 100) + '%'}</Txt>
        </ProgressRing>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={12} weight="semibold" color={t.ink2}>Hydratation</Txt>
          <Display size={24} num>{L(d.waterMl)}</Display>
          <Press haptic="light" hitSlop={14} onPress={() => { setGoalTxt(String(d.waterGoal)); setEdit(true); }} accessibilityLabel="Modifier l’objectif d’eau">
            <Txt size={12} color={t.ink2}>{'Objectif ' + L(d.waterGoal) + (custom ? ' (choisi)' : ' (30 ml par kg)') + ' · modifier'}</Txt>
          </Press>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {SIPS.map((ml) => (
          <Press key={ml} haptic="medium" accessibilityLabel={'Ajouter ' + ml + ' millilitres'} onPress={() => { addWater(ml, d.key); buzz('success'); }} style={{ flex: 1, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: t.strong }}>
            <Txt size={14} weight="bold" color={t.strongInk}>{'+' + ml + ' ml'}</Txt>
          </Press>
        ))}
        <Press haptic="light" disabled={!d.waterMl} accessibilityLabel="Annuler le dernier ajout d’eau" onPress={() => undoWater(d.key)} style={{ width: 52, height: 44, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: t.track, opacity: d.waterMl ? 1 : 0.5 }}>
          <Txt size={12} weight="bold" color={t.ink2}>Annuler</Txt>
        </Press>
      </View>
      <FitBottomSheet visible={edit} onClose={() => setEdit(false)} title="Objectif d’eau" sub="Repère courant : environ 30 ml par kg de poids, plus si tu transpires beaucoup.">
        <FitField label="Objectif par jour" value={goalTxt} onChange={setGoalTxt} unit="ml" />
        <FitButton label="Enregistrer" disabled={!(Number(goalTxt) >= 500)} onPress={() => { setGoal(Number(goalTxt)); setEdit(false); }} />
        <FitButton kind="ghost" label="Revenir au calcul automatique" onPress={() => { setGoal(null); setEdit(false); }} />
      </FitBottomSheet>
    </Card>
  );
}

const SORE: Muscle[] = ['pectoraux', 'dos', 'epaules', 'biceps', 'triceps', 'quadriceps', 'ischios', 'fessiers', 'mollets', 'abdos'];

/** Sommeil (saisie ou Santé) et ressenti du jour → récupération estimée. */
export function RecoveryCard({ d }: { d: Today }) {
  const t = useTheme();
  const setSleep = useDaily((s) => s.setSleep);
  const setCheckIn = useDaily((s) => s.setCheckIn);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [checkOpen, setCheckOpen] = useState(false);
  const [mode, setMode] = useState<'heures' | 'duree'>('heures');
  const [bed, setBed] = useState('23:00');
  const [wake, setWake] = useState('07:00');
  const [dur, setDur] = useState('');
  const [energy, setEnergy] = useState<number | null>(null);
  const [fatigue, setFatigue] = useState<number | null>(null);
  const [sore, setSore] = useState<string[]>([]);
  const fromTimes = sleepMinutes(bed, wake);
  const fromDur = (() => {
    const n = Number(dur.replace(',', '.'));
    return n > 0 && n <= 16 ? Math.round(n * 60) : null;
  })();
  const minutes = mode === 'heures' ? fromTimes : fromDur;
  const color = !d.rec ? t.ink2 : d.rec.level === 'bonne' ? V2.lime : d.rec.level === 'moyenne' ? AMBER : RED;

  return (
    <Card radius={26} style={{ padding: 16, gap: 12 }}>
      <Txt size={12} weight="semibold" color={t.ink2}>Sommeil et récupération</Txt>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Press haptic="light" onPress={() => setSleepOpen(true)} accessibilityLabel={d.night ? 'Nuit : ' + fmtSleep(d.night.minutes) + ', modifier' : 'Noter ma nuit'} style={{ flex: 1, borderRadius: 18, padding: 12, backgroundColor: t.bg, gap: 4 }}>
          <Txt size={11} color={t.ink2}>Nuit dernière</Txt>
          <Txt size={18} weight="bold" num>{d.night ? fmtSleep(d.night.minutes) : 'Indisponible'}</Txt>
          {d.night ? <FitSource text={d.night.source === 'sante' ? 'Santé' : 'Saisie manuelle'} /> : <Txt size={11} weight="bold" color={V2.violet}>Noter ma nuit</Txt>}
        </Press>
        <Press haptic="light" onPress={() => { setEnergy(d.check?.energy ?? null); setFatigue(d.check?.fatigue ?? null); setSore(d.check?.sore ?? []); setCheckOpen(true); }} accessibilityLabel={d.check ? 'Ressenti noté, modifier' : 'Noter mon ressenti'} style={{ flex: 1, borderRadius: 18, padding: 12, backgroundColor: t.bg, gap: 4 }}>
          <Txt size={11} color={t.ink2}>Ressenti</Txt>
          <Txt size={18} weight="bold" num>{d.check ? 'Énergie ' + d.check.energy + '/5' : 'Indisponible'}</Txt>
          {d.check ? <Txt size={11} color={t.ink2}>{'Fatigue ' + d.check.fatigue + '/5' + (d.check.sore.length ? ' · ' + d.check.sore.length + ' courbature' + (d.check.sore.length > 1 ? 's' : '') : '')}</Txt> : <Txt size={11} weight="bold" color={V2.violet}>Noter mon ressenti</Txt>}
        </Press>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color }} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={14} weight="bold">{d.rec ? 'Récupération estimée : ' + d.rec.level : 'Récupération : indisponible'}</Txt>
          <Txt size={12} lineHeight={17} color={t.ink2}>{d.rec ? d.rec.advice + ' D’après : ' + d.rec.reasons.join(', ') + '.' : 'Note ta nuit ou ton ressenti pour obtenir une estimation.'}</Txt>
        </View>
      </View>
      <Txt size={10} color={t.ink2}>Estimation à partir de ce que tu as noté, pas un avis médical.</Txt>

      <FitBottomSheet visible={sleepOpen} onClose={() => setSleepOpen(false)} title="Ta nuit" sub="Saisie manuelle. Avec la montre connectée, la durée vient de Santé.">
        <FitSegmentedControl label="Mode de saisie" value={mode} onChange={setMode} options={[{ value: 'heures', label: 'Heures' }, { value: 'duree', label: 'Durée' }]} />
        {mode === 'heures' ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <FitField label="Coucher" value={bed} onChange={setBed} keyboard="numbers-and-punctuation" maxLength={5} placeholder="23:00" />
            <FitField label="Réveil" value={wake} onChange={setWake} keyboard="numbers-and-punctuation" maxLength={5} placeholder="07:00" />
          </View>
        ) : (
          <FitField label="Durée de sommeil" value={dur} onChange={setDur} unit="h" placeholder="7,5" />
        )}
        <Txt size={13} color={minutes ? t.ink : t.ink2}>{minutes ? 'Nuit de ' + fmtSleep(minutes) : 'Saisie incomplète'}</Txt>
        <FitButton
          label="Enregistrer"
          disabled={!minutes}
          onPress={() => {
            if (!minutes) return;
            setSleep(mode === 'heures' ? { minutes, bed, wake, source: 'manuel' } : { minutes, source: 'manuel' }, d.key);
            buzz('success');
            setSleepOpen(false);
          }}
        />
      </FitBottomSheet>

      <FitBottomSheet visible={checkOpen} onClose={() => setCheckOpen(false)} title="Ton ressenti" sub="Trois questions, dix secondes.">
        <FitScale label="Énergie" value={energy} onChange={setEnergy} low="Vidé" high="En pleine forme" />
        <FitScale label="Fatigue" value={fatigue} onChange={setFatigue} low="Reposé" high="Épuisé" />
        <Txt size={13} weight="semibold">Courbatures (facultatif)</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {SORE.map((m) => {
            const on = sore.includes(m);
            return (
              <Press key={m} haptic="light" accessibilityState={{ selected: on }} accessibilityLabel={MUSCLES[m]} onPress={() => setSore(on ? sore.filter((x) => x !== m) : [...sore, m])} style={{ borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, backgroundColor: on ? V2.violet : t.surf, borderWidth: 1, borderColor: on ? V2.violet : t.line }}>
                <Txt size={12} weight="semibold" color={on ? V2.obsidian : t.ink}>{MUSCLES[m]}</Txt>
              </Press>
            );
          })}
        </View>
        <FitButton
          label="Enregistrer"
          disabled={energy === null || fatigue === null}
          onPress={() => {
            if (energy === null || fatigue === null) return;
            setCheckIn({ energy, fatigue, sore }, d.key);
            buzz('success');
            setCheckOpen(false);
          }}
        />
      </FitBottomSheet>
    </Card>
  );
}

/** Semaine en cours : seulement des moyennes sur les jours renseignés. */
export function WeekCard({ d }: { d: Today }) {
  const t = useTheme();
  const router = useRouter();
  const w = d.week;
  const cells: [string, string][] = [
    ['Jours actifs', String(w.activeDays)],
    ['Séances', String(w.sessions)],
    ['Repas notés', String(w.meals)],
    ['kcal / jour', w.avgKcal === null ? 'Indisp.' : w.avgKcal.toLocaleString('fr-FR')],
    ['Eau / jour', w.avgWaterMl === null ? 'Indisp.' : (w.avgWaterMl / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' L'],
    ['Sommeil', w.avgSleepMin === null ? 'Indisp.' : fmtSleep(w.avgSleepMin)],
  ];
  return (
    <Card radius={26} style={{ padding: 16, gap: 12 }}>
      <Txt size={12} weight="semibold" color={t.ink2}>Ta semaine (depuis lundi)</Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 }}>
        {cells.map(([k, v]) => (
          <View key={k} style={{ width: '33.33%', gap: 2 }} accessible accessibilityLabel={k + ' : ' + v}>
            <Txt size={17} weight="bold" num numberOfLines={1} adjustsFontSizeToFit>{v}</Txt>
            <Txt size={11} color={t.ink2}>{k}</Txt>
          </View>
        ))}
      </View>
      <FitButton small kind="secondary" label="Voir mes progrès" accessibilityLabel="Voir mes progrès : Parcours, régularité, poids, séances" onPress={() => router.push('/progres')} />
    </Card>
  );
}

/** Réorganiser l'accueil : monter, descendre, masquer chaque module. */
export function LayoutSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const order = useDaily((s) => s.order);
  const hidden = useDaily((s) => s.hidden);
  const setLayout = useDaily((s) => s.setLayout);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setLayout(next, hidden);
  };
  const toggle = (m: HomeModule) => setLayout(order, hidden.includes(m) ? hidden.filter((x) => x !== m) : [...hidden, m]);
  return (
    <FitBottomSheet visible={visible} onClose={onClose} title="Organiser l’accueil" sub="Monte, descends ou masque chaque bloc.">
      {order.map((m, i) => {
        const off = hidden.includes(m);
        return (
          <View key={m} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 18, padding: 10, backgroundColor: t.surf }}>
            <Txt size={14} weight="semibold" color={off ? t.ink2 : t.ink} style={{ flex: 1 }}>{MODULE_LABEL[m]}</Txt>
            <Press haptic="light" disabled={i === 0} accessibilityLabel={'Monter ' + MODULE_LABEL[m]} onPress={() => move(i, -1)} style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.track, opacity: i === 0 ? 0.4 : 1 }}>
              <Txt size={15} weight="bold">↑</Txt>
            </Press>
            <Press haptic="light" disabled={i === order.length - 1} accessibilityLabel={'Descendre ' + MODULE_LABEL[m]} onPress={() => move(i, 1)} style={{ width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: t.track, opacity: i === order.length - 1 ? 0.4 : 1 }}>
              <Txt size={15} weight="bold">↓</Txt>
            </Press>
            <Press haptic="light" accessibilityRole="switch" accessibilityState={{ checked: !off }} accessibilityLabel={(off ? 'Afficher ' : 'Masquer ') + MODULE_LABEL[m]} onPress={() => toggle(m)} style={{ height: 36, paddingHorizontal: 12, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: off ? t.track : V2.lime }}>
              <Txt size={12} weight="bold" color={off ? t.ink2 : V2.obsidian}>{off ? 'Masqué' : 'Affiché'}</Txt>
            </Press>
          </View>
        );
      })}
      <FitButton kind="ghost" label="Ordre par défaut" onPress={() => setLayout(DEFAULT_ORDER, [])} />
    </FitBottomSheet>
  );
}
