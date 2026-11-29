/**
 * Bilan de la semaine (FITAIA 2.0, modules 10 et 15) : jours actifs, séances, repas, défis comparés à la semaine
 * d'avant (à date égale), nutrition, poids, sommeil et eau, un point fort et au plus deux pistes. Données réelles seulement.
 */
import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2 } from '@/theme/tokens';
import { dayKey } from '@/store/economy';
import { useGame } from '@/store/useGame';
import { useTraining } from '@/store/useTraining';
import { useDaily, waterTotal } from '@/store/useDaily';
import { useNutrition } from '@/store/useNutrition';
import { activeDays } from '@/progress/lab';
import { mondayOf, reportText, reportWeightLine, weeklyReport, type WeekNumbers } from '@/progress/report';
import { goalsOf, shiftKey } from '@/nutrition/journal';
import { fmtSleep } from '@/coach/today';
import { StackHead } from '@/training/ui';
import { FitButton, FitCard } from '@/ui/fit';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';

function Stat({ label, cur, prev, unit }: { label: string; cur: number; prev: number; unit?: string }) {
  const t = useTheme();
  const d = cur - prev;
  return (
    <View style={[styles.stat, { backgroundColor: t.bg }]} accessible accessibilityLabel={label + ' : ' + cur + (unit ?? '') + ', semaine d’avant ' + prev}>
      <Txt size={11} color={t.ink2}>{label}</Txt>
      <Txt size={22} weight="bold" num>{cur + (unit ?? '')}</Txt>
      <Txt size={11} num color={d > 0 ? (t.dark ? V2.lime : '#3F5600') : t.ink2}>{d === 0 ? '= semaine d’avant' : (d > 0 ? '+' : '−') + Math.abs(d) + ' vs ' + prev}</Txt>
    </View>
  );
}

export default function Bilan() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const today = dayKey();
  const thisMonday = mondayOf(today);
  // en début de semaine, la semaine terminée est plus parlante que 1 ou 2 jours
  const [start, setStart] = useState(() => (shiftKey(today, -3) < thisMonday ? shiftKey(thisMonday, -7) : thisMonday));
  const meals = useGame((s) => s.meals);
  const history = useGame((s) => s.history);
  const weights = useGame((s) => s.weights);
  const kcalGoal = useGame((s) => s.goal);
  const sessions = useTraining((s) => s.sessions);
  const water = useDaily((s) => s.water);
  const sleep = useDaily((s) => s.sleep);
  const custom = useNutrition((s) => s.goals);

  const report = useMemo(() => {
    const active = activeDays({ meals, sessions, history });
    const sleepMin = Object.fromEntries(Object.entries(sleep).map(([k, v]) => [k, v.minutes]));
    const waterMl = Object.fromEntries(Object.entries(water).map(([k, v]) => [k, waterTotal(v)]));
    return weeklyReport({ active, meals, sessions, weights, sleepMin, waterMl, goals: goalsOf(kcalGoal, custom) }, start, today);
  }, [meals, history, sessions, weights, sleep, water, kcalGoal, custom, start, today]);

  const items: [string, keyof WeekNumbers, string?][] = [['Jours actifs', 'activeDays'], ['Séances', 'sessions'], ['Repas notés', 'meals'], ['Défis réussis', 'challenges']];
  const canNext = start < thisMonday;
  const canPrev = start > shiftKey(thisMonday, -7 * 12);
  const share = () => {
    const message = reportText(report);
    if (Platform.OS === 'web') {
      navigator.clipboard?.writeText(message).then(() => useGame.getState().say('Bilan copié', 'ok')).catch(() => {});
      return;
    }
    Share.share({ title: 'Mon bilan FITAIA', message }).catch(() => {});
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Bilan de la semaine" sub={report.label} right={<FitButton small kind="secondary" label="Partager" accessibilityLabel="Partager mon bilan" onPress={share} />} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.nav}>
          <Press haptic="light" disabled={!canPrev} onPress={() => setStart(shiftKey(start, -7))} accessibilityLabel="Semaine précédente" style={[styles.arrow, { backgroundColor: t.surf, opacity: canPrev ? 1 : 0.3 }]}><Txt size={18} weight="bold">‹</Txt></Press>
          <Txt size={14} weight="semibold" style={{ flex: 1, textAlign: 'center' }}>{report.label}</Txt>
          <Press haptic="light" disabled={!canNext} onPress={() => setStart(shiftKey(start, 7))} accessibilityLabel="Semaine suivante" style={[styles.arrow, { backgroundColor: t.surf, opacity: canNext ? 1 : 0.3 }]}><Txt size={18} weight="bold">›</Txt></Press>
        </View>

        <View style={[styles.hero, { backgroundColor: V2.graphite }]}>
          <Txt size={12} weight="bold" color={V2.lime}>POINT FORT</Txt>
          <Display size={22} lineHeight={27} color={V2.white}>{report.best ?? 'Rien d’enregistré cette semaine.'}</Display>
          {!report.complete ? <Txt size={12} color="#B9BDC6">{'Semaine en cours : comparée aux ' + report.days + ' premiers jours de la semaine d’avant.'}</Txt> : null}
        </View>

        <FitCard style={{ gap: 10 }}>
          <Txt size={16} weight="bold">Ce que tu as fait</Txt>
          <View style={styles.grid}>
            {items.map(([label, key]) => <Stat key={key} label={label} cur={report.cur[key]} prev={report.prev[key]} />)}
          </View>
          {report.cur.minutes ? <Txt size={12} color={t.ink2}>{report.cur.minutes + ' min d’entraînement en salle'}</Txt> : null}
        </FitCard>

        <FitCard style={{ gap: 8 }}>
          <Txt size={16} weight="bold">Nutrition</Txt>
          {report.nutrition.days ? (
            <>
              <Txt size={14}>{report.nutrition.kcal + ' kcal et ' + report.nutrition.p + ' g de protéines par jour en moyenne'}</Txt>
              <Txt size={12} color={t.ink2}>{'Sur ' + report.nutrition.days + ' jour' + (report.nutrition.days > 1 ? 's' : '') + ' notés · ' + report.nutrition.kcalPct + ' % de ton repère calories, ' + report.nutrition.pPct + ' % de ton repère protéines'}</Txt>
            </>
          ) : <Txt size={13} color={t.ink2}>Aucun repas noté cette semaine.</Txt>}
        </FitCard>

        <FitCard style={{ gap: 8 }}>
          <Txt size={16} weight="bold">Corps et récupération</Txt>
          <Txt size={14}>{reportWeightLine(report)}</Txt>
          <Txt size={13} color={t.ink2}>{(report.sleep != null ? 'Sommeil moyen ' + fmtSleep(report.sleep) : 'Sommeil : pas assez de nuits notées') + ' · ' + (report.water != null ? 'eau ' + (report.water / 1000).toFixed(1).replace('.', ',') + ' L par jour' : 'eau : pas assez de jours notés')}</Txt>
        </FitCard>

        {report.tips.length ? (
          <FitCard style={{ gap: 8 }}>
            <Txt size={16} weight="bold">Pour la semaine prochaine</Txt>
            {report.tips.map((tip) => (
              <View key={tip} style={{ flexDirection: 'row', gap: 8 }}>
                <Txt size={14} weight="bold" color={t.dark ? V2.lime : '#3F5600'}>›</Txt>
                <Txt size={14} lineHeight={20} style={{ flex: 1 }}>{tip}</Txt>
              </View>
            ))}
          </FitCard>
        ) : null}
        <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Calculé sur ton téléphone à partir de ce que tu as noté. Repères généraux, pas un avis médical. Le bilan partagé ne montre jamais ton poids.</Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  nav: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  arrow: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: 24, padding: 18, gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stat: { flexBasis: '47%', flexGrow: 1, borderRadius: 16, padding: 12, gap: 2 },
});
