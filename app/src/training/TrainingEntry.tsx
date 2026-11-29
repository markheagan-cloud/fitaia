/**
 * Carte d'accès au carnet d'entraînement (onglet Défis) : séance en cours ou bouton pour en commencer une, et la
 * semaine en chiffres réels.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '@/theme/ThemeProvider';
import { V2, shadow } from '@/theme/tokens';
import { useTraining } from '@/store/useTraining';
import { fmtVolume, weekStreak, weeks } from '@/training/stats';
import { Press } from '@/components/Press';
import { Txt, Display } from '@/components/Txt';
import { Tile, useNow } from './ui';

export function TrainingEntry() {
  const t = useTheme();
  const router = useRouter();
  const active = useTraining((s) => s.active);
  const sessions = useTraining((s) => s.sessions);
  const now = useNow(60_000);
  const wk = weeks(sessions, 1, now)[0];
  const streak = weekStreak(sessions, now);
  const last = sessions.reduce((a, s) => Math.max(a, s.startedAt), 0);
  const days = last ? Math.floor((now - last) / 86_400_000) : -1;
  const sub = active
    ? 'Séance en cours : ' + active.name
    : days < 0 ? 'Note tes séries à la salle : charges, répétitions, repos, records.'
    : days === 0 ? 'Dernière séance aujourd’hui'
    : 'Dernière séance il y a ' + days + ' jour' + (days > 1 ? 's' : '');
  return (
    <Press haptic="medium" pressScale={0.98} onPress={() => router.push(active ? '/entrainement/seance' : '/entrainement')} accessibilityLabel={active ? 'Reprendre la séance en cours' : 'Ouvrir mon carnet d’entraînement'} style={[styles.card, { backgroundColor: t.surf }, shadow.md]}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={[styles.icon, { backgroundColor: active ? V2.lime : V2.obsidian }]}>
          <Txt size={20} color={active ? V2.obsidian : V2.lime}>{active ? '●' : '🏋'}</Txt>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Display size={18} numberOfLines={1}>{active ? 'Reprendre ma séance' : 'Entraînement salle'}</Display>
          <Txt size={12} color={t.ink2} numberOfLines={2}>{sub}</Txt>
        </View>
        <Txt size={22} color={t.ink2}>›</Txt>
      </View>
      {sessions.length ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Tile inset value={String(wk.sessions)} label="Cette semaine" accent={t.dark ? V2.lime : '#3F5600'} />
          <Tile inset value={fmtVolume(wk.volume)} label="Volume" />
          <Tile inset value={String(streak)} label="Semaines d’affilée" />
        </View>
      ) : null}
    </Press>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 24, padding: 14, gap: 12 },
  icon: { width: 46, height: 46, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
