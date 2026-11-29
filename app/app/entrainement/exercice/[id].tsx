/**
 * Progression sur un exercice : records (charge max, 1RM estimé, meilleure série, meilleur volume), courbe par séance
 * au choix de l'indicateur, et l'historique série par série.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { EQUIPMENT, MUSCLES, exerciseById } from '@/training/exercises';
import { bestOf, exerciseHistory, fmtDuration, fmtNum, fmtVolume, round1, type ExPoint } from '@/training/stats';
import { LineChart, StackHead, Tile, longDate } from '@/training/ui';
import { Chip, ChipRow, SectionTitle } from '@/ui/kit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { Alternatives, GuideCard } from '@/training/GuideCard';

type Metric = 'e1rm' | 'heaviest' | 'volume' | 'reps' | 'sec';

export default function ExerciceStats() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ex = exerciseById(String(id));
  const sessions = useTraining((s) => s.sessions);
  const hist = useMemo(() => exerciseHistory(sessions, String(id)), [sessions, id]);
  const best = useMemo(() => bestOf(sessions.filter((s) => s.endedAt), String(id)), [sessions, id]);
  const kind = ex?.kind ?? 'charge';
  const loaded = kind === 'charge' || best.heaviest > 0;
  const metrics: [Metric, string][] =
    kind === 'duree' ? [['sec', 'Durée max']]
    : loaded ? [['e1rm', '1RM estimé'], ['heaviest', 'Charge max'], ['volume', 'Volume'], ['reps', 'Reps max']]
    : [['reps', 'Reps max']];
  const [metric, setMetric] = useState<Metric>(metrics[0][0]);
  const m = metrics.some((x) => x[0] === metric) ? metric : metrics[0][0];
  const val = (p: ExPoint) => (m === 'volume' ? p.volume : p[m]);
  const pts = hist.map((p) => ({ at: p.at, v: val(p) })).filter((p) => p.v > 0);
  const unit = m === 'sec' ? ' s' : m === 'reps' ? ' reps' : ' kg';
  const fmtV = (n: number) => (m === 'volume' ? fmtVolume(n).replace(' kg', '') : fmtNum(round1(n)));
  const first = pts[0]?.v ?? 0;
  const last = pts[pts.length - 1]?.v ?? 0;
  const delta = pts.length > 1 && first > 0 ? Math.round(((last - first) / first) * 100) : null;

  if (!ex) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <StackHead title="Exercice introuvable" />
      </View>
    );
  }
  const setText = (s: ExPoint['sets'][number]) =>
    kind === 'duree' ? fmtDuration(s.sec ?? 0) : (s.kg ? (kind === 'poids_corps' ? '+' : '') + fmtNum(s.kg) + ' kg × ' : '') + (s.reps ?? 0) + (s.kg ? '' : ' reps');

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title={ex.name} sub={MUSCLES[ex.muscle] + ' · ' + EQUIPMENT[ex.equipment]} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 40 }}>
        <GuideCard exId={ex.id} startOpen={hist.length === 0} />
        {hist.length === 0 ? (
          <View style={[styles.empty, { borderColor: t.line }]}>
            <Txt size={15} weight="semibold">Pas encore pratiqué</Txt>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>Ajoute-le à une séance : ta courbe de progression et tes records s’afficheront ici dès la première série validée.</Txt>
          </View>
        ) : (
          <>
            <SectionTitle title="Records" hint={hist.length + ' séance' + (hist.length > 1 ? 's' : '')} color={t.dark ? V2.gold : '#9A6500'} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {kind === 'duree' ? (
                <Tile value={fmtDuration(best.sec)} label="Durée max" accent={t.dark ? V2.gold : '#9A6500'} />
              ) : loaded ? (
                <>
                  <Tile value={fmtNum(best.heaviest) + ' kg'} label="Charge max" accent={t.dark ? V2.gold : '#9A6500'} />
                  <Tile value={best.e1rm ? fmtNum(round1(best.e1rm)) + ' kg' : '–'} label="1RM estimé" />
                </>
              ) : (
                <Tile value={String(best.reps)} label="Reps max (série)" accent={t.dark ? V2.gold : '#9A6500'} />
              )}
            </View>
            {loaded && kind !== 'duree' ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Tile value={fmtVolume(best.setVolume)} label="Meilleure série (kg × reps)" />
                <Tile value={fmtVolume(best.sessionVolume)} label="Meilleur volume en séance" />
              </View>
            ) : null}

            <SectionTitle title="Progression" hint={delta !== null ? (delta >= 0 ? '+' : '') + delta + ' % depuis le début' : undefined} color={t.dark ? V2.lime : '#3F5600'} />
            {metrics.length > 1 ? (
              <ChipRow>
                {metrics.map(([k, l]) => <Chip small key={k} label={l} on={m === k} onPress={() => setMetric(k)} />)}
              </ChipRow>
            ) : null}
            <View style={[styles.chart, { backgroundColor: t.surf }, shadow.card]}>
              {pts.length >= 2 ? (
                <LineChart points={pts} width={width - 32 - 24} unit={unit} fmt={fmtV} />
              ) : (
                <Txt size={13} color={t.ink2} style={{ textAlign: 'center', paddingVertical: 20 }}>La courbe apparaît à partir de deux séances sur cet exercice.</Txt>
              )}
              {m === 'e1rm' ? <Txt size={11} color={t.ink2}>1RM estimé : la charge que tu pourrais soulever une fois, calculée depuis tes séries (formule d’Epley, séries de 12 reps maximum).</Txt> : null}
            </View>

            <SectionTitle title="Historique" color={t.dark ? V2.lime : '#3F5600'} />
            {[...hist].reverse().map((p) => (
              <Press key={p.sessionId} haptic="none" pressScale={0.98} onPress={() => router.push({ pathname: '/entrainement/resume/[id]', params: { id: p.sessionId } })} style={[styles.hCard, { backgroundColor: t.surf }, shadow.card]} accessibilityLabel={'Séance du ' + longDate(p.at)}>
                <Txt size={13} weight="bold">{longDate(p.at)}</Txt>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {p.sets.map((s, k) => (
                    <View key={k} style={[styles.setPill, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }]}>
                      <Txt size={12} weight="semibold" num>{setText(s)}</Txt>
                    </View>
                  ))}
                </View>
              </Press>
            ))}
          </>
        )}
        <Alternatives exId={ex.id} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 20, padding: 20, alignItems: 'center', gap: 6 },
  chart: { borderRadius: 20, padding: 12, gap: 8 },
  hCard: { borderRadius: 18, padding: 12, gap: 8 },
  setPill: { borderRadius: 10, paddingHorizontal: 9, paddingVertical: 5 },
});
