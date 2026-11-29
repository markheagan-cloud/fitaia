/**
 * Liste des exercices : recherche, filtre par muscle. En mode « choisir » (depuis une séance), toucher un exercice
 * l'ajoute à la séance ; sinon on ouvre sa page de progression.
 */
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, font } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { EQUIPMENT, MUSCLES, searchExercises, type Equipment, type Muscle } from '@/training/exercises';
import { LEVEL_LABEL, levelOf, type Level } from '@/training/guide';
import { topExercises } from '@/training/stats';
import { StackHead } from '@/training/ui';
import { Chip, ChipRow } from '@/ui/kit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { buzz } from '@/services/haptics';
import { useGame } from '@/store/useGame';

export default function Exercices() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const picking = pick === '1';
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState<Muscle | null>(null);
  const [equip, setEquip] = useState<Equipment | null>(null);
  const [level, setLevel] = useState<Level | null>(null);
  const sessions = useTraining((s) => s.sessions);
  const activeEx = useTraining((s) => s.active?.exercises);
  const inSession = useMemo(() => (activeEx ?? []).map((x) => x.exId), [activeEx]);
  const times = useMemo(() => new Map(topExercises(sessions, 999).map((x) => [x.exId, x.times])), [sessions]);
  const list = useMemo(() => {
    const r = searchExercises(q, muscle).filter((x) => (!equip || x.equipment === equip) && (!level || levelOf(x.id) === level));
    // déjà pratiqués d'abord quand on ne cherche rien
    return q ? r : [...r].sort((a, b) => (times.get(b.id) ?? 0) - (times.get(a.id) ?? 0));
  }, [q, muscle, equip, level, times]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title={picking ? 'Ajouter un exercice' : 'Exercices'} sub={list.length + ' exercice' + (list.length > 1 ? 's' : '')} close={picking} />
      <View style={{ paddingHorizontal: 16, paddingTop: 12, gap: 10 }}>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Rechercher : développé, curl, squat…"
          placeholderTextColor={t.ink2}
          accessibilityLabel="Rechercher un exercice"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[styles.search, { backgroundColor: t.surf, color: t.ink, borderColor: t.line, fontFamily: font.medium }]}
        />
        <ChipRow>
          <Chip small label="Tous" on={!muscle} onPress={() => setMuscle(null)} />
          {(Object.keys(MUSCLES) as Muscle[]).map((m) => (
            <Chip small key={m} label={MUSCLES[m]} on={muscle === m} onPress={() => setMuscle(muscle === m ? null : m)} />
          ))}
        </ChipRow>
        <ChipRow>
          <Chip small label="Tout matériel" on={!equip} onPress={() => setEquip(null)} />
          {(Object.keys(EQUIPMENT) as Equipment[]).map((m) => (
            <Chip small key={m} label={EQUIPMENT[m]} on={equip === m} onPress={() => setEquip(equip === m ? null : m)} />
          ))}
          {([1, 2, 3] as Level[]).map((l) => (
            <Chip small key={'l' + l} label={LEVEL_LABEL[l]} on={level === l} onPress={() => setLevel(level === l ? null : l)} />
          ))}
        </ChipRow>
      </View>
      <FlatList
        data={list}
        keyExtractor={(x) => x.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.line }} />}
        ListEmptyComponent={<Txt size={14} color={t.ink2} style={{ textAlign: 'center', paddingTop: 30 }}>Aucun exercice ne correspond.</Txt>}
        renderItem={({ item }) => {
          const n = times.get(item.id) ?? 0;
          const already = inSession.includes(item.id);
          return (
            <Press
              haptic="none"
              pressScale={0.98}
              accessibilityLabel={(picking ? 'Ajouter ' : 'Voir ') + item.name}
              onPress={() => {
                if (picking) {
                  useTraining.getState().addExercise(item.id);
                  buzz('light');
                  useGame.getState().say(item.name + ' ajouté', 'ok');
                  router.back();
                } else router.push({ pathname: '/entrainement/exercice/[id]', params: { id: item.id } });
              }}
              style={styles.row}
            >
              <View style={[styles.badge, { backgroundColor: t.dark ? V2.graphite2 : '#E3E6EB' }]}>
                <Txt size={12} weight="bold" color={t.dark ? V2.lime : '#3F5600'}>{MUSCLES[item.muscle].slice(0, 3).toUpperCase()}</Txt>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={15} weight="semibold" numberOfLines={1}>{item.name}</Txt>
                <Txt size={12} color={t.ink2} numberOfLines={1}>{MUSCLES[item.muscle] + ' · ' + EQUIPMENT[item.equipment] + ' · ' + LEVEL_LABEL[levelOf(item.id)] + (n ? ' · fait ' + n + ' fois' : '')}</Txt>
              </View>
              {picking ? (
                <Txt size={20} weight="bold" color={already ? t.ink2 : t.dark ? V2.lime : '#3F5600'}>{already ? '✓' : '+'}</Txt>
              ) : (
                <Txt size={18} color={t.ink2}>›</Txt>
              )}
            </Press>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  search: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  badge: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
