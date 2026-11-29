/**
 * Ligue de la semaine : extrait (5 premiers + ma place) pour l'onglet Communauté, et ligne réutilisée par l'écran complet.
 */
import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { LIME, shadow } from '@/theme/tokens';
import { Press } from '@/components/Press';
import { Txt } from '@/components/Txt';
import { Head, SectionHead, Tag, TextLink, vivid } from './kit';
import { leagueEndLabel, leagueExcerpt, leagueNudge } from '../services/league';
import type { LeagueRow as Row } from '../services/league';
import { CR } from '../routes';

export function LeagueRow({ row, last }: { row: Row; last?: boolean }) {
  const t = useTheme();
  const router = useRouter();
  const body = (
    <View style={[styles.row, row.me ? { backgroundColor: LIME + '1F', borderColor: LIME } : { borderColor: 'transparent' }, !last && !row.me ? { borderBottomColor: t.line } : null]}>
      <Txt size={15} weight="bold" num color={row.rank <= 3 ? t.ink : t.ink2} style={{ width: 26, textAlign: 'center' }}>{row.rank}</Txt>
      <Head avatarId={row.avatarId} size={38} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt size={15} weight={row.me ? 'bold' : 'semibold'} numberOfLines={1}>{row.name}</Txt>
        {row.simulated ? <Txt size={11} color={t.ink2}>Profil de démonstration</Txt> : null}
      </View>
      <Txt size={15} weight="bold" num>{row.points.toLocaleString('fr-FR')}</Txt>
      <Txt size={12} color={t.ink2}>PF</Txt>
    </View>
  );
  if (row.me) return body;
  return (
    <Press onPress={() => router.push(CR.profile(row.userId))} pressScale={0.98} accessibilityLabel={row.rank + 'e, ' + row.name + ', ' + row.points + ' Points FITAIA cette semaine'}>
      {body}
    </Press>
  );
}

export function LeagueCard({ rows, now }: { rows: Row[]; now: number }) {
  const t = useTheme();
  const v = vivid(t);
  const router = useRouter();
  const { head, mine } = leagueExcerpt(rows, 5);
  const nudge = leagueNudge(rows);
  const anySim = rows.some((r) => r.simulated);
  return (
    <View style={{ gap: 12 }}>
      <SectionHead
        accent={v.turquoise}
        title="Ligue de la semaine"
        sub={leagueEndLabel(now)}
        tag={anySim ? <Tag kind="sim" /> : undefined}
        right={rows.length > 5 ? <TextLink label="Tout voir" onPress={() => router.push(CR.league)} /> : undefined}
      />
      <View style={[styles.card, { backgroundColor: t.surf }, shadow.card]}>
        {head.map((r, i) => <LeagueRow key={r.userId} row={r} last={i === head.length - 1 && !mine} />)}
        {mine ? (
          <>
            <Txt size={13} color={t.ink2} style={{ textAlign: 'center', paddingVertical: 2 }}>···</Txt>
            <LeagueRow row={mine} last />
          </>
        ) : null}
        {nudge ? <Txt size={13} lineHeight={18} color={t.ink2} style={{ paddingHorizontal: 10, paddingTop: 8 }}>{nudge}</Txt> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 8, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, paddingVertical: 9, borderRadius: 16, borderWidth: 1.5, borderBottomWidth: StyleSheet.hairlineWidth },
});
