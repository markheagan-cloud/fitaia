/**
 * Séance en cours : chrono, exercices, séries (kg × reps, poids du corps ou durée) avec la colonne « Avant » de la
 * dernière fois, validation d'une série d'un geste, minuteur de repos, badge Record au moment où il tombe.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, font, shadow } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { useGame } from '@/store/useGame';
import { useCelebrate } from '@/fx/celebrate';
import { useEco } from '@/store/useEco';
import { sessionEarnsPoints } from '@/progress/lab';
import { buzz } from '@/services/haptics';
import { EQUIPMENT, MUSCLES, exerciseById, type ExKind } from '@/training/exercises';
import { RECORD_LABEL, fmtDuration, fmtNum, fmtVolume, isSetRecord, parseNum, previousSets, recordsIn, sessionSets, sessionVolume, suggestNext, type WSet } from '@/training/stats';
import { Alternatives, GuideCard } from '@/training/GuideCard';
import { Btn, StackHead, Tile, useNow } from '@/training/ui';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { CheckIcon } from '@/components/Icons';

const clock = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(s).padStart(2, '0');
};

/** Case de saisie : garde le texte tapé (« 62, ») et envoie le nombre au carnet. */
function NumCell({ value, hint, onChange, label, done, decimal }: { value: number | null; hint: number | null | undefined; onChange: (n: number | null) => void; label: string; done: boolean; decimal?: boolean }) {
  const t = useTheme();
  const [txt, setTxt] = useState(value === null ? '' : fmtNum(value));
  const [seen, setSeen] = useState(value);
  // valeur changée ailleurs (validation qui reprend la valeur proposée) : on met le texte à jour
  if (seen !== value) {
    setSeen(value);
    if (parseNum(txt) !== value) setTxt(value === null ? '' : fmtNum(value));
  }
  return (
    <TextInput
      accessibilityLabel={label}
      value={txt}
      onChangeText={(s) => {
        const clean = s.replace(/[^0-9,.]/g, '').slice(0, 6);
        setTxt(clean);
        onChange(parseNum(clean));
      }}
      placeholder={hint !== null && hint !== undefined ? fmtNum(hint) : '–'}
      placeholderTextColor={t.dark ? '#5E6573' : '#A4AAB4'}
      keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
      selectTextOnFocus
      maxFontSizeMultiplier={1.2}
      style={[styles.cell, { color: done ? V2.obsidian : t.ink, backgroundColor: done ? 'transparent' : t.dark ? V2.graphite2 : '#EEF0F3', fontFamily: font.bold }]}
    />
  );
}

function prevLabel(p: WSet | undefined, kind: ExKind): string {
  if (!p) return '–';
  if (kind === 'duree') return p.sec ? fmtDuration(p.sec) : '–';
  if (kind === 'poids_corps') return (p.kg ? '+' + fmtNum(p.kg) + ' kg × ' : '') + (p.reps ?? 0);
  return fmtNum(p.kg ?? 0) + ' kg × ' + (p.reps ?? 0);
}

function ExerciseCard({ i }: { i: number }) {
  const t = useTheme();
  const router = useRouter();
  const x = useTraining((s) => s.active?.exercises[i]);
  const sessions = useTraining((s) => s.sessions);
  const activeId = useTraining((s) => s.active?.id);
  const count = useTraining((s) => s.active?.exercises.length ?? 0);
  const { addSet, updateSet, toggleSet, cycleType, removeSet, removeExercise, moveExercise, replaceExercise, toggleSuperset, toggleRpe } = useTraining.getState();
  const [menu, setMenu] = useState(false);
  const [panel, setPanel] = useState<null | 'swap' | 'guide'>(null);
  const groups = useTraining((s) => s.active?.exercises.map((e) => e.group ?? '').join('|') ?? '');
  const nextGroup = useTraining((s) => s.active?.exercises[i + 1]?.group);
  const prev = useMemo(() => (x ? previousSets(sessions, x.exId, activeId) : []), [sessions, x?.exId, activeId]); // eslint-disable-line react-hooks/exhaustive-deps
  const exInfo = x ? exerciseById(x.exId) : undefined;
  const sug = useMemo(() => (x && exInfo ? suggestNext(sessions, x.exId, exInfo.kind, exInfo.equipment, activeId) : null), [sessions, x?.exId, activeId]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!x) return null;
  const ex = exerciseById(x.exId);
  if (!ex) return null;
  const kind = ex.kind;
  // lettre du superset (A, B…) dans l'ordre d'apparition
  const order = [...new Set(groups.split('|').filter(Boolean))];
  const letter = x.group ? String.fromCharCode(65 + order.indexOf(x.group)) : null;
  const linkedNext = !!x.group && x.group === nextGroup;
  let n = 0;
  const weightLabel = kind === 'poids_corps' ? '+kg' : 'kg';
  return (
    <View style={[styles.card, { backgroundColor: t.surf }, shadow.card]}>
      <View style={styles.cardHead}>
        <Press haptic="none" pressScale={0.98} onPress={() => router.push({ pathname: '/entrainement/exercice/[id]', params: { id: x.exId } })} style={{ flex: 1, minWidth: 0 }} accessibilityLabel={'Progression : ' + ex.name}>
          {letter ? <View style={styles.ss}><Txt size={10} weight="bold" color={V2.obsidian}>{'SUPERSET ' + letter}</Txt></View> : null}
          <Txt size={16} weight="bold" color={t.dark ? V2.lime : '#3F5600'} numberOfLines={2}>{ex.name}</Txt>
          <Txt size={12} color={t.ink2}>{MUSCLES[ex.muscle] + ' · ' + EQUIPMENT[ex.equipment]}</Txt>
        </Press>
        <Press accessibilityLabel={'Options : ' + ex.name} onPress={() => setMenu(!menu)} style={[styles.more, { backgroundColor: menu ? V2.lime : t.dark ? V2.graphite2 : '#EEF0F3' }]}>
          <Txt size={16} weight="bold" color={menu ? V2.obsidian : t.ink} lineHeight={18}>•••</Txt>
        </Press>
      </View>
      {menu ? (
        <Animated.View entering={FadeIn.duration(160)} style={styles.menu}>
          {i > 0 ? <Btn small tone="ghost" label="Monter" onPress={() => moveExercise(i, -1)} /> : null}
          {i < count - 1 ? <Btn small tone="ghost" label="Descendre" onPress={() => moveExercise(i, 1)} /> : null}
          <Btn small tone="ghost" label="Remplacer" onPress={() => setPanel(panel === 'swap' ? null : 'swap')} />
          <Btn small tone="ghost" label="Technique" onPress={() => setPanel(panel === 'guide' ? null : 'guide')} />
          {i < count - 1 ? <Btn small tone="ghost" label={linkedNext ? 'Défaire le superset' : 'Superset avec le suivant'} onPress={() => toggleSuperset(i)} /> : null}
          <Btn small tone="ghost" label={x.rpe ? 'Masquer le RPE' : 'Noter le RPE'} onPress={() => toggleRpe(i)} />
          <Btn small tone="danger" label="Retirer l’exercice" onPress={() => { setMenu(false); removeExercise(i); }} />
        </Animated.View>
      ) : null}
      {menu && panel === 'swap' ? <Alternatives exId={x.exId} label="Remplacer par" onPick={(id) => { replaceExercise(i, id); setPanel(null); setMenu(false); buzz('light'); }} /> : null}
      {menu && panel === 'guide' ? <GuideCard exId={x.exId} /> : null}
      {sug ? <Txt size={12} color={t.ink2} style={{ paddingHorizontal: 2 }}>{'Suggestion : ' + sug.why}</Txt> : null}

      <View style={styles.rowHead}>
        <Txt size={11} weight="bold" color={t.ink2} style={styles.cSet}>SÉRIE</Txt>
        <Txt size={11} weight="bold" color={t.ink2} style={styles.cPrev}>AVANT</Txt>
        {kind === 'duree' ? (
          <Txt size={11} weight="bold" color={t.ink2} style={[styles.cIn, { flex: 2.1 }]}>SECONDES</Txt>
        ) : (
          <>
            <Txt size={11} weight="bold" color={t.ink2} style={styles.cIn}>{weightLabel.toUpperCase()}</Txt>
            <Txt size={11} weight="bold" color={t.ink2} style={styles.cIn}>REPS</Txt>
          </>
        )}
        {x.rpe ? <Txt size={11} weight="bold" color={t.ink2} style={styles.cRpe}>RPE</Txt> : null}
        <View style={styles.cOk} />
      </View>

      {x.sets.map((st, j) => {
        const warm = st.type === 'echauffement';
        const drop = st.type === 'degressive';
        if (!warm) n++;
        const p = warm ? undefined : prev.filter((y) => y.type !== 'echauffement')[n - 1];
        const rec = st.done && !warm ? isSetRecord(st, x.exId, sessions) : null;
        return (
          <View key={st.id} style={[styles.row, st.done && { backgroundColor: t.dark ? 'rgba(200,245,61,0.9)' : V2.lime }]}>
            <Press
              haptic="light"
              accessibilityLabel={(warm ? 'Échauffement' : drop ? 'Série dégressive ' + n : 'Série ' + n) + '. Touche pour changer le type, appui long pour supprimer'}
              onPress={() => cycleType(i, j)}
              onLongPress={() => { buzz('warning'); removeSet(i, j); }}
              style={styles.cSet}
            >
              <View style={[styles.setNum, { backgroundColor: st.done ? 'rgba(11,13,16,0.12)' : t.dark ? V2.graphite2 : '#EEF0F3' }]}>
                <Txt size={13} weight="bold" color={warm ? (st.done ? V2.obsidian : V2.gold) : drop ? (st.done ? V2.obsidian : V2.violet) : st.done ? V2.obsidian : t.ink}>{warm ? 'É' : drop ? 'D' : String(n)}</Txt>
              </View>
            </Press>
            <View style={styles.cPrev}>
              {rec ? (
                <Animated.View entering={ZoomIn.springify().damping(11)} style={styles.recBadge}>
                  <Txt size={10} weight="bold" color={V2.obsidian}>★ RECORD</Txt>
                </Animated.View>
              ) : (
                <Txt size={12} num color={st.done ? 'rgba(11,13,16,0.6)' : t.ink2} numberOfLines={1}>{prevLabel(p, kind)}</Txt>
              )}
            </View>
            {kind === 'duree' ? (
              <View style={[styles.cIn, { flex: 2.1 }]}>
                <NumCell label={'Durée en secondes, série ' + (j + 1)} value={st.sec} hint={st.hint?.sec} done={st.done} onChange={(v) => updateSet(i, j, { sec: v })} />
              </View>
            ) : (
              <>
                <View style={styles.cIn}>
                  <NumCell decimal label={(kind === 'poids_corps' ? 'Lest en kilos' : 'Charge en kilos') + ', série ' + (j + 1)} value={st.kg} hint={st.hint?.kg} done={st.done} onChange={(v) => updateSet(i, j, { kg: v })} />
                </View>
                <View style={styles.cIn}>
                  <NumCell label={'Répétitions, série ' + (j + 1)} value={st.reps} hint={st.hint?.reps} done={st.done} onChange={(v) => updateSet(i, j, { reps: v === null ? null : Math.round(v) })} />
                </View>
              </>
            )}
            {x.rpe ? (
              <Press
                haptic="light"
                accessibilityLabel={'RPE, série ' + (j + 1) + ' : ' + (st.rpe ? st.rpe + ', soit ' + (10 - st.rpe) + ' répétitions en réserve' : 'non noté') + '. Touche pour changer'}
                onPress={() => updateSet(i, j, { rpe: !st.rpe ? 6 : st.rpe >= 10 ? null : st.rpe + 1 })}
                style={styles.cRpe}
              >
                <View style={[styles.rpe, { backgroundColor: st.done ? 'rgba(11,13,16,0.12)' : t.dark ? V2.graphite2 : '#EEF0F3' }]}>
                  <Txt size={13} weight="bold" num color={st.done ? V2.obsidian : st.rpe ? t.ink : t.ink2}>{st.rpe ? String(st.rpe) : '–'}</Txt>
                </View>
              </Press>
            ) : null}
            <Press
              haptic="none"
              accessibilityLabel={st.done ? 'Annuler la validation' : 'Valider la série'}
              accessibilityState={{ checked: st.done }}
              onPress={() => {
                const ok = toggleSet(i, j);
                const now = useTraining.getState().active?.exercises[i]?.sets[j];
                if (ok && now && isSetRecord(now, x.exId, useTraining.getState().sessions)) buzz('success');
                else if (ok) buzz('medium');
                else if (!st.done) useGame.getState().say(kind === 'duree' ? 'Indique la durée de la série' : 'Indique tes répétitions pour valider', 'bad');
                else buzz('light');
              }}
              style={styles.cOk}
            >
              <View style={[styles.ok, { backgroundColor: st.done ? V2.obsidian : t.dark ? V2.graphite2 : '#EEF0F3' }]}>
                <CheckIcon size={14} color={st.done ? V2.lime : t.ink2} />
              </View>
            </Press>
          </View>
        );
      })}
      <Press haptic="light" accessibilityLabel={'Ajouter une série : ' + ex.name} onPress={() => addSet(i)} style={[styles.addSet, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }]}>
        <Txt size={14} weight="bold">+ Ajouter une série</Txt>
      </Press>
    </View>
  );
}

const REST_CHOICES = [0, 60, 90, 120, 180, 240];

function RestBar() {
  const insets = useSafeAreaInsets();
  const end = useTraining((s) => s.restEnd);
  const total = useTraining((s) => s.restTotal);
  const now = useNow(250);
  const left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 0;
  useEffect(() => {
    if (end && end <= now) {
      useTraining.getState().stopRest();
      buzz('success');
      useGame.getState().say('Repos terminé : série suivante', 'ok');
    }
  }, [end, now]);
  if (!end || left <= 0) return null;
  const pct = total ? 1 - left / total : 0;
  return (
    <Animated.View entering={FadeIn.duration(180)} style={[styles.rest, { bottom: insets.bottom + 12 }, shadow.toast]}>
      <View style={[styles.restFill, { width: `${Math.min(100, pct * 100)}%` }]} />
      <View style={{ flex: 1 }}>
        <Txt size={11} weight="bold" color={V2.grey}>REPOS</Txt>
        <Display size={26} num color={V2.white} accessibilityLabel={'Repos, encore ' + left + ' secondes'}>{clock(left)}</Display>
      </View>
      <Press accessibilityLabel="Retirer 15 secondes" onPress={() => useTraining.getState().addRest(-15)} style={styles.restBtn}><Txt size={14} weight="bold" color={V2.white}>−15</Txt></Press>
      <Press accessibilityLabel="Ajouter 15 secondes" onPress={() => useTraining.getState().addRest(15)} style={styles.restBtn}><Txt size={14} weight="bold" color={V2.white}>+15</Txt></Press>
      <Press accessibilityLabel="Passer le repos" onPress={() => useTraining.getState().stopRest()} style={[styles.restBtn, { backgroundColor: V2.lime }]}><Txt size={14} weight="bold" color={V2.obsidian}>Passer</Txt></Press>
    </Animated.View>
  );
}

export default function Seance() {
  const t = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const active = useTraining((s) => s.active);
  const sessions = useTraining((s) => s.sessions);
  const restSec = useTraining((s) => s.restSec);
  const restOn = useTraining((s) => !!s.restEnd);
  const now = useNow(1000);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [editName, setEditName] = useState(false);

  // séance absente (effacée, ou ouverte sans séance en cours) : retour au carnet. Pas après « Terminer » : le résumé s'ouvre.
  const finishing = useRef(false);
  useEffect(() => {
    if (!active && !finishing.current) router.replace('/entrainement');
  }, [active, router]);
  if (!active) return null;

  const elapsed = Math.max(0, Math.floor((now - active.startedAt) / 1000));
  const vol = sessionVolume({ ...active, exercises: active.exercises });
  const sets = sessionSets(active);

  const finish = () => {
    const before = useTraining.getState().sessions;
    finishing.current = true;
    const done = useTraining.getState().finish();
    if (!done) {
      finishing.current = false;
      useGame.getState().say('Valide au moins une série avant de terminer', 'bad');
      return;
    }
    const prs = recordsIn(done, before);
    buzz('success');
    // Points FITAIA : une séance réelle (2 séries comptées, 5 minutes) = « activité », bornée par jour côté serveur
    if (sessionEarnsPoints(done)) {
      void useEco.getState().award('activity_logged', 'session:' + done.id).then((r) => {
        if (r.points) useGame.getState().say('Séance enregistrée · +' + r.points + ' PF', 'ok');
      }).catch(() => {});
    }
    if (prs.length) {
      const first = prs[0];
      useCelebrate.getState().celebrate({
        title: prs.length > 1 ? prs.length + ' records battus' : 'Nouveau record',
        sub: (exerciseById(first.exId)?.name ?? '') + ' · ' + RECORD_LABEL[first.type] + ' : ' + fmtNum(first.value) + (first.type === 'sec' ? ' s' : first.type === 'reps' ? ' reps' : ' kg'),
      });
    }
    router.replace({ pathname: '/entrainement/resume/[id]', params: { id: done.id, fin: '1' } });
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: t.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StackHead
        title={active.name}
        sub={'Commencée à ' + new Date(active.startedAt).getHours() + 'h' + String(new Date(active.startedAt).getMinutes()).padStart(2, '0')}
        right={<Btn small label="Terminer" onPress={finish} />}
      />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + (restOn ? 120 : 40) }}>
        <View style={[styles.top, shadow.lg]}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Tile dark value={clock(elapsed)} label="Durée" accent={V2.lime} />
            <Tile dark value={fmtVolume(vol)} label="Volume" />
            <Tile dark value={String(sets)} label={sets > 1 ? 'Séries' : 'Série'} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <Txt size={12} color={V2.grey}>Repos après chaque série</Txt>
            <Press
              accessibilityLabel={'Durée du repos : ' + (restSec ? fmtDuration(restSec) : 'désactivé') + '. Touche pour changer'}
              onPress={() => {
                const k = REST_CHOICES.indexOf(restSec);
                useTraining.getState().setRestSec(REST_CHOICES[(k + 1) % REST_CHOICES.length]);
              }}
              style={styles.restPick}
            >
              <Txt size={13} weight="bold" color={V2.obsidian}>{restSec ? '⏱ ' + clock(restSec) : 'Sans minuteur'}</Txt>
            </Press>
          </View>
          {editName ? (
            <TextInput
              autoFocus
              defaultValue={active.name}
              onSubmitEditing={(e) => { useTraining.getState().rename(e.nativeEvent.text); setEditName(false); }}
              onBlur={() => setEditName(false)}
              onChangeText={(s) => useTraining.getState().rename(s)}
              style={[styles.nameIn, { fontFamily: font.semibold }]}
              accessibilityLabel="Nom de la séance"
              returnKeyType="done"
            />
          ) : (
            <Press haptic="none" onPress={() => setEditName(true)} accessibilityLabel="Renommer la séance">
              <Txt size={12} color={V2.grey}>Renommer la séance ›</Txt>
            </Press>
          )}
        </View>

        {active.exercises.length === 0 ? (
          <View style={[styles.empty, { borderColor: t.line }]}>
            <Display size={18}>Ajoute ton premier exercice</Display>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>Note chaque série : charge et répétitions. La prochaine fois, FITAIA te rappelle ce que tu as fait.</Txt>
          </View>
        ) : (
          active.exercises.map((x, i) => <ExerciseCard key={x.exId + i} i={i} />)
        )}
        {active.exercises.length ? (
          <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Touche le numéro d’une série : É échauffement, D dégressive (drop set). Appui long pour la supprimer. RPE : effort de 6 à 10 (10 = plus aucune répétition possible).</Txt>
        ) : null}

        <Btn label="+ Ajouter un exercice" onPress={() => router.push({ pathname: '/entrainement/exercices', params: { pick: '1' } })} />
        {confirmDiscard ? (
          <View style={{ gap: 8 }}>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center' }}>{'La séance sera effacée' + (sets ? ' avec ses ' + sets + ' séries validées.' : '.')}</Txt>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}><Btn tone="ghost" label="Garder" onPress={() => setConfirmDiscard(false)} /></View>
              <View style={{ flex: 1 }}><Btn tone="danger" label="Oui, effacer" onPress={() => { useTraining.getState().discard(); router.replace('/entrainement'); }} /></View>
            </View>
          </View>
        ) : (
          <Btn tone="ghost" label="Abandonner la séance" onPress={() => setConfirmDiscard(true)} />
        )}
        {sessions.length === 0 && active.exercises.length > 0 ? (
          <Txt size={11} color={t.ink2} style={{ textAlign: 'center' }}>Première séance : les records commencent à compter dès la deuxième fois sur un exercice.</Txt>
        ) : null}
      </ScrollView>
      <RestBar />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  top: { backgroundColor: V2.obsidian, borderRadius: 24, padding: 10, gap: 10 },
  restPick: { backgroundColor: V2.lime, borderRadius: 999, paddingHorizontal: 12, height: 32, alignItems: 'center', justifyContent: 'center' },
  nameIn: { color: V2.white, fontSize: 15, borderBottomWidth: 1, borderBottomColor: V2.lime, paddingVertical: 4 },
  empty: { borderWidth: 1.5, borderStyle: 'dashed', borderRadius: 22, padding: 22, alignItems: 'center', gap: 8 },
  card: { borderRadius: 22, padding: 12, gap: 6 },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingHorizontal: 2, paddingBottom: 4 },
  more: { width: 40, height: 32, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menu: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 6 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, paddingVertical: 4, borderRadius: 12 },
  cSet: { width: 38, alignItems: 'center' },
  cPrev: { flex: 1.5, minWidth: 0, alignItems: 'flex-start' },
  cIn: { flex: 1, minWidth: 0, textAlign: 'center' },
  cOk: { width: 40, alignItems: 'center' },
  setNum: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  cell: { height: 36, borderRadius: 10, textAlign: 'center', fontSize: 16, paddingVertical: 0, paddingHorizontal: 4 },
  cRpe: { width: 36, alignItems: 'center' },
  rpe: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  ss: { alignSelf: 'flex-start', backgroundColor: V2.lime, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, marginBottom: 3 },
  ok: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  recBadge: { backgroundColor: V2.gold, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  addSet: { height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  rest: { position: 'absolute', left: 12, right: 12, backgroundColor: V2.graphite, borderRadius: 22, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 8, overflow: 'hidden' },
  restFill: { position: 'absolute', left: 0, top: 0, bottom: 0, backgroundColor: 'rgba(200,245,61,0.14)' },
  restBtn: { height: 40, minWidth: 48, borderRadius: 14, backgroundColor: V2.graphite2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
});
