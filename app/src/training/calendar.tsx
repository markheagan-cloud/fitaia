/**
 * Calendrier des séances (FitCalendar) : un mois, chaque jour où une séance a été terminée est marqué, avec navigation
 * mois précédent / suivant. Toucher un jour marqué ouvre le résumé de la séance.
 */
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { dayKeyOf, type Session } from './stats';

const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
const HEAD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

/** Cases du mois (lundi en premier) : null pour les cases vides avant le 1er. Pur, testé. */
export function monthGrid(year: number, month: number): (number | null)[] {
  const first = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return [...Array.from({ length: first }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

export function MonthCalendar({ sessions, now }: { sessions: Session[]; now: number }) {
  const t = useTheme();
  const router = useRouter();
  const today = new Date(now);
  const [offset, setOffset] = useState(0);
  const ref = new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const byDay = useMemo(() => {
    const map = new Map<string, Session>();
    for (const s of sessions) if (s.endedAt) map.set(dayKeyOf(s.startedAt), s);
    return map;
  }, [sessions]);
  const grid = monthGrid(y, m);
  const count = grid.filter((d) => d && byDay.has(dayKeyOf(new Date(y, m, d).getTime()))).length;
  return (
    <View style={[styles.card, { backgroundColor: t.surf }, shadow.card]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Press haptic="light" accessibilityLabel="Mois précédent" onPress={() => setOffset(offset - 1)} style={[styles.nav, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3' }]}><Txt size={16} weight="bold">‹</Txt></Press>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Txt size={15} weight="bold">{MONTHS[m] + ' ' + y}</Txt>
          <Txt size={11} color={t.ink2}>{count ? count + ' jour' + (count > 1 ? 's' : '') + ' d’entraînement' : 'Aucune séance ce mois-ci'}</Txt>
        </View>
        <Press haptic="light" disabled={offset >= 0} accessibilityLabel="Mois suivant" onPress={() => setOffset(Math.min(0, offset + 1))} style={[styles.nav, { backgroundColor: t.dark ? V2.graphite2 : '#EEF0F3', opacity: offset >= 0 ? 0.4 : 1 }]}><Txt size={16} weight="bold">›</Txt></Press>
      </View>
      <View style={styles.row}>
        {HEAD.map((h, i) => <Txt key={i} size={11} weight="bold" color={t.ink2} style={styles.cellTxt}>{h}</Txt>)}
      </View>
      <View style={styles.grid}>
        {grid.map((d, i) => {
          if (!d) return <View key={'e' + i} style={styles.cell} />;
          const k = dayKeyOf(new Date(y, m, d).getTime());
          const s = byDay.get(k);
          const isToday = offset === 0 && d === today.getDate();
          return (
            <View key={k} style={styles.cell}>
              <Press
                haptic={s ? 'light' : 'none'}
                disabled={!s}
                accessibilityLabel={d + ' ' + MONTHS[m] + (s ? ', séance ' + s.name : '')}
                onPress={() => s && router.push({ pathname: '/entrainement/resume/[id]', params: { id: s.id } })}
                style={[styles.day, s ? { backgroundColor: V2.lime } : null, isToday && !s ? { borderWidth: 1.5, borderColor: t.dark ? V2.lime : '#3F5600' } : null]}
              >
                <Txt size={13} weight={s || isToday ? 'bold' : 'regular'} num color={s ? V2.obsidian : t.ink}>{String(d)}</Txt>
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 22, padding: 12, gap: 8 },
  nav: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.2857%', alignItems: 'center', paddingVertical: 3 },
  cellTxt: { width: '14.2857%', textAlign: 'center' },
  day: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
