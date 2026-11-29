/** Fiche technique d'un exercice (niveau, mise en place, exécution, erreurs) et ses alternatives. */
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { EQUIPMENT, MUSCLES } from './exercises';
import { LEVEL_LABEL, alternativesOf, guideOf, levelOf } from './guide';

export function GuideCard({ exId, startOpen = true }: { exId: string; startOpen?: boolean }) {
  const t = useTheme();
  const g = guideOf(exId);
  const [open, setOpen] = useState(startOpen);
  if (!g) return null;
  const accent = t.dark ? V2.lime : '#3F5600';
  return (
    <View style={[styles.card, { backgroundColor: t.surf }, shadow.card]}>
      <Press haptic="light" pressScale={0.99} onPress={() => setOpen(!open)} accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel="Technique" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Txt size={15} weight="bold" style={{ flex: 1 }}>Technique</Txt>
        <View style={[styles.level, { borderColor: t.line }]}><Txt size={11} weight="bold" color={t.ink2}>{LEVEL_LABEL[g.level]}</Txt></View>
        <Txt size={16} weight="bold" color={t.ink2}>{open ? '−' : '+'}</Txt>
      </Press>
      {open ? (
        <>
          <View style={{ gap: 4 }}>
            <Txt size={12} weight="bold" color={accent}>MISE EN PLACE</Txt>
            <Txt size={13} lineHeight={19}>{g.setup}</Txt>
          </View>
          <View style={{ gap: 6 }}>
            <Txt size={12} weight="bold" color={accent}>EXÉCUTION</Txt>
            {g.steps.map((s, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
                <View style={[styles.num, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }]}><Txt size={11} weight="bold">{String(i + 1)}</Txt></View>
                <Txt size={13} lineHeight={19} style={{ flex: 1 }}>{s}</Txt>
              </View>
            ))}
          </View>
          <View style={{ gap: 4 }}>
            <Txt size={12} weight="bold" color={t.dark ? V2.red : '#B03A2E'}>À ÉVITER</Txt>
            {g.mistakes.map((s, i) => <Txt key={i} size={13} lineHeight={19} color={t.ink2}>{'• ' + s}</Txt>)}
          </View>
          <Txt size={11} color={t.ink2}>Repères généraux. Arrête si une douleur apparaît ; en cas de doute, demande à un coach de la salle.</Txt>
        </>
      ) : null}
    </View>
  );
}

export function Alternatives({ exId, onPick, label = 'Alternatives' }: { exId: string; onPick?: (id: string) => void; label?: string }) {
  const t = useTheme();
  const router = useRouter();
  const alts = alternativesOf(exId);
  if (!alts.length) return null;
  return (
    <View style={[styles.card, { backgroundColor: t.surf }, shadow.card]}>
      <Txt size={15} weight="bold">{label}</Txt>
      <Txt size={12} color={t.ink2}>Même muscle, autre matériel ou autre variante : utile si la machine est prise.</Txt>
      {alts.map((x) => (
        <Press
          key={x.id}
          haptic="light"
          pressScale={0.98}
          accessibilityLabel={(onPick ? 'Remplacer par ' : 'Voir ') + x.name}
          onPress={() => (onPick ? onPick(x.id) : router.push({ pathname: '/entrainement/exercice/[id]', params: { id: x.id } }))}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 }}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt size={14} weight="semibold" numberOfLines={1}>{x.name}</Txt>
            <Txt size={12} color={t.ink2}>{MUSCLES[x.muscle] + ' · ' + EQUIPMENT[x.equipment] + ' · ' + LEVEL_LABEL[levelOf(x.id)]}</Txt>
          </View>
          <Txt size={onPick ? 13 : 18} weight="bold" color={onPick ? (t.dark ? V2.lime : '#3F5600') : t.ink2}>{onPick ? 'Remplacer' : '›'}</Txt>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, padding: 14, gap: 10 },
  level: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  num: { width: 20, height: 20, borderRadius: 6, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
});
