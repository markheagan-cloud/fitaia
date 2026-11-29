/**
 * Liste de courses tirée de « Ma semaine de repas » : quantités additionnées pour les portions prévues, rangées par rayon,
 * à cocher au magasin. Ce qui est déjà dans « Mon frigo » est mis à part. Articles libres en plus, partage en texte.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, Share, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, font } from '@/theme/tokens';
import { dayKey } from '@/store/economy';
import { useGame } from '@/store/useGame';
import { useRecipes } from '@/store/useRecipes';
import { usePlanner } from '@/store/usePlanner';
import { AISLES, AISLE_LABEL, PLAN_SLOTS, prunePlan, shoppingList, shoppingText, type ShopItem } from '@/kitchen/planner';
import { shiftKey } from '@/nutrition/journal';
import { StackHead } from '@/training/ui';
import { FitButton, FitCard, FitSegmentedControl } from '@/ui/fit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

function Row({ item, done, onToggle }: { item: ShopItem; done: boolean; onToggle: () => void }) {
  const t = useTheme();
  return (
    <Press haptic="light" accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={item.name + ', ' + item.qty} onPress={onToggle} style={styles.row}>
      <View style={[styles.box, { borderColor: done ? V2.lime : t.line, backgroundColor: done ? V2.lime : 'transparent' }]}>
        {done ? <Txt size={13} weight="bold" color={V2.obsidian}>✓</Txt> : null}
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 1, opacity: done ? 0.5 : 1 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
          <Txt size={14} weight="semibold" numberOfLines={1} style={{ flexShrink: 1, textDecorationLine: done ? 'line-through' : 'none' }}>{item.name}</Txt>
          <Txt size={13} num color={t.ink2}>{item.qty}</Txt>
        </View>
        <Txt size={11} color={t.ink2} numberOfLines={1}>{'Pour : ' + item.for.join(', ')}</Txt>
      </View>
    </Press>
  );
}

export default function Courses() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const today = dayKey();
  const [span, setSpan] = useState<3 | 7>(7);
  const keys = useMemo(() => Array.from({ length: span }, (_, i) => shiftKey(today, i)), [today, span]);
  const rawPlan = usePlanner((s) => s.plan);
  const checked = usePlanner((s) => s.checked);
  const extras = usePlanner((s) => s.extras);
  const fridge = useRecipes((s) => s.fridge);
  const plan = useMemo(() => prunePlan(rawPlan, keys), [rawPlan, keys]);
  const items = useMemo(() => shoppingList(plan, keys, fridge), [plan, keys, fridge]);
  const meals = keys.reduce((n, k) => n + PLAN_SLOTS.filter((s) => plan[k]?.[s]).length, 0);
  const [extra, setExtra] = useState('');
  const done = new Set(checked);
  const toBuy = items.filter((x) => !x.have);
  const have = items.filter((x) => x.have);
  const left = toBuy.filter((x) => x.aisle !== 'placard' && !done.has(x.food)).length;

  const share = () => Share.share({ title: 'Courses FITAIA', message: shoppingText(items, checked, extras) }).catch(() => {});

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Liste de courses" sub={meals ? meals + ' repas prévus · ' + left + ' article' + (left > 1 ? 's' : '') + ' à prendre' : 'Rien de prévu'} right={meals ? <FitButton small kind="secondary" label="Partager" accessibilityLabel="Partager la liste" onPress={share} /> : undefined} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <FitSegmentedControl label="Période" value={span} onChange={setSpan} options={[{ value: 3, label: '3 prochains jours' }, { value: 7, label: '7 jours' }]} />
        {!meals ? (
          <View style={[styles.emptyBox, { borderColor: t.line }]}>
            <Txt size={14} weight="semibold">Aucun repas prévu sur cette période</Txt>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>Prévois tes repas de la semaine : la liste se remplit toute seule, quantités comprises.</Txt>
            <FitButton small label="Prévoir ma semaine" onPress={() => router.push('/planning')} />
          </View>
        ) : (
          AISLES.map((a) => {
            const list = toBuy.filter((x) => x.aisle === a);
            if (!list.length) return null;
            return (
              <FitCard key={a} style={{ gap: 2 }} pad={12}>
                <Txt size={13} weight="bold" color={t.ink2} style={{ paddingBottom: 4 }}>{AISLE_LABEL[a]}</Txt>
                {list.map((x) => <Row key={x.food} item={x} done={done.has(x.food)} onToggle={() => usePlanner.getState().toggleChecked(x.food)} />)}
              </FitCard>
            );
          })
        )}
        {have.length ? (
          <FitCard style={{ gap: 2 }} pad={12}>
            <Txt size={13} weight="bold" color={t.ink2}>Déjà dans ton frigo</Txt>
            <Txt size={11} color={t.ink2} style={{ paddingBottom: 4 }}>D’après « Mon frigo ». Vérifie juste qu’il en reste assez.</Txt>
            {have.map((x) => <Row key={x.food} item={x} done={done.has(x.food)} onToggle={() => usePlanner.getState().toggleChecked(x.food)} />)}
          </FitCard>
        ) : null}

        <FitCard style={{ gap: 8 }} pad={12}>
          <Txt size={13} weight="bold" color={t.ink2}>En plus</Txt>
          {extras.map((e) => (
            <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Press haptic="light" accessibilityRole="checkbox" accessibilityState={{ checked: e.done }} accessibilityLabel={e.name} onPress={() => usePlanner.getState().toggleExtra(e.id)} style={[styles.row, { flex: 1 }]}>
                <View style={[styles.box, { borderColor: e.done ? V2.lime : t.line, backgroundColor: e.done ? V2.lime : 'transparent' }]}>{e.done ? <Txt size={13} weight="bold" color={V2.obsidian}>✓</Txt> : null}</View>
                <Txt size={14} weight="semibold" style={{ flex: 1, opacity: e.done ? 0.5 : 1, textDecorationLine: e.done ? 'line-through' : 'none' }}>{e.name}</Txt>
              </Press>
              <Press haptic="light" accessibilityLabel={'Supprimer ' + e.name} onPress={() => usePlanner.getState().removeExtra(e.id)} style={styles.del}><Txt size={13} color={t.ink2}>✕</Txt></Press>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <TextInput
              value={extra}
              onChangeText={setExtra}
              placeholder="Ex. : éponges, café"
              placeholderTextColor={t.ink2}
              accessibilityLabel="Article à ajouter"
              onSubmitEditing={() => { usePlanner.getState().addExtra(extra); setExtra(''); }}
              returnKeyType="done"
              style={[styles.input, { backgroundColor: t.bg, color: t.ink, borderColor: t.line, fontFamily: font.medium }]}
            />
            <FitButton small kind="secondary" label="Ajouter" disabled={!extra.trim()} onPress={() => { usePlanner.getState().addExtra(extra); setExtra(''); }} />
          </View>
        </FitCard>
        {checked.length || extras.some((e) => e.done) ? <FitButton kind="ghost" label="Tout décocher" onPress={() => { usePlanner.getState().uncheckAll(); useGame.getState().say('Liste remise à zéro', 'ok'); }} /> : null}
        <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Quantités pour les portions prévues, arrondies au-dessus. Féculents en poids cru à acheter.</Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  del: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 14 },
  emptyBox: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 20, padding: 18, alignItems: 'center', gap: 8 },
});
