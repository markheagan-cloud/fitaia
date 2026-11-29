/**
 * Entraînement : point d'entrée du carnet. Séance en cours, démarrage (vide ou depuis un programme), la semaine en
 * chiffres, mes programmes et l'historique des séances. Tout vient de ce que la personne a réellement noté.
 */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { allRoutinesOf, useTraining, type Routine } from '@/store/useTraining';
import { exerciseName } from '@/training/exercises';
import { fmtMinutes, fmtVolume, recordsIn, sessionMinutes, sessionSets, sessionVolume, weekStreak, weeks, type Session } from '@/training/stats';
import { Btn, StackHead, Tile, longDate, useNow } from '@/training/ui';
import { SectionTitle } from '@/ui/kit';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { useGame } from '@/store/useGame';
import { MonthCalendar } from '@/training/calendar';

function SessionCard({ s, before, onPress }: { s: Session; before: Session[]; onPress: () => void }) {
  const t = useTheme();
  const prs = recordsIn(s, before).length;
  return (
    <Press haptic="none" pressScale={0.98} onPress={onPress} accessibilityLabel={'Séance ' + s.name + ', ' + longDate(s.startedAt)} style={[styles.sCard, { backgroundColor: t.surf }, shadow.card]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt size={15} weight="bold" numberOfLines={1}>{s.name}</Txt>
          <Txt size={12} color={t.ink2}>{longDate(s.startedAt)}</Txt>
        </View>
        {prs ? (
          <View style={styles.prPill}><Txt size={11} weight="bold" color={V2.obsidian}>{'★ ' + prs + ' record' + (prs > 1 ? 's' : '')}</Txt></View>
        ) : null}
      </View>
      <View style={{ flexDirection: 'row', gap: 16 }}>
        <Txt size={12} num color={t.ink2}><Txt size={12} weight="bold" num>{fmtMinutes(sessionMinutes(s))}</Txt> durée</Txt>
        <Txt size={12} num color={t.ink2}><Txt size={12} weight="bold" num>{fmtVolume(sessionVolume(s))}</Txt> volume</Txt>
        <Txt size={12} num color={t.ink2}><Txt size={12} weight="bold" num>{sessionSets(s)}</Txt> séries</Txt>
      </View>
      <View style={{ gap: 2 }}>
        {s.exercises.slice(0, 4).map((x, k) => (
          <Txt key={k} size={13} numberOfLines={1}>{x.sets.length + ' × ' + exerciseName(x.exId)}</Txt>
        ))}
        {s.exercises.length > 4 ? <Txt size={12} color={t.ink2}>{'+ ' + (s.exercises.length - 4) + ' autre' + (s.exercises.length > 5 ? 's' : '')}</Txt> : null}
      </View>
    </Press>
  );
}

function RoutineCard({ r, mine, onStart }: { r: Routine; mine: boolean; onStart: () => void }) {
  const t = useTheme();
  const router = useRouter();
  const [ask, setAsk] = useState(false);
  const sets = r.items.reduce((a, x) => a + x.sets, 0);
  return (
    <View style={[styles.rCard, { backgroundColor: t.surf }, shadow.card]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt size={15} weight="bold" numberOfLines={1}>{r.name}</Txt>
          <Txt size={12} color={t.ink2}>{r.items.length + ' exercices · ' + sets + ' séries' + (mine ? '' : ' · proposé par FITAIA')}</Txt>
        </View>
        <Btn small label="Commencer" onPress={onStart} a11y={'Commencer le programme ' + r.name} />
      </View>
      {r.note ? <Txt size={12} weight="semibold" color={t.dark ? V2.lime : '#3F5600'}>{r.note}</Txt> : null}
      <Txt size={12} color={t.ink2} numberOfLines={2}>{r.items.map((x) => exerciseName(x.exId)).join(' · ')}</Txt>
      <View style={{ flexDirection: 'row', gap: 14 }}>
        <Press haptic="none" onPress={() => router.push({ pathname: '/entrainement/programme', params: { id: r.id } })} hitSlop={14} accessibilityLabel={(mine ? 'Modifier ' : 'Personnaliser ') + r.name}>
          <Txt size={12} weight="semibold" color={t.ink2}>{mine ? 'Modifier' : 'Personnaliser'}</Txt>
        </Press>
        {mine ? (
          <Press haptic="none" onPress={() => { useTraining.getState().duplicateRoutine(r.id); useGame.getState().say('Programme dupliqué', 'ok'); }} accessibilityLabel={'Dupliquer ' + r.name}>
            <Txt size={12} weight="semibold" color={t.ink2}>Dupliquer</Txt>
          </Press>
        ) : null}
      </View>
      {mine ? (
        ask ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Btn small tone="ghost" label="Garder" onPress={() => setAsk(false)} /></View>
            <View style={{ flex: 1 }}><Btn small tone="danger" label="Supprimer" onPress={() => useTraining.getState().deleteRoutine(r.id)} /></View>
          </View>
        ) : (
          <Press haptic="none" onPress={() => setAsk(true)} accessibilityLabel={'Supprimer le programme ' + r.name}><Txt size={12} color={t.ink2}>Supprimer ce programme</Txt></Press>
        )
      ) : null}
    </View>
  );
}

export default function Entrainement() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const active = useTraining((s) => s.active);
  const sessions = useTraining((s) => s.sessions);
  const routines = useTraining((s) => s.routines);
  const now = useNow(30_000);
  const wk = weeks(sessions, 1, now)[0];
  const streak = weekStreak(sessions, now);
  const sorted = [...sessions].sort((a, b) => b.startedAt - a.startedAt);
  const all = allRoutinesOf(routines);
  const startWith = (routineId?: string) => {
    if (active) {
      router.push('/entrainement/seance');
      return;
    }
    useTraining.getState().start(routineId ? { routineId } : {});
    router.push('/entrainement/seance');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Entraînement" sub="Ton carnet de muscu" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 40 }}>
        <View style={[styles.hero, shadow.lg]}>
          {active ? (
            <>
              <Txt size={12} weight="bold" color={V2.lime}>● SÉANCE EN COURS</Txt>
              <Display size={22} color={V2.white} numberOfLines={1}>{active.name}</Display>
              <Txt size={13} color={V2.grey}>{'Depuis ' + fmtMinutes(Math.max(1, Math.round((now - active.startedAt) / 60_000))) + ' · ' + active.exercises.length + ' exercice' + (active.exercises.length > 1 ? 's' : '')}</Txt>
              <Btn label="Reprendre la séance" onPress={() => router.push('/entrainement/seance')} />
            </>
          ) : (
            <>
              <Display size={22} color={V2.white}>Prêt pour la salle ?</Display>
              <Txt size={13} color={V2.grey}>Note tes séries, ton repos se lance tout seul, tes records apparaissent dès qu’ils tombent.</Txt>
              <Btn label="Commencer une séance" onPress={() => startWith()} />
            </>
          )}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile dark value={String(wk.sessions)} label={'Séance' + (wk.sessions > 1 ? 's' : '') + ' cette semaine'} accent={wk.sessions ? V2.lime : undefined} />
            <Tile dark value={fmtVolume(wk.volume)} label="Volume semaine" />
            <Tile dark value={String(streak)} label={'Semaine' + (streak > 1 ? 's' : '') + ' d’affilée'} accent={streak ? V2.gold : undefined} />
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 8 }}>
          <View style={{ flex: 1 }}><Btn tone="ghost" label="Statistiques" onPress={() => router.push('/entrainement/stats')} /></View>
          <View style={{ flex: 1 }}><Btn tone="ghost" label="Exercices" onPress={() => router.push('/entrainement/exercices')} /></View>
        </View>

        <MonthCalendar sessions={sessions} now={now} />

        <SectionTitle title="Programmes" hint={routines.length ? routines.length + ' à toi' : 'Crée le tien ou personnalise un modèle'} color={t.dark ? V2.lime : '#3F5600'} />
        <Btn label="Générer mon programme" onPress={() => router.push('/entrainement/generer')} />
        <Btn tone="ghost" label="+ Créer un programme de zéro" onPress={() => router.push('/entrainement/programme')} />
        {all.map((r) => (
          <RoutineCard key={r.id} r={r} mine={routines.some((x) => x.id === r.id)} onStart={() => startWith(r.id)} />
        ))}

        <SectionTitle title="Historique" hint={sorted.length ? sorted.length + ' séance' + (sorted.length > 1 ? 's' : '') : undefined} color={t.dark ? V2.lime : '#3F5600'} />
        {sorted.length === 0 ? (
          <View style={[styles.empty, { borderColor: t.line }]}>
            <Txt size={14} weight="semibold">Aucune séance pour l’instant</Txt>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>Ta première séance terminée apparaîtra ici, avec sa durée, son volume et tes records.</Txt>
          </View>
        ) : (
          sorted.slice(0, 20).map((s) => (
            <SessionCard key={s.id} s={s} before={sorted.filter((x) => x.startedAt < s.startedAt)} onPress={() => router.push({ pathname: '/entrainement/resume/[id]', params: { id: s.id } })} />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: V2.obsidian, borderRadius: 26, padding: 14, gap: 10 },
  sCard: { borderRadius: 20, padding: 14, gap: 8 },
  rCard: { borderRadius: 20, padding: 14, gap: 8 },
  prPill: { backgroundColor: V2.gold, borderRadius: 999, paddingHorizontal: 9, height: 24, justifyContent: 'center' },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 20, padding: 18, alignItems: 'center', gap: 6 },
});
