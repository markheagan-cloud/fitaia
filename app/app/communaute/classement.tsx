/**
 * Ligue de la semaine, classement complet (FITAIA 2.0, lot 4b). Remise à zéro lundi 0 h (Paris).
 */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/ThemeProvider';
import { Txt } from '@/components/Txt';
import { useSocial } from '@/community/store';
import { useNow } from '@/community/components/ui';
import { Tag, TopBar } from '@/community/components/kit';
import { LeagueRow } from '@/community/components/LeagueCard';
import { useLeague } from '@/community/hooks/useLeague';
import { leagueEndLabel, leagueNudge } from '@/community/services/league';

export default function Classement() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { engine, myId } = useSocial();
  const now = useNow(30000);
  const rows = useLeague(engine, myId, now);
  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <TopBar title="Ligue de la semaine" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 32 }}>
        <View style={{ gap: 4, paddingHorizontal: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Txt size={14} weight="semibold">{leagueEndLabel(now)}</Txt>
            {rows?.some((r) => r.simulated) ? <Tag kind="sim" /> : null}
          </View>
          <Txt size={13} lineHeight={18} color={t.ink2}>Points FITAIA gagnés depuis lundi : repas notés, défis, séances, missions. Personne ne descend de niveau, tout le monde repart à zéro lundi.</Txt>
        </View>
        {rows ? (
          <View style={{ backgroundColor: t.surf, borderRadius: 24, padding: 8 }}>
            {rows.map((r, i) => <LeagueRow key={r.userId} row={r} last={i === rows.length - 1} />)}
          </View>
        ) : (
          <Txt size={14} color={t.ink2}>La ligue arrive avec la prochaine mise à jour du serveur.</Txt>
        )}
        {rows ? <Txt size={13} lineHeight={18} color={t.ink2} style={{ paddingHorizontal: 4 }}>{leagueNudge(rows)}</Txt> : null}
      </ScrollView>
    </View>
  );
}
