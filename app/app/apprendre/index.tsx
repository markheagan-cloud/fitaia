/**
 * Apprendre (FITAIA 2.0, module 16) : parcours de leçons courtes avec source, avancement par thème et glossaire
 * cherchable. Contenu dans src/learn/lessons.ts. Rien à gagner ici : on lit pour comprendre, pas pour des points.
 */
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { font, vivid } from '@/theme/tokens';
import { useLearn } from '@/store/useLearn';
import { GLOSSARY, LESSONS, THEME_LABEL, THEMES, nextLesson, quizScore, searchGlossary, themeProgress } from '@/learn/lessons';
import { StackHead } from '@/training/ui';
import { FitBar, FitCard, FitButton } from '@/ui/fit';
import { Chip, ChipRow } from '@/ui/kit';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';

export default function Apprendre() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const accent = vivid(t).turquoise;
  const read = useLearn((s) => s.read);
  const answers = useLearn((s) => s.answers);
  const next = nextLesson(read);
  const progress = themeProgress(read);
  const doneCount = LESSONS.filter((l) => read.includes(l.id)).length;
  const [theme, setTheme] = useState<(typeof THEMES)[number] | null>(null);
  const [q, setQ] = useState('');
  const [allTerms, setAllTerms] = useState(false);
  const terms = useMemo(() => searchGlossary(q), [q]);
  const shown = q.trim() || allTerms ? terms : terms.slice(0, 6);
  const lessons = theme ? LESSONS.filter((l) => l.theme === theme) : LESSONS;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <StackHead title="Apprendre" sub={doneCount + ' leçon' + (doneCount > 1 ? 's' : '') + ' lue' + (doneCount > 1 ? 's' : '') + ' sur ' + LESSONS.length} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 40 }} keyboardShouldPersistTaps="handled">
        {next ? (
          <FitCard style={{ gap: 8 }}>
            <Txt size={11} weight="bold" color={accent} style={{ letterSpacing: 0.6 }}>À LIRE ENSUITE · {THEME_LABEL[next.theme].toUpperCase()}</Txt>
            <Txt size={18} weight="bold" lineHeight={23}>{next.title}</Txt>
            <Txt size={13} color={t.ink2}>{next.minutes} min de lecture · {next.quiz.length} question{next.quiz.length > 1 ? 's' : ''}</Txt>
            <FitButton label="Lire" onPress={() => router.push(('/apprendre/' + next.id) as never)} style={{ marginTop: 4 }} accessibilityLabel={'Lire : ' + next.title} />
          </FitCard>
        ) : (
          <FitCard style={{ gap: 6 }}>
            <Txt size={16} weight="bold">Tout le parcours est lu</Txt>
            <Txt size={13} color={t.ink2} lineHeight={18}>Les {LESSONS.length} leçons sont lues. Tu peux les relire et refaire leurs quiz quand tu veux.</Txt>
          </FitCard>
        )}

        <FitCard style={{ gap: 10 }}>
          {progress.map((p) => (
            <View key={p.theme} style={{ gap: 5 }} accessible accessibilityLabel={p.label + ' : ' + p.done + ' leçons lues sur ' + p.total}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Txt size={13.5} weight="semibold">{p.label}</Txt>
                <Txt size={13} num color={t.ink2}>{p.done}/{p.total}</Txt>
              </View>
              <FitBar pct={p.total ? p.done / p.total : 0} color={accent} />
            </View>
          ))}
        </FitCard>

        <Txt size={17} weight="bold" style={{ marginTop: 4 }}>Leçons</Txt>
        <ChipRow>
          <Chip small label="Toutes" on={!theme} onPress={() => setTheme(null)} />
          {THEMES.map((th) => <Chip small key={th} label={THEME_LABEL[th]} on={theme === th} onPress={() => setTheme(theme === th ? null : th)} />)}
        </ChipRow>
        <FitCard pad={0} style={{ overflow: 'hidden' }}>
          {lessons.map((l, i) => {
            const done = read.includes(l.id);
            const sc = quizScore(l, answers[l.id] ?? []);
            const right = done ? (sc.answered === sc.total ? 'Quiz ' + sc.right + '/' + sc.total : 'Lue') : l.minutes + ' min';
            return (
              <Press key={l.id} onPress={() => router.push(('/apprendre/' + l.id) as never)} pressScale={0.99} accessibilityLabel={l.title + ', ' + THEME_LABEL[l.theme] + (done ? ', lue' : ', ' + l.minutes + ' minutes')} style={[styles.row, i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: t.line }]}>
                <View style={[styles.dot, { borderColor: done ? accent : t.line, backgroundColor: done ? accent : 'transparent' }]}>{done ? <Txt size={11} weight="bold" color={t.dark ? '#08120F' : '#FFFFFF'}>✓</Txt> : null}</View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt size={14.5} weight="semibold" lineHeight={19}>{l.title}</Txt>
                  <Txt size={12} color={t.ink2}>{THEME_LABEL[l.theme]}</Txt>
                </View>
                <Txt size={12} color={t.ink2} num>{right}</Txt>
              </Press>
            );
          })}
        </FitCard>

        <Txt size={17} weight="bold" style={{ marginTop: 4 }}>Glossaire</Txt>
        <TextInput
          value={q}
          onChangeText={setQ}
          placeholder="Chercher un mot : RPE, macros, volume…"
          placeholderTextColor={t.ink2}
          accessibilityLabel="Chercher dans le glossaire"
          autoCorrect={false}
          clearButtonMode="while-editing"
          style={[styles.search, { backgroundColor: t.surf, color: t.ink, borderColor: t.line, fontFamily: font.medium }]}
        />
        <FitCard style={{ gap: 12 }}>
          {shown.length ? shown.map((g) => (
            <View key={g.term} style={{ gap: 2 }}>
              <Txt size={14} weight="bold">{g.term}</Txt>
              <Txt size={13} lineHeight={18} color={t.ink2}>{g.def}</Txt>
            </View>
          )) : <Txt size={13} color={t.ink2}>Aucun mot ne correspond à « {q.trim()} ».</Txt>}
          {!q.trim() && !allTerms ? (
            <Press onPress={() => setAllTerms(true)} accessibilityRole="button" style={{ paddingVertical: 4 }}>
              <Txt size={13} weight="semibold" color={accent}>Voir les {GLOSSARY.length} mots</Txt>
            </Press>
          ) : null}
        </FitCard>

        <Txt size={11.5} color={t.ink2} lineHeight={16}>Repères généraux pour adultes en bonne santé, tirés de sources publiques citées dans chaque leçon. Ce n’est pas un avis médical : en cas de maladie, de grossesse ou de douleur, demande à un professionnel de santé.</Txt>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  search: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15 },
});
