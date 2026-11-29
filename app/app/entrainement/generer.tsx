/**
 * Générateur de programme (module 06) : 5 réponses → une semaine type (un programme par séance), à relire puis
 * enregistrer dans « Mes programmes ». Tout reste modifiable ensuite dans l'éditeur.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2 } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { useGame } from '@/store/useGame';
import { exerciseById } from '@/training/exercises';
import { GOAL_LABEL, GEAR_LABEL, estimateMinutes, generatePlan, type GenInput, type Goal, type Gear } from '@/training/generator';
import type { Level } from '@/training/guide';
import { Btn, StackHead } from '@/training/ui';
import { FitCard, FitSegmentedControl } from '@/ui/fit';
import { Txt } from '@/components/Txt';

const SHORT_GOALS: { value: Goal; label: string }[] = [{ value: 'muscle', label: 'Muscle' }, { value: 'force', label: 'Force' }, { value: 'forme', label: 'Forme' }, { value: 'perte', label: 'Perte' }];

export default function Generer() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const profile = useGame((s) => s.profile);
  const done = useTraining((s) => s.sessions).filter((s) => s.endedAt).length;
  const [goal, setGoal] = useState<Goal>(profile.targetKg < profile.startKg - 0.5 ? 'perte' : profile.targetKg > profile.startKg + 0.5 ? 'muscle' : 'forme');
  const [days, setDays] = useState<GenInput['days']>(3);
  const [minutes, setMinutes] = useState<GenInput['minutes']>(45);
  const [gear, setGear] = useState<Gear>('salle');
  const [level, setLevel] = useState<Level>(done >= 24 ? 2 : 1);
  const plan = useMemo(() => generatePlan({ goal, days, minutes, gear, level }), [goal, days, minutes, gear, level]);

  const save = () => {
    const st = useTraining.getState();
    let n = 0;
    // enregistrés du dernier au premier : chaque nouveau programme passe en tête de liste, le jour 1 se retrouve donc en haut
    for (const d of [...plan.days].reverse()) if (st.upsertRoutine({ name: d.name + ' · ' + SHORT_GOALS.find((g) => g.value === goal)!.label, items: d.items, note: d.sub })) n++;
    useGame.getState().say(n + ' programme' + (n > 1 ? 's' : '') + ' ajouté' + (n > 1 ? 's' : '') + ' à tes programmes', 'ok');
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Générer mon programme" sub="5 questions, une semaine type" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <Q label="Ton objectif">
          <FitSegmentedControl label="Objectif" value={goal} onChange={setGoal} options={SHORT_GOALS} />
        </Q>
        <Q label="Séances par semaine">
          <FitSegmentedControl label="Séances par semaine" value={days} onChange={setDays} options={([2, 3, 4, 5] as const).map((d) => ({ value: d, label: d + ' jours' }))} />
        </Q>
        <Q label="Durée d’une séance">
          <FitSegmentedControl label="Durée" value={minutes} onChange={setMinutes} options={([30, 45, 60] as const).map((m) => ({ value: m, label: m + ' min' }))} />
        </Q>
        <Q label="Ton matériel">
          <FitSegmentedControl label="Matériel" value={gear} onChange={setGear} options={(['salle', 'halteres', 'maison'] as Gear[]).map((g) => ({ value: g, label: GEAR_LABEL[g] }))} />
        </Q>
        <Q label="Ton niveau">
          <FitSegmentedControl label="Niveau" value={level} onChange={setLevel} options={[{ value: 1 as Level, label: 'Débutant' }, { value: 2 as Level, label: 'Confirmé' }, { value: 3 as Level, label: 'Avancé' }]} />
        </Q>

        <View style={{ gap: 2, paddingTop: 6 }}>
          <Txt size={17} weight="bold">Ta semaine type</Txt>
          <Txt size={13} color={t.ink2}>{plan.split + ' · ' + GOAL_LABEL[goal].toLowerCase()}</Txt>
        </View>
        {plan.days.map((d) => (
          <FitCard key={d.name + d.sub} pad={14} style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
              <Txt size={15} weight="bold" style={{ flexShrink: 1 }}>{d.name}</Txt>
              <Txt size={12} color={t.ink2}>{'≈ ' + estimateMinutes(d, goal) + ' min'}</Txt>
            </View>
            {d.items.map((x, i) => {
              const ex = exerciseById(x.exId);
              const linked = x.group && (d.items[i + 1]?.group === x.group || d.items[i - 1]?.group === x.group);
              return (
                <View key={x.exId} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: linked ? V2.lime : 'transparent' }} />
                  <Txt size={14} style={{ flex: 1 }} numberOfLines={1}>{ex?.name ?? x.exId}</Txt>
                  <Txt size={13} num color={t.ink2}>{x.sets + ' × ' + (x.reps ?? (ex?.kind === 'duree' ? '30 s' : ''))}</Txt>
                </View>
              );
            })}
            {d.items.some((x) => x.group) ? <Txt size={11} color={t.ink2}>Trait vert : exercices enchaînés en superset.</Txt> : null}
          </FitCard>
        ))}
        {plan.notes.map((n) => <Txt key={n} size={12.5} lineHeight={18} color={t.ink2}>{n}</Txt>)}
        <Btn label={'Enregistrer ' + (plan.days.length > 1 ? 'les ' + plan.days.length + ' programmes' : 'le programme')} onPress={save} />
        <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Repères généraux d’entraînement, pas un avis médical. Tu pourras tout modifier ensuite.</Txt>
      </ScrollView>
    </View>
  );
}

function Q({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Txt size={13} weight="semibold">{label}</Txt>
      {children}
    </View>
  );
}
