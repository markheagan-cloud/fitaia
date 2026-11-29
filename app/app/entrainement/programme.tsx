/**
 * Éditeur de programme : créer de zéro ou modifier un programme à soi (nom, exercices, séries, répétitions visées,
 * supersets, ordre). `?id=` modifie un programme existant ; un programme FITAIA est d'abord copié pour rester intact.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, font, shadow } from '@/theme/tokens';
import { findRoutine, uid, useTraining, type RoutineItem } from '@/store/useTraining';
import { EQUIPMENT, MUSCLES, exerciseById, searchExercises, type Muscle } from '@/training/exercises';
import { LEVEL_LABEL, levelOf } from '@/training/guide';
import { Btn, StackHead } from '@/training/ui';
import { Chip, ChipRow } from '@/ui/kit';
import { FitBottomSheet } from '@/ui/fit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { useGame } from '@/store/useGame';
import { buzz } from '@/services/haptics';

function Stepper({ value, onChange, min, max, label, unit }: { value: number; onChange: (n: number) => void; min: number; max: number; label: string; unit: string }) {
  const t = useTheme();
  const btn = [styles.stepBtn, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }];
  return (
    <View style={styles.stepper} accessible accessibilityLabel={label + ' : ' + value} accessibilityRole="adjustable" accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => onChange(Math.max(min, Math.min(max, value + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}>
      <Press haptic="light" accessibilityLabel={'Moins, ' + label} onPress={() => onChange(Math.max(min, value - 1))} style={btn}><Txt size={16} weight="bold">−</Txt></Press>
      <View style={{ alignItems: 'center', minWidth: 44 }}>
        <Txt size={16} weight="bold" num>{String(value)}</Txt>
        <Txt size={10} color={t.ink2}>{unit}</Txt>
      </View>
      <Press haptic="light" accessibilityLabel={'Plus, ' + label} onPress={() => onChange(Math.min(max, value + 1))} style={btn}><Txt size={16} weight="bold">+</Txt></Press>
    </View>
  );
}

export default function Programme() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const routines = useTraining((s) => s.routines);
  const existing = id ? findRoutine(routines, String(id)) : undefined;
  const mine = !!existing && routines.some((r) => r.id === existing.id);
  const [name, setName] = useState(existing ? (mine ? existing.name : existing.name + ' (à moi)') : '');
  const [items, setItems] = useState<RoutineItem[]>(() => (existing ? existing.items.map((x) => ({ ...x, reps: x.reps ?? (exerciseById(x.exId)?.kind === 'duree' ? undefined : 10) })) : []));
  const [picker, setPicker] = useState(false);
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const found = useMemo(() => searchExercises(q, muscle), [q, muscle]);

  const patch = (i: number, p: Partial<RoutineItem>) => setItems(items.map((x, k) => (k === i ? { ...x, ...p } : x)));
  const move = (i: number, d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    setItems(n);
  };
  const linked = (i: number) => !!items[i]?.group && items[i].group === items[i + 1]?.group;
  const link = (i: number) => {
    if (!items[i + 1]) return;
    if (linked(i)) {
      const g = items[i].group;
      setItems(items.map((x, k) => (k > i && x.group === g ? { ...x, group: undefined } : k === i && !items.some((y, m) => m < i && y.group === g) ? { ...x, group: undefined } : x)));
    } else {
      const g = items[i].group ?? uid('g');
      setItems(items.map((x, k) => (k === i || k === i + 1 ? { ...x, group: g } : x)));
    }
  };
  const save = () => {
    const r = useTraining.getState().upsertRoutine({ id: mine ? existing?.id : undefined, name: name || 'Mon programme', items });
    if (!r) {
      useGame.getState().say('Ajoute au moins un exercice', 'bad');
      return;
    }
    buzz('success');
    useGame.getState().say('Programme enregistré', 'ok');
    router.back();
  };

  let letter = 0;
  const groupLetter = new Map<string, string>();
  for (const x of items) if (x.group && !groupLetter.has(x.group)) groupLetter.set(x.group, String.fromCharCode(65 + letter++));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title={mine ? 'Modifier le programme' : 'Nouveau programme'} sub={items.length + ' exercice' + (items.length > 1 ? 's' : '')} right={<Btn small label="Enregistrer" onPress={save} disabled={!items.length} />} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 40 }}>
        <TextInput
          value={name}
          onChangeText={(s) => setName(s.slice(0, 40))}
          placeholder="Nom du programme (ex. : Haut du corps)"
          placeholderTextColor={t.ink2}
          accessibilityLabel="Nom du programme"
          style={[styles.input, { backgroundColor: t.surf, color: t.ink, borderColor: t.line, fontFamily: font.semibold }]}
        />
        {items.length === 0 ? (
          <View style={[styles.empty, { borderColor: t.line }]}>
            <Txt size={14} weight="semibold">Aucun exercice pour l’instant</Txt>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>Ajoute tes exercices, règle les séries et les répétitions visées. Tu pourras tout changer pendant la séance.</Txt>
          </View>
        ) : null}
        {items.map((x, i) => {
          const ex = exerciseById(x.exId);
          if (!ex) return null;
          const g = x.group ? groupLetter.get(x.group) : undefined;
          return (
            <View key={x.exId + i} style={{ gap: 6 }}>
              <View style={[styles.card, { backgroundColor: t.surf }, shadow.card]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {g ? <View style={styles.ss}><Txt size={11} weight="bold" color={V2.obsidian}>{'SS ' + g}</Txt></View> : null}
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt size={15} weight="bold" numberOfLines={1}>{ex.name}</Txt>
                    <Txt size={12} color={t.ink2}>{MUSCLES[ex.muscle] + ' · ' + EQUIPMENT[ex.equipment]}</Txt>
                  </View>
                  <Press haptic="light" accessibilityLabel={'Retirer ' + ex.name} onPress={() => setItems(items.filter((_, k) => k !== i))} style={[styles.icon, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }]}>
                    <Txt size={14} weight="bold">✕</Txt>
                  </Press>
                </View>
                <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                  <Stepper label={'Séries, ' + ex.name} unit="séries" value={x.sets} min={1} max={10} onChange={(n) => patch(i, { sets: n })} />
                  {ex.kind !== 'duree' ? <Stepper label={'Répétitions visées, ' + ex.name} unit="reps" value={x.reps ?? 10} min={1} max={50} onChange={(n) => patch(i, { reps: n })} /> : null}
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {i > 0 ? <Btn small tone="ghost" label="Monter" onPress={() => move(i, -1)} /> : null}
                  {i < items.length - 1 ? <Btn small tone="ghost" label="Descendre" onPress={() => move(i, 1)} /> : null}
                </View>
              </View>
              {i < items.length - 1 ? (
                <Press haptic="light" accessibilityRole="switch" accessibilityState={{ checked: linked(i) }} accessibilityLabel={'Enchaîner en superset avec ' + (exerciseById(items[i + 1].exId)?.name ?? 'le suivant')} onPress={() => link(i)} style={[styles.link, { borderColor: linked(i) ? V2.lime : t.line, backgroundColor: linked(i) ? V2.lime : 'transparent' }]}>
                  <Txt size={12} weight="bold" color={linked(i) ? V2.obsidian : t.ink2}>{linked(i) ? 'Enchaînés en superset, sans repos entre les deux' : '+ Enchaîner en superset avec le suivant'}</Txt>
                </Press>
              ) : null}
            </View>
          );
        })}
        <Btn label="+ Ajouter un exercice" onPress={() => setPicker(true)} />
      </ScrollView>

      <FitBottomSheet visible={picker} onClose={() => setPicker(false)} title="Ajouter un exercice" sub={found.length + ' exercices'}>
        <TextInput value={q} onChangeText={setQ} placeholder="Rechercher" placeholderTextColor={t.ink2} accessibilityLabel="Rechercher un exercice" autoCorrect={false} style={[styles.input, { backgroundColor: t.surf, color: t.ink, borderColor: t.line, fontFamily: font.medium }]} />
        <ChipRow>
          <Chip small label="Tous" on={!muscle} onPress={() => setMuscle(null)} />
          {(Object.keys(MUSCLES) as Muscle[]).map((m) => <Chip small key={m} label={MUSCLES[m]} on={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />)}
        </ChipRow>
        {found.slice(0, 60).map((ex) => {
          const has = items.some((x) => x.exId === ex.id);
          return (
            <Press
              key={ex.id}
              haptic="light"
              accessibilityLabel={'Ajouter ' + ex.name}
              onPress={() => {
                setItems([...items, { exId: ex.id, sets: 3, ...(ex.kind === 'duree' ? {} : { reps: 10 }) }]);
                buzz('light');
                setPicker(false);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 }}
            >
              <View style={{ flex: 1 }}>
                <Txt size={14} weight="semibold" numberOfLines={1}>{ex.name}</Txt>
                <Txt size={12} color={t.ink2}>{MUSCLES[ex.muscle] + ' · ' + EQUIPMENT[ex.equipment] + ' · ' + LEVEL_LABEL[levelOf(ex.id)]}</Txt>
              </View>
              <Txt size={18} weight="bold" color={has ? t.ink2 : t.dark ? V2.lime : '#3F5600'}>{has ? '✓' : '+'}</Txt>
            </Press>
          );
        })}
      </FitBottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 20, padding: 18, alignItems: 'center', gap: 6 },
  card: { borderRadius: 20, padding: 12, gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  ss: { backgroundColor: V2.lime, borderRadius: 8, paddingHorizontal: 6, paddingVertical: 3 },
  link: { borderWidth: 1, borderStyle: 'dashed', borderRadius: 12, paddingVertical: 8, alignItems: 'center' },
});
