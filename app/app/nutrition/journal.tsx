/**
 * Journal nutritionnel complet : n'importe quel jour des 60 derniers, repas groupés par moment, totaux face aux objectifs,
 * semaine en un coup d'œil, moyennes sur les jours notés, favoris, repas oubliés, objectifs réglables et export CSV.
 * Chiffres neutres : aucun message ne félicite de manger moins, aucun écart n'est présenté comme une faute.
 */
import React, { useMemo, useState } from 'react';
import { Platform, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2 } from '@/theme/tokens';
import { ORIGIN_LABEL, fmt, type MealEntry } from '@/data/content';
import { useGame } from '@/store/useGame';
import { dayKey } from '@/store/economy';
import { isFavorite, useNutrition } from '@/store/useNutrition';
import { SLOT_LABEL, asMeal, average, bySlot, dateOfKey, goalsOf, macroKcal, shiftKey, toCsv, totals, weekKeys, DEFAULT_MACROS } from '@/nutrition/journal';
import { StackHead } from '@/training/ui';
import { FitBar, FitBottomSheet, FitButton, FitCard, FitField, FitSegmentedControl, FitSource } from '@/ui/fit';
import { ManualMealSheet } from '@/components/ManualMealSheet';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { buzz } from '@/services/haptics';

const EMPTY: MealEntry[] = [];
const KEEP_DAYS = 60;
const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dayLabel = (k: string, today: string) => {
  if (k === today) return 'Aujourd’hui';
  if (k === shiftKey(today, -1)) return 'Hier';
  const d = dateOfKey(k);
  return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
};
const hhmm = (at: number) => {
  const d = new Date(at);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
};

function MacroLine({ label, value, goal, unit = 'g', unknown }: { label: string; value: number; goal: number; unit?: string; unknown?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 5 }} accessible accessibilityLabel={label + ' : ' + (unknown ?? value + ' ' + unit + ' sur ' + goal)}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt size={13} weight="semibold">{label}</Txt>
        <Txt size={13} num color={t.ink2}>{unknown ?? fmt(value) + ' / ' + fmt(goal) + ' ' + unit}</Txt>
      </View>
      <FitBar pct={unknown ? 0 : Math.min(1, value / Math.max(1, goal))} />
    </View>
  );
}

export default function Journal() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ day?: string }>();
  const today = dayKey();
  const oldest = shiftKey(today, -(KEEP_DAYS - 1));
  const [day, setDay] = useState(() => (params.day && params.day <= today && params.day >= oldest ? String(params.day) : today));
  const [span, setSpan] = useState<7 | 30>(7);
  const [confirm, setConfirm] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'none' | 'goals'>('none');
  const [manual, setManual] = useState<{ edit: MealEntry | null } | null>(null);

  const meals = useGame((s) => s.meals);
  const kcalGoal = useGame((s) => s.goal);
  const burned = useGame((s) => s.burned);
  const favorites = useNutrition((s) => s.favorites);
  const custom = useNutrition((s) => s.goals);

  const list = meals[day] ?? EMPTY;
  const isToday = day === today;
  // le budget du jour inclut les calories gagnées par les défis : seulement connu pour aujourd'hui
  const goals = useMemo(() => goalsOf(isToday ? kcalGoal + burned : kcalGoal, custom), [isToday, kcalGoal, burned, custom]);
  const tot = useMemo(() => totals(list.filter((m) => !m.id.startsWith('reprise-'))), [list]);
  const groups = useMemo(() => bySlot(list.filter((m) => !m.id.startsWith('reprise-'))), [list]);
  const reprise = list.find((m) => m.id.startsWith('reprise-'));
  const week = useMemo(() => weekKeys(day), [day]);
  const avgKeys = useMemo(() => Array.from({ length: span }, (_, i) => shiftKey(day, -i)).filter((k) => k >= oldest), [day, span, oldest]);
  const avg = useMemo(() => average(meals, avgKeys), [meals, avgKeys]);
  const weekMax = useMemo(() => Math.max(goals.kcal, ...week.map((k) => totals(meals[k] ?? EMPTY).kcal)), [week, meals, goals.kcal]);

  const diff = tot.kcal - goals.kcal;
  const kcalLine = tot.count === 0 ? 'Rien de noté ce jour-là' : diff <= 0 ? (isToday ? 'Il reste ' + fmt(-diff) + ' kcal' : fmt(-diff) + ' kcal de moins que l’objectif') : fmt(diff) + ' kcal au-dessus de l’objectif';

  const exportCsv = async () => {
    const keys = Object.keys(meals).filter((k) => k >= oldest);
    const csv = toCsv(meals, keys);
    if (csv.split('\n').length <= 1) {
      useGame.getState().say('Rien à exporter pour l’instant', 'bad');
      return;
    }
    if (Platform.OS === 'web') {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
      a.download = 'fitaia-journal-' + today + '.csv';
      a.click();
      return;
    }
    await Share.share({ title: 'Journal FITAIA', message: csv }).catch(() => {});
  };

  const redo = (m: MealEntry) => {
    useGame.getState().setCustomMeal(asMeal(m));
    router.navigate('/(tabs)/scanner');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Journal" sub="Repas, objectifs et moyennes" right={<FitButton small kind="ghost" label="Exporter" accessibilityLabel="Exporter le journal en CSV" onPress={exportCsv} />} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        {/* jour affiché */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Press haptic="light" disabled={day <= oldest} accessibilityLabel="Jour précédent" onPress={() => { setDay(shiftKey(day, -1)); setConfirm(null); }} style={[styles.nav, { backgroundColor: t.surf, opacity: day <= oldest ? 0.4 : 1 }]}>
            <Txt size={18} weight="bold">‹</Txt>
          </Press>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Display size={20}>{dayLabel(day, today)}</Display>
            {!isToday ? (
              <Press haptic="none" accessibilityLabel="Revenir à aujourd’hui" onPress={() => setDay(today)}>
                <Txt size={12} weight="semibold" color={t.ink2}>Revenir à aujourd’hui</Txt>
              </Press>
            ) : null}
          </View>
          <Press haptic="light" disabled={isToday} accessibilityLabel="Jour suivant" onPress={() => { setDay(shiftKey(day, 1)); setConfirm(null); }} style={[styles.nav, { backgroundColor: t.surf, opacity: isToday ? 0.4 : 1 }]}>
            <Txt size={18} weight="bold">›</Txt>
          </Press>
        </View>

        {/* semaine */}
        <View style={styles.week}>
          {week.map((k) => {
            const kc = totals((meals[k] ?? EMPTY).filter((m) => !m.id.startsWith('reprise-'))).kcal;
            const future = k > today;
            const on = k === day;
            const d = dateOfKey(k);
            return (
              <Press key={k} haptic="light" disabled={future || k < oldest} accessibilityLabel={dayLabel(k, today) + (kc ? ', ' + fmt(kc) + ' kcal' : ', rien de noté')} onPress={() => { setDay(k); setConfirm(null); }} style={[styles.weekDay, { backgroundColor: on ? (t.dark ? V2.graphite2 : '#EEF0F3') : 'transparent', opacity: future ? 0.35 : 1 }]}>
                <View style={styles.barWrap}>
                  <View style={{ width: 10, borderRadius: 5, height: kc ? Math.max(6, (kc / weekMax) * 56) : 3, backgroundColor: kc ? V2.lime : t.track }} />
                </View>
                <Txt size={11} weight={on ? 'bold' : 'regular'} color={on ? t.ink : t.ink2}>{DAYS[d.getDay()].slice(0, 1).toUpperCase()}</Txt>
                <Txt size={11} num weight={on ? 'bold' : 'regular'} color={on ? t.ink : t.ink2}>{String(d.getDate())}</Txt>
              </Press>
            );
          })}
        </View>

        {/* totaux du jour */}
        <FitCard style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View style={{ gap: 2 }}>
              <Txt size={12} color={t.ink2}>Calories</Txt>
              <Display wide size={30} num lineHeight={32} letterSpacing={-1.2}>
                {fmt(tot.kcal)}
                <Display wide size={14} letterSpacing={0} color={t.ink2}>{' / ' + fmt(goals.kcal)}</Display>
              </Display>
            </View>
            <Txt size={12} color={t.ink2} style={{ textAlign: 'right', maxWidth: '48%' }}>{kcalLine}</Txt>
          </View>
          <FitBar pct={Math.min(1, tot.kcal / Math.max(1, goals.kcal))} height={8} />
          <MacroLine label="Protéines" value={tot.p} goal={goals.p} />
          <MacroLine label="Glucides" value={tot.g} goal={goals.g} />
          <MacroLine label="Lipides" value={tot.l} goal={goals.l} />
          <MacroLine label="Fibres" value={tot.fib} goal={goals.fib} unknown={tot.count && !tot.fibKnown ? 'non renseignées' : undefined} />
          {tot.count && tot.fibKnown && tot.fibKnown < tot.count ? (
            <Txt size={11} color={t.ink2}>{'Fibres connues pour ' + tot.fibKnown + ' repas sur ' + tot.count + ' : le total est donc partiel.'}</Txt>
          ) : null}
          {!isToday ? <Txt size={11} color={t.ink2}>Objectif de calories actuel, sans les calories gagnées par les défis ce jour-là.</Txt> : null}
          <FitButton small kind="secondary" label="Régler mes objectifs" onPress={() => setSheet('goals')} />
        </FitCard>

        {/* repas par moment */}
        {reprise ? <FitSource text={'Avant le journal : ' + fmt(reprise.kcal) + ' kcal notées sans détail ce jour-là.'} /> : null}
        {groups.length === 0 ? (
          <View style={[styles.empty, { borderColor: t.line }]}>
            <Txt size={14} weight="semibold">Aucun repas noté</Txt>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>{isToday ? 'Scanne, cherche ou écris ton repas pour le voir ici.' : 'Un repas oublié ? Tu peux le noter après coup.'}</Txt>
          </View>
        ) : (
          groups.map((gr) => (
            <View key={gr.slot} style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Txt size={16} weight="bold">{SLOT_LABEL[gr.slot]}</Txt>
                <Txt size={12} num color={t.ink2}>{fmt(gr.kcal) + ' kcal'}</Txt>
              </View>
              {gr.meals.map((m) => {
                const fav = isFavorite(favorites, m);
                const asking = confirm === m.id;
                return (
                  <FitCard key={m.id} style={{ gap: 8 }} pad={12}>
                    <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
                      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                        <Txt size={14} weight="semibold" numberOfLines={2}>{m.name}</Txt>
                        <Txt size={12} num color={t.ink2}>{hhmm(m.at) + ' · ' + fmt(m.kcal) + ' kcal · P ' + m.p + ' · G ' + m.g + ' · L ' + m.l + (m.fib != null ? ' · F ' + m.fib : '')}</Txt>
                        {m.origin ? <Txt size={11} color={t.ink2} numberOfLines={1}>{ORIGIN_LABEL[m.origin] + (m.id.startsWith('tard-') ? ' · noté après coup' : '')}</Txt> : null}
                      </View>
                      <Press
                        haptic="light"
                        accessibilityRole="switch"
                        accessibilityState={{ checked: fav }}
                        accessibilityLabel={(fav ? 'Retirer des favoris ' : 'Ajouter aux favoris ') + m.name}
                        onPress={() => {
                          const on = useNutrition.getState().toggleFavorite(m);
                          buzz('light');
                          useGame.getState().say(on ? 'Ajouté aux favoris' : 'Retiré des favoris', 'ok');
                        }}
                        style={[styles.icon, { backgroundColor: fav ? V2.lime : t.dark ? V2.graphite2 : '#EEF0F3' }]}
                      >
                        <Txt size={16} weight="bold" color={fav ? V2.obsidian : t.ink2}>{fav ? '★' : '☆'}</Txt>
                      </Press>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      {asking ? (
                        <>
                          <FitButton small kind="ghost" label="Garder" onPress={() => setConfirm(null)} />
                          <FitButton small kind="secondary" label="Retirer" accessibilityLabel={'Confirmer le retrait de ' + m.name} onPress={() => { useGame.getState().removeMeal(m.id, day); setConfirm(null); useGame.getState().say(m.name + ' retiré du journal', 'ok'); }} />
                        </>
                      ) : (
                        <>
                          <FitButton small kind="ghost" label="Refaire" accessibilityLabel={'Refaire ' + m.name + ' aujourd’hui'} onPress={() => redo(m)} />
                          <FitButton small kind="ghost" label="Corriger" accessibilityLabel={'Corriger ' + m.name} onPress={() => setManual({ edit: m })} />
                          <FitButton small kind="ghost" label="Retirer" accessibilityLabel={'Retirer ' + m.name} onPress={() => setConfirm(m.id)} />
                        </>
                      )}
                    </View>
                  </FitCard>
                );
              })}
            </View>
          ))
        )}
        <FitButton
          label={isToday ? '+ Ajouter un repas' : '+ Noter un repas oublié'}
          onPress={() => (isToday ? router.navigate('/(tabs)/scanner') : setManual({ edit: null }))}
        />

        {/* moyennes */}
        <FitCard style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <Txt size={16} weight="bold">Moyenne par jour</Txt>
            <View style={{ width: 150 }}>
              <FitSegmentedControl label="Période" value={span} onChange={setSpan} options={[{ value: 7, label: '7 jours' }, { value: 30, label: '30 jours' }]} />
            </View>
          </View>
          {avg.days === 0 ? (
            <Txt size={13} color={t.ink2}>Pas encore de repas notés sur cette période.</Txt>
          ) : (
            <>
              <View style={styles.avgRow}>
                {[
                  ['Calories', fmt(avg.kcal)],
                  ['Protéines', avg.p + ' g'],
                  ['Glucides', avg.g + ' g'],
                  ['Lipides', avg.l + ' g'],
                ].map(([k, v]) => (
                  <View key={k} style={[styles.avgCell, { backgroundColor: t.bg }]}>
                    <Txt size={11} color={t.ink2}>{k}</Txt>
                    <Txt size={15} weight="bold" num>{v}</Txt>
                  </View>
                ))}
              </View>
              <Txt size={12} color={t.ink2}>
                {'Sur ' + avg.days + ' jour' + (avg.days > 1 ? 's' : '') + ' noté' + (avg.days > 1 ? 's' : '') + ' (un jour sans saisie ne compte pas comme 0).' + (avg.fib != null ? ' Fibres : ' + avg.fib + ' g en moyenne les jours où elles sont connues.' : '')}
              </Txt>
            </>
          )}
        </FitCard>
        <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Le journal garde 60 jours sur ton téléphone. Exporter crée un fichier CSV que tu peux ouvrir dans Excel ou Numbers.</Txt>
      </ScrollView>

      <ManualMealSheet visible={!!manual} edit={manual?.edit ?? null} day={day} onClose={() => setManual(null)} />
      <GoalsSheet visible={sheet === 'goals'} onClose={() => setSheet('none')} />
    </View>
  );
}

function GoalsSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const kcalGoal = useGame((s) => s.goal);
  const auto = useGame((s) => s.profile.autoGoal);
  const custom = useNutrition((s) => s.goals);
  const g = goalsOf(kcalGoal, custom);
  const [kcal, setKcal] = useState('');
  const [p, setP] = useState('');
  const [gl, setGl] = useState('');
  const [l, setL] = useState('');
  const [fib, setFib] = useState('');
  const [shown, setShown] = useState(false);
  if (visible !== shown) {
    setShown(visible);
    if (visible) {
      setKcal(String(g.kcal));
      setP(String(g.p));
      setGl(String(g.g));
      setL(String(g.l));
      setFib(String(g.fib));
    }
  }
  const n = (v: string) => Math.round(Number(v.replace(',', '.')) || 0);
  const fromMacros = macroKcal(n(p), n(gl), n(l));
  const save = () => {
    if (n(kcal) !== kcalGoal && n(kcal) > 0) useGame.getState().setGoal(n(kcal));
    useNutrition.getState().setGoals({ p: n(p) || undefined, g: n(gl) || undefined, l: n(l) || undefined, fib: n(fib) || undefined });
    buzz('success');
    useGame.getState().say('Objectifs enregistrés', 'ok');
    onClose();
  };
  return (
    <FitBottomSheet visible={visible} onClose={onClose} title="Mes objectifs" sub="Par jour. Modifiables à tout moment.">
      <FitField label={'Calories' + (auto ? ' (calculées depuis ton profil)' : '')} value={kcal} onChange={setKcal} unit="kcal" />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><FitField label="Protéines" value={p} onChange={setP} unit="g" /></View>
        <View style={{ flex: 1 }}><FitField label="Glucides" value={gl} onChange={setGl} unit="g" /></View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <View style={{ flex: 1 }}><FitField label="Lipides" value={l} onChange={setL} unit="g" /></View>
        <View style={{ flex: 1 }}><FitField label="Fibres" value={fib} onChange={setFib} unit="g" /></View>
      </View>
      <Txt size={12} color={t.ink2}>
        {'Ces macros font ' + fmt(fromMacros) + ' kcal (4 kcal par gramme de protéines ou de glucides, 9 par gramme de lipides).' + (Math.abs(fromMacros - n(kcal)) > 150 ? ' C’est loin de ton objectif de calories : ajuste l’un ou l’autre si tu veux qu’ils collent.' : '')}
      </Txt>
      <Txt size={11} color={t.ink2}>{'Repères par défaut : ' + DEFAULT_MACROS.p + ' g de protéines, ' + DEFAULT_MACROS.g + ' g de glucides, ' + DEFAULT_MACROS.l + ' g de lipides, ' + DEFAULT_MACROS.fib + ' g de fibres (ANSES). Ce n’est pas un avis médical.'}</Txt>
      <FitButton label="Enregistrer" onPress={save} />
      <FitButton kind="ghost" label="Remettre les repères par défaut" onPress={() => { useNutrition.getState().resetGoals(); onClose(); useGame.getState().say('Repères par défaut remis', 'ok'); }} />
    </FitBottomSheet>
  );
}

const styles = StyleSheet.create({
  nav: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 4 },
  weekDay: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 8, borderRadius: 14 },
  barWrap: { height: 58, justifyContent: 'flex-end' },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 20, padding: 18, alignItems: 'center', gap: 6 },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  avgRow: { flexDirection: 'row', gap: 6 },
  avgCell: { flex: 1, borderRadius: 14, paddingVertical: 8, paddingHorizontal: 8, gap: 2 },
});
