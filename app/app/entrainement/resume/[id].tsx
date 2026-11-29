/**
 * Résumé d'une séance (à la fin, ou depuis l'historique) : chiffres, records battus, détail série par série,
 * « Enregistrer comme programme » et suppression.
 */
import React, { useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, font, shadow } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { useGame } from '@/store/useGame';
import { MUSCLES, exerciseById } from '@/training/exercises';
import { RECORD_LABEL, fmtDuration, fmtMinutes, fmtNum, fmtVolume, recordsIn, sessionMinutes, sessionReps, sessionSets, sessionVolume } from '@/training/stats';
import { Btn, StackHead, Tile, longDate } from '@/training/ui';
import { SectionTitle } from '@/ui/kit';
import { Txt, Display } from '@/components/Txt';

export default function Resume() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id, fin } = useLocalSearchParams<{ id: string; fin?: string }>();
  const sessions = useTraining((s) => s.sessions);
  const routines = useTraining((s) => s.routines);
  const s = sessions.find((x) => x.id === id);
  const [name, setName] = useState(s?.name ?? '');
  const [saved, setSaved] = useState(false);
  const [ask, setAsk] = useState(false);
  if (!s) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <StackHead title="Séance" />
        <Txt size={14} color={t.ink2} style={{ padding: 20 }}>Cette séance a été supprimée.</Txt>
      </View>
    );
  }
  const justDone = fin === '1';
  const before = sessions.filter((x) => x.startedAt < s.startedAt);
  const prs = recordsIn(s, before);
  const alreadyRoutine = saved || routines.some((r) => r.name === name.trim());
  const back = () => (justDone ? router.replace('/entrainement') : router.back());

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title={justDone ? 'Séance terminée' : s.name} sub={longDate(s.startedAt)} close={justDone} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 40 }}>
        <Animated.View entering={FadeInDown.duration(320)} style={[styles.hero, shadow.lg]}>
          {justDone ? <Display size={24} color={V2.lime}>Bien joué.</Display> : null}
          <Txt size={13} color={V2.grey}>{s.name + ' · ' + s.exercises.length + ' exercice' + (s.exercises.length > 1 ? 's' : '')}</Txt>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile dark value={fmtMinutes(sessionMinutes(s))} label="Durée" accent={V2.lime} />
            <Tile dark value={fmtVolume(sessionVolume(s))} label="Volume" />
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile dark value={String(sessionSets(s))} label="Séries" />
            <Tile dark value={String(sessionReps(s))} label="Répétitions" />
            <Tile dark value={String(prs.length)} label={'Record' + (prs.length > 1 ? 's' : '')} accent={prs.length ? V2.gold : undefined} />
          </View>
        </Animated.View>

        {prs.length ? (
          <>
            <SectionTitle title="Records battus" color={t.dark ? V2.gold : '#9A6500'} />
            <View style={[styles.box, { backgroundColor: t.surf }, shadow.card]}>
              {prs.map((p, i) => (
                <View key={p.exId + p.type} style={[styles.line, i > 0 && { borderTopWidth: 1, borderTopColor: t.line }]}>
                  <Txt size={16} color={V2.gold}>★</Txt>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Txt size={14} weight="semibold" numberOfLines={1}>{exerciseById(p.exId)?.name}</Txt>
                    <Txt size={12} color={t.ink2}>{RECORD_LABEL[p.type]}</Txt>
                  </View>
                  <Txt size={14} weight="bold" num>{fmtNum(p.previous) + ' → ' + fmtNum(p.value) + (p.type === 'sec' ? ' s' : p.type === 'reps' ? '' : ' kg')}</Txt>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <SectionTitle title="Détail" color={t.dark ? V2.lime : '#3F5600'} />
        {s.exercises.map((x, i) => {
          const ex = exerciseById(x.exId);
          let n = 0;
          return (
            <View key={i} style={[styles.box, { backgroundColor: t.surf }, shadow.card]}>
              <View>
                <Txt size={15} weight="bold" color={t.dark ? V2.lime : '#3F5600'}>{ex?.name ?? 'Exercice'}</Txt>
                {ex ? <Txt size={12} color={t.ink2}>{MUSCLES[ex.muscle]}</Txt> : null}
              </View>
              {x.sets.map((st) => {
                const warm = st.type === 'echauffement';
                if (!warm) n++;
                const txt = ex?.kind === 'duree' ? fmtDuration(st.sec ?? 0) : (st.kg ? (ex?.kind === 'poids_corps' ? '+' : '') + fmtNum(st.kg) + ' kg × ' : '') + (st.reps ?? 0) + (st.kg ? '' : ' reps');
                return (
                  <View key={st.id} style={{ flexDirection: 'row', gap: 10 }}>
                    <Txt size={13} weight="bold" color={warm ? V2.gold : t.ink2} style={{ width: 22 }}>{warm ? 'É' : String(n)}</Txt>
                    <Txt size={14} num>{txt}</Txt>
                  </View>
                );
              })}
            </View>
          );
        })}

        <SectionTitle title="Refaire cette séance" color={t.dark ? V2.lime : '#3F5600'} />
        <View style={[styles.box, { backgroundColor: t.surf }, shadow.card]}>
          {alreadyRoutine ? (
            <Txt size={13} color={t.ink2}>{'Enregistré dans tes programmes : « ' + (name.trim() || s.name) + ' ». Lance-le depuis Entraînement, tes charges de cette séance seront proposées.'}</Txt>
          ) : (
            <>
              <Txt size={13} color={t.ink2}>Garde ces exercices comme programme : la prochaine fois, un geste suffit pour la relancer.</Txt>
              <TextInput value={name} onChangeText={setName} placeholder="Nom du programme" placeholderTextColor={t.ink2} accessibilityLabel="Nom du programme" style={[styles.input, { color: t.ink, borderColor: t.line, fontFamily: font.medium }]} />
              <Btn
                label="Enregistrer comme programme"
                onPress={() => {
                  const r = useTraining.getState().saveRoutine(name, s.id);
                  if (r) {
                    setSaved(true);
                    useGame.getState().say('Programme « ' + r.name + ' » enregistré', 'ok');
                  }
                }}
              />
            </>
          )}
        </View>

        <Btn tone="ghost" label={justDone ? 'Terminé' : 'Retour'} onPress={back} />
        {ask ? (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1 }}><Btn tone="ghost" label="Garder" onPress={() => setAsk(false)} /></View>
            <View style={{ flex: 1 }}>
              <Btn tone="danger" label="Supprimer" onPress={() => { useTraining.getState().deleteSession(s.id); router.replace('/entrainement'); }} />
            </View>
          </View>
        ) : (
          <Btn tone="danger" label="Supprimer cette séance" onPress={() => setAsk(true)} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: V2.obsidian, borderRadius: 26, padding: 12, gap: 8 },
  box: { borderRadius: 20, padding: 12, gap: 8 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  input: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
});
