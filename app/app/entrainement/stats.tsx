/**
 * Statistiques d'entraînement : totaux, 12 dernières semaines (séances, volume ou durée), calendrier de régularité,
 * répartition par muscle sur 30 jours, exercices les plus pratiqués et derniers records.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { MUSCLES, exerciseName } from '@/training/exercises';
import { DAY, RECORD_LABEL, allRecords, dayKeyOf, fmtMinutes, fmtNum, fmtVolume, muscleSplit, sessionMinutes, sessionVolume, topExercises, trainingDays, weekStart, weekStreak, weeks } from '@/training/stats';
import { Bars, StackHead, Tile, shortDate, useNow } from '@/training/ui';
import { Chip, ChipRow, FillBar, SectionTitle } from '@/ui/kit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

type WMetric = 'sessions' | 'volume' | 'minutes';

export default function Stats() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const sessions = useTraining((s) => s.sessions);
  const [metric, setMetric] = useState<WMetric>('sessions');
  const now = useNow(60_000);
  const done = useMemo(() => sessions.filter((s) => s.endedAt), [sessions]);
  const wks = useMemo(() => weeks(done, 12, now), [done, now]);
  const split = useMemo(() => muscleSplit(done, now - 30 * DAY), [done, now]);
  const top = useMemo(() => topExercises(done, 6), [done]);
  const prs = useMemo(() => allRecords(done), [done]);
  const days = useMemo(() => trainingDays(done), [done]);
  const totalVol = done.reduce((a, s) => a + sessionVolume(s), 0);
  const totalMin = done.reduce((a, s) => a + sessionMinutes(s), 0);
  const streak = weekStreak(done, now);
  const accent = t.dark ? V2.lime : '#3F5600';
  const inner = width - 32 - 24;
  const maxSplit = Math.max(1, ...split.map((x) => x.sets));

  // calendrier : 12 semaines × 7 jours, lundi en haut
  const calStart = new Date(weekStart(now));
  calStart.setDate(calStart.getDate() - 7 * 11);
  const cell = Math.floor((inner - 11 * 4) / 12);
  const today = dayKeyOf(now);

  if (!done.length) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <StackHead title="Statistiques" sub="Ta progression à la salle" />
        <View style={{ padding: 16 }}>
          <View style={[styles.empty, { borderColor: t.line }]}>
            <Txt size={15} weight="semibold">Rien à analyser pour l’instant</Txt>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>Termine ta première séance : volume, régularité, muscles travaillés et records apparaîtront ici.</Txt>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Statistiques" sub={'Depuis le ' + shortDate(Math.min(...done.map((s) => s.startedAt)))} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 40 }}>
        <View style={[styles.hero, shadow.lg]}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile dark value={String(done.length)} label={'Séance' + (done.length > 1 ? 's' : '')} accent={V2.lime} />
            <Tile dark value={fmtMinutes(totalMin)} label="Temps total" />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile dark value={fmtVolume(totalVol)} label="Volume soulevé" />
            <Tile dark value={String(prs.length)} label={'Record' + (prs.length > 1 ? 's' : '') + ' battu' + (prs.length > 1 ? 's' : '')} accent={prs.length ? V2.gold : undefined} />
            <Tile dark value={String(streak)} label="Semaines d’affilée" />
          </View>
        </View>

        <SectionTitle title="12 dernières semaines" color={accent} />
        <ChipRow>
          <Chip small label="Séances" on={metric === 'sessions'} onPress={() => setMetric('sessions')} />
          <Chip small label="Volume" on={metric === 'volume'} onPress={() => setMetric('volume')} />
          <Chip small label="Durée" on={metric === 'minutes'} onPress={() => setMetric('minutes')} />
        </ChipRow>
        <View style={[styles.box, { backgroundColor: t.surf }, shadow.card]}>
          <Bars
            width={inner}
            values={wks.map((w) => w[metric])}
            labels={wks.map((w, i) => (i % 3 === 2 || i === wks.length - 1 ? shortDate(w.start).replace(/\s.*/, '') + '/' + (new Date(w.start).getMonth() + 1) : ''))}
            fmt={(n) => (metric === 'volume' ? fmtVolume(n).replace(' kg', '') : metric === 'minutes' ? fmtMinutes(Math.round(n)) : String(n))}
          />
          <Txt size={11} color={t.ink2}>Chaque barre = une semaine, du lundi au dimanche. En lime : cette semaine.</Txt>
        </View>

        <SectionTitle title="Régularité" hint={days.size + ' jour' + (days.size > 1 ? 's' : '') + ' d’entraînement'} color={accent} />
        <View style={[styles.box, { backgroundColor: t.surf }, shadow.card]}>
          <View style={{ flexDirection: 'row', gap: 4 }}>
            {Array.from({ length: 12 }, (_, w) => (
              <View key={w} style={{ gap: 4 }}>
                {Array.from({ length: 7 }, (_, d) => {
                  const dt = new Date(calStart);
                  dt.setDate(dt.getDate() + w * 7 + d);
                  const k = dayKeyOf(dt.getTime());
                  const on = days.has(k);
                  const future = dt.getTime() > now;
                  return <View key={d} style={{ width: cell, height: Math.min(cell, 18), borderRadius: 4, backgroundColor: on ? V2.lime : future ? 'transparent' : t.track, borderWidth: k === today ? 1.5 : 0, borderColor: t.ink }} />;
                })}
              </View>
            ))}
          </View>
          <Txt size={11} color={t.ink2}>Une case par jour (lundi en haut). Lime : jour où tu t’es entraîné.</Txt>
        </View>

        <SectionTitle title="Muscles travaillés" hint="30 derniers jours, en séries" color={accent} />
        <View style={[styles.box, { backgroundColor: t.surf }, shadow.card]}>
          {split.length ? (
            split.map((x) => (
              <View key={x.muscle} style={{ gap: 4 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                  <Txt size={13} weight="semibold">{MUSCLES[x.muscle]}</Txt>
                  <Txt size={12} num color={t.ink2}>{fmtNum(Math.round(x.sets * 2) / 2)}</Txt>
                </View>
                <FillBar pct={x.sets / maxSplit} height={6} />
              </View>
            ))
          ) : (
            <Txt size={13} color={t.ink2}>Aucune séance ces 30 derniers jours.</Txt>
          )}
          {split.length ? <Txt size={11} color={t.ink2}>Muscle principal : 1 par série. Muscles qui aident (ex. triceps au développé couché) : ½.</Txt> : null}
        </View>

        <SectionTitle title="Tes exercices" color={accent} />
        <View style={[styles.box, { backgroundColor: t.surf, paddingVertical: 4 }, shadow.card]}>
          {top.map((x, i) => (
            <Press key={x.exId} haptic="none" pressScale={0.98} onPress={() => router.push({ pathname: '/entrainement/exercice/[id]', params: { id: x.exId } })} style={[styles.line, i > 0 && { borderTopWidth: 1, borderTopColor: t.line }]} accessibilityLabel={'Progression : ' + exerciseName(x.exId)}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={14} weight="semibold" numberOfLines={1}>{exerciseName(x.exId)}</Txt>
                <Txt size={12} color={t.ink2}>{x.times + ' séance' + (x.times > 1 ? 's' : '') + ' · dernière le ' + shortDate(x.last)}</Txt>
              </View>
              <Txt size={18} color={t.ink2}>›</Txt>
            </Press>
          ))}
        </View>

        <SectionTitle title="Derniers records" color={t.dark ? V2.gold : '#9A6500'} />
        <View style={[styles.box, { backgroundColor: t.surf, paddingVertical: 4 }, shadow.card]}>
          {prs.length ? (
            prs.slice(0, 8).map((p, i) => (
              <View key={p.sessionId + p.exId + p.type} style={[styles.line, i > 0 && { borderTopWidth: 1, borderTopColor: t.line }]}>
                <Txt size={16} color={V2.gold}>★</Txt>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt size={14} weight="semibold" numberOfLines={1}>{exerciseName(p.exId)}</Txt>
                  <Txt size={12} color={t.ink2}>{RECORD_LABEL[p.type] + ' · ' + shortDate(p.at)}</Txt>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Txt size={14} weight="bold" num>{fmtNum(p.value) + (p.type === 'sec' ? ' s' : p.type === 'reps' ? ' reps' : ' kg')}</Txt>
                  <Txt size={11} num color={t.ink2}>{'avant ' + fmtNum(p.previous)}</Txt>
                </View>
              </View>
            ))
          ) : (
            <Txt size={13} color={t.ink2} style={{ paddingVertical: 10 }}>Tes records apparaîtront dès que tu feras mieux qu’une séance précédente sur un exercice.</Txt>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: V2.obsidian, borderRadius: 26, padding: 10, gap: 8 },
  box: { borderRadius: 20, padding: 12, gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 20, padding: 20, alignItems: 'center', gap: 6 },
});
