/**
 * Ma semaine de repas : 7 jours à partir d'aujourd'hui, petit-déjeuner, déjeuner, dîner. Chaque case = une recette du
 * catalogue, choisie à la main ou proposée (goûts, allergies, régime, objectif, variété). Portions préparées réglables
 * (les courses suivent, les calories du jour comptent 1 portion). Aujourd'hui : « Je l'ai mangé » ajoute au journal.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { fmt } from '@/data/content';
import { dayKey } from '@/store/economy';
import { useGame } from '@/store/useGame';
import { usePlanner } from '@/store/usePlanner';
import { perServing } from '@/kitchen/nutrition';
import { PLAN_SLOTS, PLAN_SLOT_LABEL, autoPlan, planDayMacros, prunePlan, recipeOf, type PlanSlot } from '@/kitchen/planner';
import { dateOfKey, shiftKey } from '@/nutrition/journal';
import { rankRecipes, recipeToMeal } from '@/coach/recipes';
import { useKitchenContext } from '@/coach/useRecipeSuggestions';
import { StackHead } from '@/training/ui';
import { FitBottomSheet, FitButton } from '@/ui/fit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { buzz } from '@/services/haptics';

const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const label = (k: string, today: string) => {
  if (k === today) return 'Aujourd’hui';
  if (k === shiftKey(today, 1)) return 'Demain';
  const d = dateOfKey(k);
  return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()];
};

export default function Planning() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = dayKey();
  const keys = useMemo(() => Array.from({ length: 7 }, (_, i) => shiftKey(today, i)), [today]);
  const rawPlan = usePlanner((s) => s.plan);
  const plan = useMemo(() => prunePlan(rawPlan, keys), [rawPlan, keys]);
  const kcalGoal = useGame((s) => s.goal);
  const todayMeals = useGame((s) => s.meals[today]);
  const eatenToday = useMemo(() => new Set((todayMeals ?? []).map((m) => m.name)), [todayMeals]);
  const ctx = useKitchenContext();
  const [picker, setPicker] = useState<{ day: string; slot: PlanSlot } | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const planned = keys.reduce((n, k) => n + PLAN_SLOTS.filter((s) => plan[k]?.[s]).length, 0);
  const choices = useMemo(() => {
    if (!picker) return [];
    const hour = picker.slot === 'matin' ? 8 : picker.slot === 'midi' ? 12 : 20;
    return rankRecipes({ ...ctx, hour, moment: picker.slot === 'matin' ? 'matin' : 'repas', remainingKcal: Math.round(kcalGoal * (picker.slot === 'matin' ? 0.25 : 0.375)), todayNames: [], recentIds: [] });
  }, [picker, ctx, kcalGoal]);
  // collations : proposées aussi, à la fin de la liste
  const snacks = useMemo(() => (picker ? rankRecipes({ ...ctx, hour: 16, moment: 'collation', remainingKcal: 400, todayNames: [], recentIds: [] }) : []), [picker, ctx]);

  const fill = () => {
    const next = autoPlan(plan, keys, { prefs: ctx.prefs, tastes: ctx.tastes, goal: ctx.goal, now: ctx.now, kcalGoal });
    const added = keys.reduce((n, k) => n + PLAN_SLOTS.filter((s) => next[k]?.[s]).length, 0) - planned;
    usePlanner.getState().setPlan(next);
    buzz('success');
    useGame.getState().say(added ? added + ' repas proposés selon tes goûts' : 'Ta semaine est déjà complète', 'ok');
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Mes repas" sub={'7 jours · ' + planned + ' repas prévu' + (planned > 1 ? 's' : '') + ' sur 21'} right={<FitButton small kind="secondary" label="Courses" accessibilityLabel="Ouvrir la liste de courses" onPress={() => router.push('/courses')} />} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <Txt size={13} color={t.ink2} lineHeight={18}>Choisis tes recettes, ou laisse FITAIA remplir les cases vides selon tes goûts, tes allergies, ton régime et ton objectif. Tes choix ne sont jamais remplacés.</Txt>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <FitButton style={{ flex: 1 }} label="Remplir les cases vides" onPress={fill} disabled={planned >= 21} />
          {planned ? (
            confirmClear ? (
              <FitButton kind="secondary" label="Oui, vider" onPress={() => { usePlanner.getState().clearDays(keys); setConfirmClear(false); useGame.getState().say('Semaine vidée', 'ok'); }} />
            ) : (
              <FitButton kind="ghost" label="Vider" accessibilityLabel="Vider la semaine" onPress={() => setConfirmClear(true)} />
            )
          ) : null}
        </View>

        {keys.map((k) => {
          const day = plan[k];
          const m = planDayMacros(day);
          return (
            <View key={k} style={[styles.day, { backgroundColor: t.surf }, shadow.card]}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
                <Txt size={16} weight="bold">{label(k, today)}</Txt>
                <Txt size={12} num color={t.ink2}>{m.meals ? fmt(m.kcal) + ' / ' + fmt(kcalGoal) + ' kcal · P ' + m.p + ' g' : 'Rien de prévu'}</Txt>
              </View>
              {m.meals === 3 && m.kcal < kcalGoal * 0.8 ? (
                <Txt size={11} color={t.ink2}>{'Ces 3 repas font ' + fmt(m.kcal) + ' kcal : il reste de la place pour une collation, du pain ou un dessert.'}</Txt>
              ) : null}
              {PLAN_SLOTS.map((s) => {
                const it = day?.[s];
                const r = it ? recipeOf(it.id) : undefined;
                return (
                  <View key={s} style={[styles.slot, { borderTopColor: t.line }]}>
                    <Txt size={11} weight="bold" color={t.ink2}>{PLAN_SLOT_LABEL[s].toUpperCase()}</Txt>
                    {r && it ? (
                      <>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                          <Press haptic="light" accessibilityLabel={'Voir la recette ' + r.name} onPress={() => router.push({ pathname: '/recette/[id]', params: { id: r.id } })} style={{ gap: 2, flex: 1, minWidth: 0 }}>
                            <Txt size={14} weight="semibold" numberOfLines={1}>{r.name}</Txt>
                            <Txt size={12} num color={t.ink2}>{fmt(Math.round(perServing(r).kcal)) + ' kcal · ' + r.minutes + ' min · P ' + Math.round(perServing(r).p) + ' g'}</Txt>
                          </Press>
                          <Press haptic="light" accessibilityLabel={'Retirer ' + r.name} onPress={() => usePlanner.getState().setSlot(k, s, null)} style={[styles.x, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }]}><Txt size={13} weight="bold">✕</Txt></Press>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <View style={[styles.servings, { borderColor: t.line }]} accessible accessibilityRole="adjustable" accessibilityLabel={'Portions à préparer : ' + it.servings} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => usePlanner.getState().setServings(k, s, it.servings + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}>
                            <Press haptic="light" accessibilityLabel="Une portion de moins" disabled={it.servings <= 1} onPress={() => usePlanner.getState().setServings(k, s, it.servings - 1)} style={styles.step}><Txt size={15} weight="bold" color={it.servings <= 1 ? t.ink2 : t.ink}>−</Txt></Press>
                            <Txt size={12} weight="semibold" num>{it.servings + (it.servings > 1 ? ' portions' : ' portion')}</Txt>
                            <Press haptic="light" accessibilityLabel="Une portion de plus" disabled={it.servings >= 8} onPress={() => usePlanner.getState().setServings(k, s, it.servings + 1)} style={styles.step}><Txt size={15} weight="bold">+</Txt></Press>
                          </View>
                          <View style={{ flex: 1 }} />
                          {k === today && eatenToday.has(r.name) ? (
                            <Txt size={12} weight="semibold" color={t.ink2}>✓ Noté au journal</Txt>
                          ) : k === today ? (
                            <FitButton small kind="primary" label="Je l’ai mangé" accessibilityLabel={'J’ai mangé ' + r.name} onPress={() => { useGame.getState().setCustomMeal(recipeToMeal(r)); router.navigate('/(tabs)/scanner'); }} />
                          ) : null}
                          <FitButton small kind="ghost" label="Changer" accessibilityLabel={'Changer ' + PLAN_SLOT_LABEL[s] + ', ' + label(k, today)} onPress={() => setPicker({ day: k, slot: s })} />
                        </View>
                      </>
                    ) : (
                      <Press haptic="light" accessibilityLabel={'Choisir ' + PLAN_SLOT_LABEL[s] + ', ' + label(k, today)} onPress={() => setPicker({ day: k, slot: s })} style={[styles.empty, { borderColor: t.line }]}>
                        <Txt size={13} weight="semibold" color={t.ink2}>+ Choisir une recette</Txt>
                      </Press>
                    )}
                  </View>
                );
              })}
            </View>
          );
        })}
        <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Calories et macros calculées depuis la base Ciqual pour une portion. Ce n’est pas un avis médical.</Txt>
      </ScrollView>

      <FitBottomSheet visible={!!picker} onClose={() => setPicker(null)} title={picker ? PLAN_SLOT_LABEL[picker.slot] + ' · ' + label(picker.day, today) : ''} sub="Classées selon tes goûts et ton objectif. Allergies et régime respectés.">
        {[...choices, ...(picker?.slot === 'matin' ? [] : snacks)].map((c, i) => (
          <Press
            key={c.recipe.id + i}
            haptic="light"
            accessibilityLabel={'Prévoir ' + c.recipe.name}
            onPress={() => {
              if (!picker) return;
              usePlanner.getState().setSlot(picker.day, picker.slot, c.recipe.id);
              buzz('light');
              setPicker(null);
            }}
            style={[styles.choice, { borderBottomColor: t.line }]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={14} weight="semibold" numberOfLines={1}>{c.recipe.name}</Txt>
              <Txt size={12} num color={t.ink2}>{fmt(c.meal.kcal) + ' kcal · ' + c.recipe.minutes + ' min · P ' + c.meal.p + ' g' + (c.recipe.moment === 'collation' ? ' · collation' : '')}</Txt>
              {c.reasons[0] ? <Txt size={11} color={t.ink2} numberOfLines={1}>{c.reasons[0]}</Txt> : null}
            </View>
            <Txt size={18} weight="bold" color={t.dark ? V2.lime : '#3F5600'}>+</Txt>
          </Press>
        ))}
        {choices.length === 0 ? <Txt size={13} color={t.ink2}>Aucune recette ne passe tes filtres (allergies, régime, aliments refusés). Tu peux les revoir dans Recettes, onglet Mes goûts.</Txt> : null}
      </FitBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  day: { borderRadius: 22, padding: 14, gap: 4 },
  slot: { borderTopWidth: 1, paddingTop: 10, paddingBottom: 6, gap: 6 },
  servings: { flexDirection: 'row', alignItems: 'center', gap: 2, borderWidth: 1, borderRadius: 12, paddingHorizontal: 2, height: 36 },
  step: { width: 30, height: 32, alignItems: 'center', justifyContent: 'center' },
  x: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  empty: { height: 44, borderWidth: 1, borderStyle: 'dashed', borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
});
