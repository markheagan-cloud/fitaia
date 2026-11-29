/** Une leçon : texte court, point clé, source, mini-quiz corrigé tout de suite, puis « J'ai lu » vers la suivante. */
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, vivid } from '@/theme/tokens';
import { useLearn } from '@/store/useLearn';
import { THEME_LABEL, lessonById, nextLesson, quizScore } from '@/learn/lessons';
import { StackHead } from '@/training/ui';
import { FitButton, FitCard, FitEmptyState } from '@/ui/fit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { buzz } from '@/services/haptics';

export default function Lecon() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const lesson = lessonById(String(id));
  const accent = vivid(t).turquoise;
  const read = useLearn((s) => s.read);
  const picked = useLearn((s) => (lesson ? s.answers[lesson.id] : undefined)) ?? [];
  const { answer, retry, markRead } = useLearn.getState();

  if (!lesson) {
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <StackHead title="Apprendre" />
        <View style={{ padding: 16 }}><FitEmptyState title="Leçon introuvable" line="Cette leçon n’existe plus dans cette version de FITAIA." action="Voir les leçons" onAction={() => router.replace('/apprendre' as never)} /></View>
      </View>
    );
  }
  const done = read.includes(lesson.id);
  const sc = quizScore(lesson, picked);
  const after = nextLesson(done ? read : [...read, lesson.id]);
  const good = t.dark ? V2.lime : '#4F6B00';
  const bad = t.dark ? '#FF8A7E' : '#C0392B';

  const finish = () => {
    if (!done) { markRead(lesson.id); buzz('success'); }
    if (after) router.replace(('/apprendre/' + after.id) as never);
    else router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title={THEME_LABEL[lesson.theme]} sub={lesson.minutes + ' min de lecture'} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }}>
        <Txt size={22} weight="bold" lineHeight={28} accessibilityRole="header">{lesson.title}</Txt>
        {lesson.body.map((p, i) => <Txt key={i} size={15} lineHeight={22}>{p}</Txt>)}

        <View style={[styles.key, { borderColor: accent, backgroundColor: t.surf }]}>
          <Txt size={11} weight="bold" color={accent} style={{ letterSpacing: 0.6 }}>À RETENIR</Txt>
          <Txt size={15} weight="semibold" lineHeight={21}>{lesson.keyPoint}</Txt>
        </View>
        <Txt size={12} color={t.ink2} lineHeight={17}>Source : {lesson.source}</Txt>

        <Txt size={17} weight="bold" style={{ marginTop: 6 }}>Vérifie que c’est clair</Txt>
        {lesson.quiz.map((qz, qi) => {
          const p = picked[qi];
          const answered = p != null;
          return (
            <FitCard key={qi} style={{ gap: 8 }}>
              <Txt size={14.5} weight="semibold" lineHeight={20}>{qz.q}</Txt>
              {qz.options.map((o, oi) => {
                const isRight = oi === qz.answer;
                const chosen = p === oi;
                const border = answered && isRight ? good : answered && chosen ? bad : t.line;
                return (
                  <Press
                    key={oi}
                    disabled={answered}
                    haptic="none"
                    onPress={() => { answer(lesson.id, qi, oi); buzz(isRight ? 'success' : 'warning'); }}
                    accessibilityRole="button"
                    accessibilityState={{ disabled: answered, selected: chosen }}
                    accessibilityLabel={o + (answered ? (isRight ? ', bonne réponse' : chosen ? ', ta réponse, incorrecte' : '') : '')}
                    style={[styles.option, { borderColor: border, borderWidth: answered && (isRight || chosen) ? 2 : 1 }]}
                  >
                    <Txt size={14} style={{ flex: 1 }}>{o}</Txt>
                    {answered && isRight ? <Txt size={14} weight="bold" color={good}>✓</Txt> : answered && chosen ? <Txt size={14} weight="bold" color={bad}>✗</Txt> : null}
                  </Press>
                );
              })}
              {answered ? <Txt size={13} lineHeight={18} color={p === qz.answer ? good : t.ink2}>{p === qz.answer ? 'Bien vu. ' : 'Pas tout à fait. '}{qz.why}</Txt> : null}
            </FitCard>
          );
        })}
        {sc.answered === sc.total ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Txt size={14} weight="semibold">{sc.right}/{sc.total} bonne{sc.right > 1 ? 's' : ''} réponse{sc.right > 1 ? 's' : ''}</Txt>
            <Press onPress={() => retry(lesson.id)} accessibilityRole="button" style={{ padding: 8 }}><Txt size={13} weight="semibold" color={accent}>Refaire le quiz</Txt></Press>
          </View>
        ) : null}

        <FitButton label={done ? (after ? 'Leçon suivante' : 'Retour aux leçons') : after ? 'J’ai lu, leçon suivante' : 'J’ai lu, terminer le parcours'} onPress={finish} style={{ marginTop: 6 }} />
        {after ? <Txt size={12} color={t.ink2} style={{ textAlign: 'center' }}>Ensuite : {after.title}</Txt> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  key: { borderLeftWidth: 4, borderRadius: 14, padding: 14, gap: 4 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 },
});
