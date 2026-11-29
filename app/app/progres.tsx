/**
 * Mes progrès (module 10) : Parcours FITAIA (Points FITAIA, étape, prochains paliers), régularité sur 12 semaines,
 * ce mois-ci face au mois dernier à date égale, tendance du poids (moyenne sur 7 jours), entraînement, nutrition,
 * sommeil et eau. Tout vient des données réellement enregistrées sur le téléphone ; rien n'est estimé ni inventé.
 */
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { useTheme } from '@/theme/ThemeProvider';
import { V2 } from '@/theme/tokens';
import { fmt } from '@/data/content';
import { dayKey } from '@/store/economy';
import { useGame } from '@/store/useGame';
import { useEco } from '@/store/useEco';
import { useTraining } from '@/store/useTraining';
import { useDaily, waterTotal } from '@/store/useDaily';
import { useNutrition } from '@/store/useNutrition';
import { buildParcours } from '@/progression/parcours';
import { PROGRESSION_RULES, STAGES } from '@/progression/progressionRules';
import { activeDays, activeStreaks, activityGrid, monthCompare, weightLine, weightSeries, type MonthNumbers } from '@/progress/lab';
import { average, goalsOf, shiftKey } from '@/nutrition/journal';
import { weeks } from '@/training/stats';
import { fmtSleep } from '@/coach/today';
import { StackHead } from '@/training/ui';
import { FitBar, FitButton, FitCard } from '@/ui/fit';
import { Txt, Display } from '@/components/Txt';

const LEVEL_BG = ['transparent', 'rgba(200,245,61,0.35)', 'rgba(200,245,61,0.65)', V2.lime];

function Section({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <FitCard style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Txt size={16} weight="bold">{title}</Txt>
        {action && onAction ? <FitButton small kind="ghost" label={action + ' ›'} accessibilityLabel={action} onPress={onAction} /> : null}
      </View>
      {children}
    </FitCard>
  );
}

function Compare({ label, cur, prev }: { label: string; cur: number; prev: number }) {
  const t = useTheme();
  const d = cur - prev;
  return (
    <View style={[styles.cmp, { backgroundColor: t.bg }]} accessible accessibilityLabel={label + ' : ' + cur + ', mois dernier ' + prev}>
      <Txt size={11} color={t.ink2}>{label}</Txt>
      <Txt size={20} weight="bold" num>{String(cur)}</Txt>
      <Txt size={11} num color={t.ink2}>{d === 0 ? '= mois dernier' : (d > 0 ? '+' : '−') + Math.abs(d) + ' vs ' + prev}</Txt>
    </View>
  );
}

export default function Progres() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const today = dayKey();

  const account = useEco((s) => s.account);
  const statuses = useEco((s) => s.statuses);
  const catalog = useEco((s) => s.catalog);
  const meals = useGame((s) => s.meals);
  const history = useGame((s) => s.history);
  const weights = useGame((s) => s.weights);
  const kcalGoal = useGame((s) => s.goal);
  const sessions = useTraining((s) => s.sessions);
  const water = useDaily((s) => s.water);
  const sleep = useDaily((s) => s.sleep);
  const custom = useNutrition((s) => s.goals);

  const parcours = useMemo(() => {
    try {
      return account ? buildParcours(account, statuses, STAGES, catalog) : null;
    } catch {
      return null;
    }
  }, [account, statuses, catalog]);
  const active = useMemo(() => activeDays({ meals, sessions, history }), [meals, sessions, history]);
  const grid = useMemo(() => activityGrid(active, today, 12), [active, today]);
  const streaks = useMemo(() => activeStreaks(active, today), [active, today]);
  const month = useMemo(() => monthCompare(active, today), [active, today]);
  const series = useMemo(() => weightSeries(weights, today, 90), [weights, today]);
  const trainWeeks = useMemo(() => weeks(sessions.filter((s) => s.endedAt), 8), [sessions]);
  const last7 = useMemo(() => Array.from({ length: 7 }, (_, i) => shiftKey(today, -i)), [today]);
  const nutri = useMemo(() => average(meals, last7), [meals, last7]);
  const goals = goalsOf(kcalGoal, custom);
  const sleepVals = last7.map((k) => sleep[k]?.minutes ?? 0).filter((v) => v > 0);
  const waterVals = last7.map((k) => waterTotal(water[k])).filter((v) => v > 0);
  const avg = (v: number[]) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null);
  const sleepAvg = avg(sleepVals);
  const waterAvg = avg(waterVals);

  // graphique du poids
  const W = Math.max(200, width - 32 - 28);
  const H = 120;
  const chart = useMemo(() => {
    if (series.length < 2) return null;
    const vals = series.flatMap((p) => [p.kg, p.avg]);
    const lo = Math.min(...vals) - 0.5;
    const hi = Math.max(...vals) + 0.5;
    const t0 = new Date(series[0].day).getTime();
    const t1 = Math.max(t0 + 1, new Date(series[series.length - 1].day).getTime());
    const x = (d: string) => 6 + ((new Date(d).getTime() - t0) / (t1 - t0)) * (W - 12);
    const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo)) * (H - 12);
    return { dots: series.map((p) => ({ cx: x(p.day), cy: y(p.kg), key: p.day })), path: series.map((p, i) => (i ? 'L' : 'M') + x(p.day).toFixed(1) + ' ' + y(p.avg).toFixed(1)).join(' '), lo, hi };
  }, [series, W]);
  const maxWeek = Math.max(1, ...trainWeeks.map((w) => w.sessions));
  const cell = Math.floor((width - 32 - 28 - 11 * 4) / 12);

  const rules: [string, keyof typeof PROGRESSION_RULES][] = [
    ['Défi du jour réussi', 'challenge_completed'],
    ['Séance de salle terminée', 'activity_logged'],
    ['Repas noté', 'meal_logged'],
    ['Encouragement envoyé', 'encouragement_sent'],
  ];
  const monthItems: [string, keyof MonthNumbers][] = [['Jours actifs', 'activeDays'], ['Séances', 'sessions'], ['Repas notés', 'meals'], ['Défis', 'challenges']];

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Mes progrès" sub="Ce que tu as vraiment fait" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        {/* Parcours FITAIA */}
        <View style={[styles.hero, { backgroundColor: V2.graphite }]}>
          {parcours ? (
            <>
              <Txt size={12} weight="bold" color={V2.violet}>PARCOURS FITAIA</Txt>
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                <Display size={30} color={V2.white}>{parcours.stage.label}</Display>
                <Txt size={13} num weight="bold" color={V2.white}>{fmt(parcours.lifetimePoints) + ' PF'}</Txt>
              </View>
              <FitBar pct={parcours.stageProgress} height={8} track="rgba(255,255,255,0.12)" color={V2.violet} />
              <Txt size={12} color="#B9BDC6">
                {parcours.nextStage && parcours.pointsToNextStage != null ? fmt(parcours.pointsToNextStage) + ' PF avant « ' + parcours.nextStage.label + ' »' : 'Dernière étape atteinte'}
                {account ? ' · ' + fmt(account.weeklyPoints) + ' PF cette semaine' : ''}
              </Txt>
              {parcours.upcoming.slice(0, 3).map((m) => (
                <View key={m.kind + m.atPoints} style={styles.mile}>
                  <Txt size={12} num color="#B9BDC6">{fmt(m.atPoints) + ' PF'}</Txt>
                  <Txt size={12} weight="semibold" color={m.kind === 'stage' ? V2.violet : V2.white}>{m.kind === 'stage' ? 'Étape ' + m.label : m.label}</Txt>
                </View>
              ))}
            </>
          ) : (
            <Txt size={13} color="#B9BDC6">Ton Parcours se charge…</Txt>
          )}
        </View>
        <FitButton kind="secondary" label="Bilan de la semaine" accessibilityLabel="Ouvrir le bilan de la semaine" onPress={() => router.push('/bilan')} />
        <Section title="Gagner des Points FITAIA">
          {rules.map(([label, id]) => {
            const r = PROGRESSION_RULES[id];
            return (
              <View key={id} style={styles.rule}>
                <Txt size={13} style={{ flex: 1 }}>{label}</Txt>
                <Txt size={13} num weight="bold">{'+' + r.points + ' PF'}</Txt>
                <Txt size={11} num color={t.ink2} style={{ width: 84, textAlign: 'right' }}>{r.dailyCap > r.points ? r.dailyCap + ' max/jour' : '1 fois/jour'}</Txt>
              </View>
            );
          })}
          <Txt size={11} color={t.ink2}>Les points récompensent la régularité, jamais le fait de manger moins ou de s’entraîner à l’excès. Ils ne s’achètent pas.</Txt>
        </Section>

        {/* Régularité */}
        <Section title="Régularité, 12 semaines">
          <View style={{ flexDirection: 'row', gap: 4 }} accessible accessibilityLabel={'Jours actifs sur 12 semaines : ' + grid.flat().filter((c) => c.level > 0).length}>
            {grid.map((w, i) => (
              <View key={i} style={{ gap: 4 }}>
                {w.map((c) => (
                  <View key={c.key} style={{ width: cell, height: cell, borderRadius: 4, backgroundColor: c.future ? 'transparent' : c.level ? LEVEL_BG[c.level] : t.track, borderWidth: c.key === today ? 1.5 : 0, borderColor: t.ink }} />
                ))}
              </View>
            ))}
          </View>
          <Txt size={12} color={t.ink2}>{'Suite en cours : ' + streaks.current + ' jour' + (streaks.current > 1 ? 's' : '') + ' · Meilleure suite : ' + streaks.best + ' jour' + (streaks.best > 1 ? 's' : '')}</Txt>
          <Txt size={11} color={t.ink2}>Un jour compte s’il y a un repas noté, une séance ou un défi. Plus la case est vive, plus la journée a été complète.</Txt>
        </Section>

        {/* Mois */}
        <Section title={'Du 1er au ' + month.days + ' ' + month.label}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {monthItems.map(([l, k]) => <Compare key={k} label={l} cur={month.cur[k]} prev={month.prev[k]} />)}
          </View>
          <Txt size={11} color={t.ink2}>{'Comparé aux ' + month.days + ' premiers jours de ' + month.prevLabel + ', pour comparer ce qui est comparable.'}</Txt>
        </Section>

        {/* Poids */}
        <Section title="Poids, 90 jours" action="Mon perso" onAction={() => router.navigate('/(tabs)/perso')}>
          {chart ? (
            <Svg width={W} height={H} accessibilityLabel={weightLine(series)}>
              <Line x1={0} x2={W} y1={H - 1} y2={H - 1} stroke={t.line} strokeWidth={1} />
              {chart.dots.map((d) => <Circle key={d.key} cx={d.cx} cy={d.cy} r={3} fill={t.ink2} />)}
              <Path d={chart.path} stroke={V2.lime} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          ) : null}
          {chart ? (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 }}>
              <Txt size={10} num color={t.ink2}>{series[0].day.split('-').reverse().slice(0, 2).join('/') + ' · ' + String(series[0].kg).replace('.', ',') + ' kg'}</Txt>
              <Txt size={10} num color={t.ink2}>{series[series.length - 1].day.split('-').reverse().slice(0, 2).join('/') + ' · ' + String(series[series.length - 1].kg).replace('.', ',') + ' kg'}</Txt>
            </View>
          ) : null}
          <Txt size={13}>{weightLine(series)}</Txt>
          <Txt size={11} color={t.ink2}>Points : tes pesées. Ligne : moyenne sur 7 jours, qui lisse les variations d’eau d’un jour à l’autre.</Txt>
        </Section>

        {/* Entraînement */}
        <Section title="Séances, 8 semaines" action="Détails" onAction={() => router.push('/entrainement/stats')}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 70 }}>
            {trainWeeks.map((w) => (
              <View key={w.start} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
                <Txt size={10} num color={t.ink2}>{w.sessions ? String(w.sessions) : ''}</Txt>
                <View style={{ width: '70%', height: w.sessions ? Math.max(6, (w.sessions / maxWeek) * 48) : 3, borderRadius: 4, backgroundColor: w.sessions ? V2.lime : t.track }} />
              </View>
            ))}
          </View>
          <Txt size={12} color={t.ink2}>{trainWeeks.reduce((a, w) => a + w.sessions, 0) + ' séances en 8 semaines · ' + trainWeeks.reduce((a, w) => a + w.minutes, 0) + ' min au total'}</Txt>
        </Section>

        {/* Nutrition */}
        <Section title="Nutrition, 7 derniers jours" action="Journal" onAction={() => router.push('/nutrition/journal')}>
          {nutri.days ? (
            <>
              {[
                ['Calories', nutri.kcal, goals.kcal, 'kcal'],
                ['Protéines', nutri.p, goals.p, 'g'],
                ['Fibres', nutri.fib ?? 0, goals.fib, 'g'],
              ].map(([l, v, g, u]) => (
                <View key={String(l)} style={{ gap: 4 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Txt size={13} weight="semibold">{String(l)}</Txt>
                    <Txt size={13} num color={t.ink2}>{l === 'Fibres' && nutri.fib == null ? 'non renseignées' : fmt(Number(v)) + ' / ' + fmt(Number(g)) + ' ' + u}</Txt>
                  </View>
                  <FitBar pct={Math.min(1, Number(v) / Math.max(1, Number(g)))} />
                </View>
              ))}
              <Txt size={11} color={t.ink2}>{'Moyenne par jour sur ' + nutri.days + ' jour' + (nutri.days > 1 ? 's' : '') + ' noté' + (nutri.days > 1 ? 's' : '') + '.'}</Txt>
            </>
          ) : (
            <Txt size={13} color={t.ink2}>Aucun repas noté ces 7 derniers jours.</Txt>
          )}
        </Section>

        {/* Récupération */}
        <Section title="Sommeil et eau, 7 jours">
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <View style={[styles.cmp, { backgroundColor: t.bg }]}>
              <Txt size={11} color={t.ink2}>Sommeil moyen</Txt>
              <Txt size={18} weight="bold" num>{sleepAvg ? fmtSleep(sleepAvg) : '–'}</Txt>
              <Txt size={11} color={t.ink2}>{sleepVals.length + ' nuit' + (sleepVals.length > 1 ? 's' : '') + ' notée' + (sleepVals.length > 1 ? 's' : '')}</Txt>
            </View>
            <View style={[styles.cmp, { backgroundColor: t.bg }]}>
              <Txt size={11} color={t.ink2}>Eau moyenne</Txt>
              <Txt size={18} weight="bold" num>{waterAvg ? (waterAvg / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' L' : '–'}</Txt>
              <Txt size={11} color={t.ink2}>{waterVals.length + ' jour' + (waterVals.length > 1 ? 's' : '') + ' noté' + (waterVals.length > 1 ? 's' : '')}</Txt>
            </View>
          </View>
        </Section>
        <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Toutes ces données restent sur ton téléphone. Ce n’est pas un avis médical.</Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { borderRadius: 26, padding: 16, gap: 8 },
  mile: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 2 },
  rule: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cmp: { flex: 1, borderRadius: 14, padding: 8, gap: 2 },
});
